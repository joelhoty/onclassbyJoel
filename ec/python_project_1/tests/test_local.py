"""
本地端自動化驗證腳本 (於開發電腦 CPython 執行)
驗證項目:
1. 所有 MicroPython 模組語法編譯檢查 (py_compile)
2. SSD1306 OLED UI 模擬畫布渲染 (確認無座標越界與圖示繪製正常)
3. 免費 IP 定位 + Open-Meteo 非同步氣象服務實際連線與解析
4. HTTP 靜態網頁、/api/status REST 介面、以及 RFC 6455 WebSocket 握手/雙向收發/廣播測試
"""

import asyncio
import base64
import json
import os
import py_compile
import struct
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from oled_ui import OLEDDisplay
from weather_service import WeatherService, decode_wmo_code
from web_server import IoTWebServer, compute_ws_accept, build_ws_frame, read_ws_frame, OPCODE_TEXT


class MockOLED:
    def __init__(self, w=128, h=64):
        self.w = w
        self.h = h
        self.pixels = set()
        self.texts = []
        self.shown = 0

    def fill(self, c):
        self.pixels.clear()
        self.texts.clear()

    def pixel(self, x, y, c):
        assert 0 <= x < self.w and 0 <= y < self.h, f"Pixel out of bounds: ({x}, {y})"
        if c:
            self.pixels.add((x, y))

    def text(self, s, x, y, c=1):
        assert 0 <= x and x + len(s) * 8 <= self.w, f"Text clips screen: '{s}' at x={x}"
        assert 0 <= y and y + 8 <= self.h, f"Text clips vertically: '{s}' at y={y}"
        self.texts.append((s, x, y, c))

    def hline(self, x, y, length, c):
        assert 0 <= x and x + length <= self.w and 0 <= y < self.h

    def vline(self, x, y, length, c):
        assert 0 <= x < self.w and 0 <= y and y + length <= self.h

    def fill_rect(self, x, y, w, h, c):
        assert 0 <= x and x + w <= self.w and 0 <= y and y + h <= self.h

    def show(self):
        self.shown += 1


def test_syntax_compile():
    py_files = [
        "boot.py",
        "config.py",
        "ssd1306.py",
        "oled_ui.py",
        "sensors.py",
        "weather_service.py",
        "web_server.py",
        "main.py",
    ]
    for name in py_files:
        py_compile.compile(os.path.join(ROOT, name), doraise=True)
    print("[PASS] All 8 Python modules compiled cleanly.")


def test_oled_ui():
    mock = MockOLED()
    ui = OLEDDisplay(mock)
    ui.show_boot_status("YOUR_WIFI_SSID", "DHCP wait")
    ui.show_wifi_connected("192.168.100.123", "YOUR_WIFI_SSID")

    wifi = {"connected": True, "ip": "192.168.100.123", "rssi": -61}
    dht = {"temperature": 25.4, "humidity": 62.8}
    pir_idle = {"motion": False, "trigger_count": 3}
    pir_move = {"motion": True, "trigger_count": 4}
    wx = {"ok": True, "temperature": 26.2, "humidity": 68, "city": "Chiayi City", "condition_en": "Clear", "icon": "sun"}

    ui.render_dashboard(wifi, dht, pir_idle, wx, footer_page=0)
    ui.render_dashboard(wifi, dht, pir_move, wx, footer_page=1)
    assert mock.shown == 4
    assert len(mock.pixels) > 20
    print("[PASS] OLED 128x64 layout, icons, and 15-char IP boundary checks passed.")


async def test_weather_service():
    assert decode_wmo_code(0)[0] == "晴朗無雲"
    assert decode_wmo_code(95)[2] == "storm"

    svc = WeatherService(timeout_s=10)
    ok = await svc.refresh()
    assert ok, f"Weather refresh failed: {svc.data['last_error']}"
    assert svc.data["public_ip"] is not None
    assert svc.data["temperature"] is not None
    assert svc.data["humidity"] is not None
    print(
        "[PASS] Live IP Weather fetched:",
        svc.data["public_ip"],
        svc.data["city"],
        f"{svc.data['temperature']}°C",
        f"{svc.data['humidity']}%",
        svc.data["condition"],
    )


