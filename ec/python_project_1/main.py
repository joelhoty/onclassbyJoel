"""
NodeMCU-32S 物聯網網頁監控平台主程式 (main.py)
功能總覽:
1. 連接 Wi-Fi (SSID: YOUR_WIFI_SSID / WPA2: YOUR_WIFI_PASSWORD)，DHCP 自動取得 IP 並顯示於 SSD1306 OLED
2. 啟動非同步 HTTP + WebSocket 伺服器，提供即時資料雙向傳輸
3. I2C (SDA=21, SCL=22) 驅動 SSD1306 128x64 OLED，顯示 DHT22 (GPIO 32) 溫濕度與對應圖示符號
4. 偵測 PIR 紅外線感應器 (GPIO 16) 狀態變化並即時推送至網頁與 OLED
5. 網頁即時顯示 ESP32 系統資訊與硬體資源 (RAM/Flash/CPU/Uptime/Wi-Fi RSSI)
6. 透過公開 IP 自動定位並抓取免費 Open-Meteo 氣象資訊，與本地感測器同步顯示
"""

import gc
import time

try:
    import asyncio
except ImportError:
    import uasyncio as asyncio

import machine
import network

import config
from ssd1306 import SSD1306_I2C
from oled_ui import OLEDDisplay
from sensors import DHT22Sensor, PIRSensor, SystemMonitor
from weather_service import WeatherService
from web_server import IoTWebServer


def init_oled():
    """初始化 I2C SSD1306 128x64 OLED，僅探測 0x3C/0x3D 避免未接螢幕時全掃描超時。"""
    try:
        i2c = machine.SoftI2C(
            sda=machine.Pin(config.I2C_SDA_PIN),
            scl=machine.Pin(config.I2C_SCL_PIN),
            freq=config.I2C_FREQ,
        )
        for addr in (config.OLED_ADDR, 0x3D if config.OLED_ADDR == 0x3C else 0x3C):
            try:
                i2c.writeto(addr, b"")
                oled = SSD1306_I2C(config.OLED_WIDTH, config.OLED_HEIGHT, i2c, addr=addr)
                print("[OLED] SSD1306 initialized at", hex(addr))
                return OLEDDisplay(oled)
            except OSError:
                continue
        print("[OLED] SSD1306 not found at 0x3C/0x3D; running headless.")
    except Exception as exc:
        print("[OLED] Init failed:", exc)
    return OLEDDisplay(None)


def format_mac(raw_mac):
    return ":".join("{:02X}".format(b) for b in raw_mac)


class WiFiManager:
    """管理 ESP32 Station 模式 Wi-Fi 連線、DHCP IP 取得與斷線自動重連。"""

    def __init__(self, ssid, password):
        self.ssid = ssid
        self.password = password
        self.wlan = network.WLAN(network.STA_IF)
        self.wlan.active(True)
        try:
            self.wlan.config(pm=0)  # 關閉 Wi-Fi 省電以維持 WebSocket 低延遲
        except Exception:
            pass

    def connect_blocking(self, display, timeout_s=20):
        if self.wlan.isconnected():
            return True
        print("[WiFi] Connecting to", self.ssid)
        try:
            self.wlan.disconnect()
        except Exception:
            pass
        self.wlan.connect(self.ssid, self.password)

        for _ in range(timeout_s * 2):
            if self.wlan.isconnected():
                ip = self.wlan.ifconfig()[0]
                print("[WiFi] Connected! IP:", ip)
                display.show_wifi_connected(ip, self.ssid)
                return True
            st = self.wlan.status()
            if st == 202:  # STAT_WRONG_PASSWORD
                print("[WiFi] Auth failed (status 202 - wrong WPA2 password?)")
                display.show_boot_status(self.ssid, "Auth Fail")
                break
            display.show_boot_status(self.ssid, "DHCP wait")
            time.sleep_ms(500)
        print("[WiFi] Initial connect did not complete, will retry in background.")
        return False

    async def ensure_connected(self):
        if self.wlan.isconnected():
            return True
        if self.wlan.status() == 1001:  # STAT_CONNECTING
            return False
        print("[WiFi] Reconnecting to", self.ssid)
        try:
            self.wlan.disconnect()
            await asyncio.sleep_ms(200)
            self.wlan.connect(self.ssid, self.password)
        except Exception as exc:
            print("[WiFi] Reconnect error:", exc)
            return False
        for _ in range(20):
            if self.wlan.isconnected():
                print("[WiFi] Reconnected! IP:", self.wlan.ifconfig()[0])
                return True
            if self.wlan.status() == 202:
                print("[WiFi] Auth failed (status 202 - check WPA2 password)")
                return False
            await asyncio.sleep_ms(500)
        return False

    def get_info(self):
        connected = self.wlan.isconnected()
        ip, netmask, gateway, dns = ("0.0.0.0", "0.0.0.0", "0.0.0.0", "0.0.0.0")
        rssi = None
        if connected:
            ip, netmask, gateway, dns = self.wlan.ifconfig()
            try:
                rssi = self.wlan.status("rssi")
            except Exception:
                rssi = None
        try:
            mac = format_mac(self.wlan.config("mac"))
        except Exception:
            mac = "--"
        return {
            "connected": connected,
            "ssid": self.ssid,
            "ip": ip,
            "netmask": netmask,
            "gateway": gateway,
            "dns": dns,
            "mac": mac,
            "rssi": rssi,
        }


