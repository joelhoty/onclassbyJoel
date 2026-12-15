"""
免費 IP 定位與即時氣象服務模組 (純非同步 HTTP，無需 API Key，不阻塞 WebSocket)
1. 透過 http://ip-api.com 依據裝置對外公開 IP 取得城市、國家與經緯度
2. 透過 http://api.open-meteo.com 取得該座標之即時氣溫、相對濕度、體感溫度、風速與 WMO 天氣代碼
"""

import gc
import json

try:
    import asyncio
except ImportError:
    import uasyncio as asyncio

import config


# WMO Weather interpretation codes -> (中文描述, OLED英文簡稱, 圖示類型, Emoji)
WMO_CODE_MAP = {
    0: ("晴朗無雲", "Clear", "sun", "☀️"),
    1: ("大致晴朗", "Mainly", "sun", "🌤️"),
    2: ("局部多雲", "Cloudy", "cloud", "⛅"),
    3: ("陰天", "Overcst", "cloud", "☁️"),
    45: ("起霧", "Fog", "cloud", "🌫️"),
    48: ("霧凇", "RimeFog", "cloud", "🌫️"),
    51: ("毛毛雨", "Drizzle", "rain", "🌦️"),
    53: ("小雨", "Drizzle", "rain", "🌦️"),
    55: ("密集毛毛雨", "Drizzle", "rain", "🌧️"),
    56: ("凍毛毛雨", "FrzDrz", "rain", "🌧️"),
    57: ("強凍毛毛雨", "FrzDrz", "rain", "🌧️"),
    61: ("小雨", "LtRain", "rain", "🌧️"),
    63: ("中雨", "Rain", "rain", "🌧️"),
    65: ("大雨", "HvyRain", "rain", "🌧️"),
    66: ("凍雨", "FrzRain", "rain", "🌧️"),
    67: ("強凍雨", "FrzRain", "rain", "🌧️"),
    71: ("小雪", "LtSnow", "cloud", "🌨️"),
    73: ("中雪", "Snow", "cloud", "🌨️"),
    75: ("大雪", "HvySnow", "cloud", "❄️"),
    77: ("雪粒", "Snow", "cloud", "❄️"),
    80: ("零星陣雨", "Shower", "rain", "🌦️"),
    81: ("陣雨", "Shower", "rain", "🌧️"),
    82: ("強陣雨", "HvyShwr", "storm", "⛈️"),
    85: ("陣雪", "SnowShw", "cloud", "🌨️"),
    86: ("強陣雪", "SnowShw", "cloud", "❄️"),
    95: ("雷雨", "Storm", "storm", "⛈️"),
    96: ("雷雨伴隨小冰雹", "Hail", "storm", "⛈️"),
    99: ("雷雨伴隨大冰雹", "Hail", "storm", "⛈️"),
}


def decode_wmo_code(code):
    if code in WMO_CODE_MAP:
        return WMO_CODE_MAP[code]
    return ("多雲", "Cloudy", "cloud", "☁️")


async def _read_chunked_body(reader):
    """解析 HTTP Transfer-Encoding: chunked 回應主體。"""
    chunks = []
    while True:
        size_line = await reader.readline()
        if not size_line:
            break
        size_str = size_line.strip().split(b";")[0]
        if not size_str:
            continue
        chunk_size = int(size_str, 16)
        if chunk_size == 0:
            # 讀取結尾空白行
            await reader.readline()
            break
        remaining = chunk_size
        while remaining > 0:
            part = await reader.read(min(remaining, 1024))
            if not part:
                break
            chunks.append(part)
            remaining -= len(part)
        # 讀取每個 chunk 後的 CRLF
        await reader.readline()
    return b"".join(chunks)