def _mask_client_frame(payload_bytes, opcode=OPCODE_TEXT):
    mask = b"\x37\xfa\x21\x3d"
    length = len(payload_bytes)
    hdr = bytearray([0x80 | opcode])
    if length < 126:
        hdr.append(0x80 | length)
    else:
        hdr.append(0x80 | 126)
        hdr.extend(struct.pack("!H", length))
    masked = bytes(payload_bytes[i] ^ mask[i & 3] for i in range(length))
    return bytes(hdr) + mask + masked


async def test_web_and_websocket():
    # RFC 6455 官方範例向量驗證
    assert compute_ws_accept("dGhlIHNhbXBsZSBub25jZQ==") == "s3pPLMBiTxaQ9kYGzzhZRbK+xOo="

    received_cmds = []
    state = {
        "dht": {"pin": 32, "temperature": 24.5, "humidity": 58.0, "ok": True},
        "pir": {"pin": 16, "motion": False, "trigger_count": 0},
        "weather": {"ok": True, "temperature": 26.0, "humidity": 65, "city": "Taipei"},
        "system": {"ram": {"used_pct": 42.0}, "flash": {"used_pct": 18.0}, "wifi": {"ip": "127.0.0.1"}},
    }

    async def on_cmd(msg, client):
        received_cmds.append(msg)
        await client.send_text(json.dumps({"ack": msg.get("cmd")}))

    server = IoTWebServer(lambda: state, on_command_cb=on_cmd, web_root=os.path.join(ROOT, "www"))
    srv = await server.start("127.0.0.1", 0)
    port = srv.sockets[0].getsockname()[1]

    try:
        # 1. 測試 HTTP GET /
        r, w = await asyncio.open_connection("127.0.0.1", port)
        w.write(b"GET / HTTP/1.1\r\nHost: localhost\r\n\r\n")
        await w.drain()
        raw_html = await r.read()
        w.close()
        await w.wait_closed()
        assert b"200 OK" in raw_html and b"NodeMCU-32S" in raw_html

        # 2. 測試 HTTP GET /api/status
        r, w = await asyncio.open_connection("127.0.0.1", port)
        w.write(b"GET /api/status HTTP/1.1\r\nHost: localhost\r\n\r\n")
        await w.drain()
        raw_api = await r.read()
        w.close()
        await w.wait_closed()
        body_json = json.loads(raw_api.split(b"\r\n\r\n", 1)[1].decode("utf-8"))
        assert body_json["dht"]["temperature"] == 24.5

        # 3. 測試 WebSocket 握手 + 初始推送 + 雙向指令 + 廣播
        r, w = await asyncio.open_connection("127.0.0.1", port)
        key = base64.b64encode(os.urandom(16)).decode("ascii")
        req = (
            f"GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\n"
            f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        w.write(req.encode("utf-8"))
        await w.drain()

        resp_headers = await asyncio.wait_for(r.readuntil(b"\r\n\r\n"), 5)
        assert b"101 Switching Protocols" in resp_headers
        assert compute_ws_accept(key).encode("ascii") in resp_headers

        # 接收初始推播狀態
        op, payload = await asyncio.wait_for(read_ws_frame(r), 5)
        assert op == OPCODE_TEXT
        init_data = json.loads(payload.decode("utf-8"))
        assert init_data["dht"]["humidity"] == 58.0

        # 傳送 masked 指令訊框並確認收到回應
        w.write(_mask_client_frame(json.dumps({"cmd": "refresh_weather"}).encode("utf-8")))
        await w.drain()
        op2, payload2 = await asyncio.wait_for(read_ws_frame(r), 5)
        assert op2 == OPCODE_TEXT
        assert json.loads(payload2.decode("utf-8"))["ack"] == "refresh_weather"
        assert received_cmds == [{"cmd": "refresh_weather"}]

        # 測試伺服器廣播 (模擬 PIR 觸發)
        state["pir"]["motion"] = True
        await server.broadcast_json(state)
        op3, payload3 = await asyncio.wait_for(read_ws_frame(r), 5)
        assert op3 == OPCODE_TEXT
        assert json.loads(payload3.decode("utf-8"))["pir"]["motion"] is True

        w.close()
        await w.wait_closed()
        print("[PASS] HTTP static index.html, /api/status, and RFC 6455 WebSocket full roundtrip passed.")
    finally:
        await server.stop()


async def main():
    test_syntax_compile()
    test_oled_ui()
    await test_weather_service()
    await test_web_and_websocket()
    print("\nALL TESTS PASSED!")


if __name__ == "__main__":
    asyncio.run(main())