class IoTPlatformApp:
    """整合感測器、OLED、免費網路氣象與 WebSocket 伺服器的主應用程式。"""

    def __init__(self):
        self.display = init_oled()
        self.wifi = WiFiManager(config.WIFI_SSID, config.WIFI_PASSWORD)
        self.dht = DHT22Sensor(config.DHT22_PIN)
        self.pir = PIRSensor(config.PIR_PIN)
        self.sysmon = SystemMonitor()
        self.weather = WeatherService()
        self.server = IoTWebServer(
            get_state_cb=self.build_state_payload,
            on_command_cb=self.handle_ws_command,
        )
        self.footer_page = 0
        self._last_footer_toggle_s = 0

    def build_state_payload(self):
        uptime_s = self.sysmon.get_uptime_s()
        wifi_info = self.wifi.get_info()
        return {
            "dht": self.dht.to_dict(),
            "pir": self.pir.to_dict(uptime_s),
            "weather": self.weather.to_dict(),
            "system": self.sysmon.collect(wifi_info, ws_clients=self.server.client_count),
        }

    async def handle_ws_command(self, msg, client):
        cmd = msg.get("cmd")
        if cmd == "refresh_weather":
            print("[CMD] Manual weather refresh requested")
            await self.weather.refresh()
            self._update_oled()
            await self.server.broadcast_json(self.build_state_payload())
        elif cmd == "toggle_oled":
            self.footer_page = (self.footer_page + 1) % 2
            self._update_oled()
        elif cmd == "gc":
            gc.collect()
            await self.server.broadcast_json(self.build_state_payload())

    def _update_oled(self):
        uptime_s = self.sysmon.get_uptime_s()
        self.display.render_dashboard(
            wifi_info=self.wifi.get_info(),
            dht_data=self.dht.to_dict(),
            pir_data=self.pir.to_dict(uptime_s),
            weather_data=self.weather.to_dict(),
            footer_page=self.footer_page,
        )

    async def dht_task(self):
        while True:
            self.dht.read()
            await asyncio.sleep(config.DHT_READ_INTERVAL_S)

    async def pir_task(self):
        while True:
            await self.pir.wait_for_change(config.PIR_POLL_INTERVAL_MS)
            uptime_s = self.sysmon.get_uptime_s()
            if self.pir.poll(uptime_s):
                print("[PIR] Motion:", self.pir.motion, "Count:", self.pir.trigger_count)
                # 優先透過 WebSocket 即時推播至網頁，再更新本機 OLED
                await self.server.broadcast_json(self.build_state_payload())
                self._update_oled()

    async def weather_task(self):
        # 啟動稍候 1 秒待網路穩定後即抓取免費 IP 氣象
        await asyncio.sleep(1)
        while True:
            if self.wifi.wlan.isconnected():
                ok = await self.weather.refresh()
                if ok:
                    print(
                        "[Weather]",
                        self.weather.data["city"],
                        self.weather.data["temperature"],
                        "C",
                        self.weather.data["condition"],
                    )
                    self._update_oled()
                    await self.server.broadcast_json(self.build_state_payload())
                    await asyncio.sleep(config.WEATHER_UPDATE_INTERVAL_S)
                else:
                    print("[Weather] Failed:", self.weather.data["last_error"])
                    await asyncio.sleep(config.WEATHER_RETRY_INTERVAL_S)
            else:
                await asyncio.sleep(5)

    async def display_and_broadcast_task(self):
        tick = 0
        while True:
            uptime_s = self.sysmon.get_uptime_s()
            if uptime_s - self._last_footer_toggle_s >= config.OLED_FOOTER_TOGGLE_S:
                self.footer_page = (self.footer_page + 1) % 2
                self._last_footer_toggle_s = uptime_s

            self._update_oled()

            if tick % max(1, config.WS_PUSH_INTERVAL_S) == 0:
                await self.server.broadcast_json(self.build_state_payload())

            if tick % config.WIFI_RECONNECT_INTERVAL_S == 0 and not self.wifi.wlan.isconnected():
                await self.wifi.ensure_connected()

            tick += 1
            await asyncio.sleep(config.OLED_REFRESH_INTERVAL_S)

    async def run(self):
        # 1. 先連接 Wi-Fi 並將取得的 DHCP IP 顯示於 OLED 螢幕
        if self.wifi.connect_blocking(self.display, timeout_s=config.WIFI_CONNECT_TIMEOUT_S):
            await asyncio.sleep(2)

        # 2. 初始先讀一次感測器
        self.dht.read()
        self._update_oled()

        # 3. 啟動 HTTP / WebSocket 伺服器
        await self.server.start(config.HTTP_HOST, config.HTTP_PORT)
        wifi_info = self.wifi.get_info()
        print("[Web] Server listening on http://{}:{}".format(wifi_info["ip"], config.HTTP_PORT))

        # 4. 併行執行感測、PIR、免費氣象與顯示/推播任務
        await asyncio.gather(
            self.dht_task(),
            self.pir_task(),
            self.weather_task(),
            self.display_and_broadcast_task(),
        )


def main():
    app = IoTPlatformApp()
    try:
        asyncio.run(app.run())
    except KeyboardInterrupt:
        print("[App] Stopped by user.")
    finally:
        if hasattr(asyncio, "new_event_loop"):
            asyncio.new_event_loop()


if __name__ == "__main__":
    main()