async def http_get_json(host, path, port=80, timeout_s=10):
    """
    輕量非同步 HTTP/1.1 GET JSON 客戶端，專為 ESP32 MicroPython 設計，
    避免 urequests 阻塞主事件迴圈並節省記憶體。
    """
    reader = None
    writer = None
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(host, port), timeout_s
        )
        req = (
            "GET {} HTTP/1.1\r\n"
            "Host: {}\r\n"
            "User-Agent: NodeMCU32S-IoT/1.0\r\n"
            "Accept: application/json\r\n"
            "Connection: close\r\n\r\n"
        ).format(path, host)
        writer.write(req.encode("utf-8"))
        await asyncio.wait_for(writer.drain(), timeout_s)

        status_line = await asyncio.wait_for(reader.readline(), timeout_s)
        if not status_line:
            raise OSError("Empty HTTP response")
        parts = status_line.decode("utf-8", "ignore").split()
        status_code = int(parts[1]) if len(parts) >= 2 else 0

        headers = {}
        while True:
            line = await asyncio.wait_for(reader.readline(), timeout_s)
            if not line or line in (b"\r\n", b"\n"):
                break
            decoded = line.decode("utf-8", "ignore").strip()
            if ":" in decoded:
                k, v = decoded.split(":", 1)
                headers[k.strip().lower()] = v.strip()

        if status_code != 200:
            raise OSError("HTTP status {}".format(status_code))

        if "chunked" in headers.get("transfer-encoding", "").lower():
            body = await asyncio.wait_for(_read_chunked_body(reader), timeout_s)
        else:
            chunks = []
            while True:
                part = await asyncio.wait_for(reader.read(1024), timeout_s)
                if not part:
                    break
                chunks.append(part)
            body = b"".join(chunks)

        return json.loads(body.decode("utf-8"))
    finally:
        if writer is not None:
            try:
                writer.close()
                await writer.wait_closed()
            except Exception:
                pass
        gc.collect()


class WeatherService:
    """利用公開 IP 定位並抓取 Open-Meteo 免費即時氣象資料。"""

    def __init__(self, timeout_s=None):
        self.timeout_s = timeout_s or config.HTTP_CLIENT_TIMEOUT_S
        self.data = {
            "ok": False,
            "source": "Open-Meteo (IP Auto)",
            "public_ip": None,
            "city": None,
            "region": None,
            "country": None,
            "latitude": None,
            "longitude": None,
            "timezone": None,
            "temperature": None,
            "apparent_temperature": None,
            "humidity": None,
            "wind_speed": None,
            "weather_code": None,
            "condition": "載入中...",
            "condition_en": "Sync",
            "icon": "cloud",
            "emoji": "☁️",
            "observed_time": None,
            "last_error": None,
        }
        self._busy = False

    async def refresh(self):
        """執行 IP 定位與氣象更新，回傳是否成功。"""
        if self._busy:
            return self.data["ok"]
        self._busy = True
        gc.collect()
        try:
            # 步驟 1: 若尚未取得座標，先透過免費 ip-api.com 取得公網 IP 與位置
            if self.data["latitude"] is None or self.data["longitude"] is None:
                geo = await http_get_json(
                    "ip-api.com",
                    "/json/?fields=status,country,regionName,city,lat,lon,query,timezone",
                    timeout_s=self.timeout_s,
                )
                if geo.get("status") != "success":
                    raise ValueError("IP geolocation failed")
                self.data["public_ip"] = geo.get("query")
                self.data["city"] = geo.get("city") or geo.get("regionName") or "Unknown"
                self.data["region"] = geo.get("regionName") or ""
                self.data["country"] = geo.get("country") or ""
                self.data["latitude"] = geo.get("lat")
                self.data["longitude"] = geo.get("lon")
                self.data["timezone"] = geo.get("timezone") or "auto"

            # 步驟 2: 使用經緯度向 Open-Meteo 抓取即時天氣
            lat = self.data["latitude"]
            lon = self.data["longitude"]
            path = (
                "/v1/forecast?latitude={}&longitude={}"
                "&current=temperature_2m,relative_humidity_2m,apparent_temperature,"
                "weather_code,wind_speed_10m&timezone=auto"
            ).format(lat, lon)
            wx = await http_get_json("api.open-meteo.com", path, timeout_s=self.timeout_s)
            current = wx.get("current") or {}

            code = current.get("weather_code")
            cond_zh, cond_en, icon, emoji = decode_wmo_code(code)

            self.data["temperature"] = current.get("temperature_2m")
            self.data["apparent_temperature"] = current.get("apparent_temperature")
            self.data["humidity"] = current.get("relative_humidity_2m")
            self.data["wind_speed"] = current.get("wind_speed_10m")
            self.data["weather_code"] = code
            self.data["condition"] = cond_zh
            self.data["condition_en"] = cond_en
            self.data["icon"] = icon
            self.data["emoji"] = emoji
            self.data["observed_time"] = current.get("time")
            self.data["ok"] = True
            self.data["last_error"] = None
            return True
        except Exception as exc:
            self.data["last_error"] = str(exc)
            return False
        finally:
            self._busy = False
            gc.collect()

    def reset_location(self):
        """重設快取座標，強制下次更新重新依 IP 定位。"""
        self.data["latitude"] = None
        self.data["longitude"] = None

    def to_dict(self):
        return dict(self.data)
