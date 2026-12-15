"""
ESP32 MicroPython 非同步 HTTP 與 RFC 6455 WebSocket 伺服器
- 靜態串流提供 /www/index.html 網頁 (低記憶體佔用)
- 支援 /ws WebSocket 即時雙向通訊與多客戶端廣播
- 提供 /api/status REST JSON 端點方便除錯或第三方整合
"""

import binascii
import gc
import hashlib
import json

try:
    import asyncio
except ImportError:
    import uasyncio as asyncio

import config

WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

OPCODE_CONT = 0x0
OPCODE_TEXT = 0x1
OPCODE_BIN = 0x2
OPCODE_CLOSE = 0x8
OPCODE_PING = 0x9
OPCODE_PONG = 0xA


def compute_ws_accept(sec_websocket_key):
    """計算 RFC 6455 Sec-WebSocket-Accept 回應值。"""
    sha = hashlib.sha1((sec_websocket_key.strip() + WS_GUID).encode("utf-8")).digest()
    return binascii.b2a_base64(sha).decode("utf-8").strip()


def build_ws_frame(payload_bytes, opcode=OPCODE_TEXT):
    """建立伺服器端傳送至瀏覽器的 WebSocket 訊框 (未遮罩)。"""
    length = len(payload_bytes)
    header = bytearray()
    header.append(0x80 | (opcode & 0x0F))
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.append((length >> 8) & 0xFF)
        header.append(length & 0xFF)
    else:
        header.append(127)
        for shift in (56, 48, 40, 32, 24, 16, 8, 0):
            header.append((length >> shift) & 0xFF)
    return bytes(header) + payload_bytes


async def _read_exact(reader, num_bytes):
    """相容各版 MicroPython 的精確位元組讀取函式。"""
    if num_bytes == 0:
        return b""
    buf = bytearray()
    while len(buf) < num_bytes:
        chunk = await reader.read(num_bytes - len(buf))
        if not chunk:
            return None
        buf.extend(chunk)
    return bytes(buf)


async def read_ws_frame(reader):
    """讀取並解碼一個客戶端傳來的 WebSocket 訊框，回傳 (opcode, payload_bytes)。"""
    hdr = await _read_exact(reader, 2)
    if hdr is None:
        return None, None
    b1, b2 = hdr[0], hdr[1]
    opcode = b1 & 0x0F
    masked = bool(b2 & 0x80)
    length = b2 & 0x7F

    if length == 126:
        ext = await _read_exact(reader, 2)
        if ext is None:
            return None, None
        length = (ext[0] << 8) | ext[1]
    elif length == 127:
        ext = await _read_exact(reader, 8)
        if ext is None:
            return None, None
        length = 0
        for b in ext:
            length = (length << 8) | b

    # 防護超大封包耗盡 ESP32 RAM
    if length > 8192:
        return OPCODE_CLOSE, b""

    mask_key = None
    if masked:
        mask_key = await _read_exact(reader, 4)
        if mask_key is None:
            return None, None

    payload = await _read_exact(reader, length)
    if payload is None:
        return None, None

    if masked and length > 0:
        unmasked = bytearray(length)
        for i in range(length):
            unmasked[i] = payload[i] ^ mask_key[i & 3]
        payload = bytes(unmasked)

    return opcode, payload


class WebSocketClient:
    def __init__(self, reader, writer):
        self.reader = reader
        self.writer = writer
        self.closed = False
        self._send_lock = asyncio.Lock()

    async def send_frame(self, frame_bytes):
        if self.closed:
            return False
        async with self._send_lock:
            if self.closed:
                return False
            try:
                self.writer.write(frame_bytes)
                await asyncio.wait_for(self.writer.drain(), 5)
                return True
            except Exception:
                self.closed = True
                return False

    async def send_text(self, text):
        return await self.send_frame(build_ws_frame(text.encode("utf-8"), OPCODE_TEXT))

    async def close(self):
        if not self.closed:
            self.closed = True
            try:
                self.writer.write(build_ws_frame(b"", OPCODE_CLOSE))
                await asyncio.wait_for(self.writer.drain(), 1)
            except Exception:
                pass
        try:
            self.writer.close()
            await self.writer.wait_closed()
        except Exception:
            pass


class IoTWebServer:
    """整合靜態網頁、REST API 與 WebSocket 即時推播之非同步伺服器。"""

    def __init__(self, get_state_cb, on_command_cb=None, web_root=None):
        self.get_state_cb = get_state_cb
        self.on_command_cb = on_command_cb
        self.web_root = (web_root or config.WEB_ROOT).rstrip("/")
        self.clients = set()
        self._server = None

    @property
    def client_count(self):
        return len(self.clients)

    async def start(self, host=None, port=None):
        host = host or config.HTTP_HOST
        port = port or config.HTTP_PORT
        self._server = await asyncio.start_server(self._handle_connection, host, port)
        return self._server

    async def stop(self):
        for client in list(self.clients):
            await client.close()
        self.clients.clear()
        if self._server is not None:
            self._server.close()
            try:
                await self._server.wait_closed()
            except Exception:
                pass

    async def broadcast_json(self, data_dict):
        """將資料序列化為 JSON 並同步廣播給所有連線中的 WebSocket 客戶端。"""
        if not self.clients:
            return
        frame = build_ws_frame(json.dumps(data_dict).encode("utf-8"), OPCODE_TEXT)
        dead = []
        for client in list(self.clients):
            ok = await client.send_frame(frame)
            if not ok:
                dead.append(client)
        for client in dead:
            self.clients.discard(client)
            await client.close()

    async def _handle_connection(self, reader, writer):
        keep_open = False
        try:
            req_line = await asyncio.wait_for(reader.readline(), 5)
            if not req_line:
                return
            parts = req_line.decode("utf-8", "ignore").strip().split()
            if len(parts) < 2:
                return
            method, raw_path = parts[0], parts[1]
            path = raw_path.split("?", 1)[0]

            headers = {}
            while True:
                line = await asyncio.wait_for(reader.readline(), 5)
                if not line or line in (b"\r\n", b"\n"):
                    break
                decoded = line.decode("utf-8", "ignore").strip()
                if ":" in decoded:
                    k, v = decoded.split(":", 1)
                    headers[k.strip().lower()] = v.strip()

            if path == "/ws" and "websocket" in headers.get("upgrade", "").lower():
                keep_open = True
                await self._handle_websocket(reader, writer, headers)
            elif method == "GET" and path == "/api/status":
                await self._send_json(writer, self.get_state_cb())
            elif method == "GET" and path in ("/", "/index.html"):
                await self._send_file(writer, self.web_root + "/index.html", "text/html; charset=utf-8")
            else:
                await self._send_error(writer, 404, "Not Found")
        except Exception:
            pass
        finally:
            if not keep_open:
                try:
                    writer.close()
                    await writer.wait_closed()
                except Exception:
                    pass
            gc.collect()

    async def _handle_websocket(self, reader, writer, headers):
        ws_key = headers.get("sec-websocket-key")
        if not ws_key:
            await self._send_error(writer, 400, "Bad WebSocket Request")
            return

        if len(self.clients) >= config.MAX_WS_CLIENTS:
            await self._send_error(writer, 503, "Too Many WebSocket Clients")
            return

        accept_key = compute_ws_accept(ws_key)
        handshake = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            "Sec-WebSocket-Accept: {}\r\n\r\n"
        ).format(accept_key)
        writer.write(handshake.encode("utf-8"))
        await writer.drain()

        client = WebSocketClient(reader, writer)
        self.clients.add(client)

        try:
            # 連線後立即推送最新完整狀態
            await client.send_text(json.dumps(self.get_state_cb()))

            while not client.closed:
                opcode, payload = await read_ws_frame(reader)
                if opcode is None or opcode == OPCODE_CLOSE:
                    break
                if opcode == OPCODE_PING:
                    await client.send_frame(build_ws_frame(payload, OPCODE_PONG))
                elif opcode == OPCODE_TEXT and self.on_command_cb is not None:
                    try:
                        msg = json.loads(payload.decode("utf-8"))
                        await self.on_command_cb(msg, client)
                    except Exception:
                        pass
        except Exception:
            pass
        finally:
            self.clients.discard(client)
            await client.close()

    async def _send_json(self, writer, payload):
        body = json.dumps(payload).encode("utf-8")
        resp = (
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: application/json; charset=utf-8\r\n"
            "Cache-Control: no-cache\r\n"
            "Content-Length: {}\r\n"
            "Connection: close\r\n\r\n"
        ).format(len(body))
        writer.write(resp.encode("utf-8"))
        writer.write(body)
        await writer.drain()

    async def _send_file(self, writer, file_path, content_type):
        try:
            with open(file_path, "rb") as f:
                header = (
                    "HTTP/1.1 200 OK\r\n"
                    "Content-Type: {}\r\n"
                    "Cache-Control: no-cache\r\n"
                    "Connection: close\r\n\r\n"
                ).format(content_type)
                writer.write(header.encode("utf-8"))
                await writer.drain()
                while True:
                    chunk = f.read(1024)
                    if not chunk:
                        break
                    writer.write(chunk)
                    await writer.drain()
        except OSError:
            await self._send_error(writer, 404, "index.html Not Found")

    async def _send_error(self, writer, code, message):
        body = "{} {}".format(code, message).encode("utf-8")
        resp = (
            "HTTP/1.1 {} {}\r\n"
            "Content-Type: text/plain; charset=utf-8\r\n"
            "Content-Length: {}\r\n"
            "Connection: close\r\n\r\n"
        ).format(code, message, len(body))
        writer.write(resp.encode("utf-8"))
        writer.write(body)
        await writer.drain()
