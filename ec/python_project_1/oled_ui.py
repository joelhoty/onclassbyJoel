"""
SSD1306 128x64 OLED 顯示介面模組
包含自訂像素點陣圖示 (Wi-Fi、溫度計、水滴、度數符號 °C、PIR 人體感應、天氣符號)，
同步顯示 IP 位址、本地 DHT22 溫濕度、PIR 狀態以及網路氣象資訊。
"""

# 8x8 點陣圖示 (每個位元代表一個像素，MSB 在左)
ICON_WIFI = (
    0b00000000,
    0b01111110,
    0b10000001,
    0b00111100,
    0b01000010,
    0b00011000,
    0b00000000,
    0b00011000,
)

ICON_WIFI_OFF = (
    0b10000001,
    0b01111110,
    0b10100101,
    0b00011000,
    0b01011010,
    0b00100100,
    0b01000010,
    0b10011001,
)

# 溫度計符號 (8x10)
ICON_THERMO = (
    0b00011000,
    0b00100100,
    0b00100100,
    0b00101100,
    0b00101100,
    0b00101100,
    0b01011110,
    0b01111110,
    0b01111110,
    0b00111100,
)

# 水滴 (濕度) 符號 (8x10)
ICON_DROP = (
    0b00010000,
    0b00011000,
    0b00111000,
    0b00111100,
    0b01111100,
    0b01101110,
    0b11001110,
    0b11011110,
    0b01111100,
    0b00111000,
)

# 紅外線人體感應 - 偵測到移動 (8x8)
ICON_PIR_ACTIVE = (
    0b00011000,
    0b00011000,
    0b01111110,
    0b10011001,
    0b00011000,
    0b00100100,
    0b01000010,
    0b10000001,
)

# 紅外線人體感應 - 待命 (8x8)
ICON_PIR_IDLE = (
    0b00011000,
    0b00011000,
    0b00111100,
    0b00111100,
    0b00011000,
    0b00011000,
    0b00100100,
    0b00100100,
)

# 天氣符號 - 晴天 (8x8)
ICON_SUN = (
    0b00010000,
    0b01000100,
    0b00111000,
    0b10111010,
    0b00111000,
    0b01000100,
    0b00010000,
    0b00000000,
)

# 天氣符號 - 多雲 (8x8)
ICON_CLOUD = (
    0b00000000,
    0b00011000,
    0b00111100,
    0b01111110,
    0b11111111,
    0b11111111,
    0b01111110,
    0b00000000,
)

# 天氣符號 - 雨天 (8x8)
ICON_RAIN = (
    0b00111000,
    0b01111100,
    0b11111110,
    0b01111100,
    0b00000000,
    0b01001001,
    0b00100100,
    0b01001000,
)

# 天氣符號 - 雷雨 (8x8)
ICON_STORM = (
    0b00111100,
    0b01111110,
    0b11111111,
    0b01111110,
    0b00011000,
    0b00110000,
    0b00011000,
    0b00100000,
)

# 角度符號 ° (4x4 嵌入於 8-bit 高位)
ICON_DEGREE = (
    0b01100000,
    0b10010000,
    0b10010000,
    0b01100000,
)


def _select_weather_icon(icon_type):
    if icon_type == "sun":
        return ICON_SUN
    if icon_type == "rain":
        return ICON_RAIN
    if icon_type == "storm":
        return ICON_STORM
    return ICON_CLOUD


class OLEDDisplay:
    """封裝 SSD1306 128x64 顯示邏輯，無硬體時自動安全降級為空操作。"""

    def __init__(self, oled=None):
        self.oled = oled
        self.available = oled is not None
        self._anim_step = 0

    def draw_bitmap(self, x, y, bitmap, width=8, color=1):
        if not self.available:
            return
        for row_idx, bits in enumerate(bitmap):
            for col_idx in range(width):
                if bits & (1 << (7 - col_idx)):
                    self.oled.pixel(x + col_idx, y + row_idx, color)

    def draw_temp_with_unit(self, x, y, value_str):
        """繪製溫度數值並加上 °C 符號。"""
        if not self.available:
            return
        self.oled.text(value_str, x, y, 1)
        deg_x = x + len(value_str) * 8 + 1
        self.draw_bitmap(deg_x, y, ICON_DEGREE, width=4, color=1)
        self.oled.text("C", deg_x + 5, y, 1)

    def show_boot_status(self, ssid, status_text):
        """顯示開機與 Wi-Fi 連線中畫面。"""
        if not self.available:
            return
        self._anim_step = (self._anim_step + 1) % 4
        dots = "." * self._anim_step
        self.oled.fill(0)
        self.draw_bitmap(0, 2, ICON_WIFI)
        self.oled.text("NodeMCU-32S", 12, 2, 1)
        self.oled.hline(0, 14, 128, 1)
        self.oled.text("WiFi Connecting", 0, 20, 1)
        self.oled.text("SSID:" + ssid[:11], 0, 34, 1)
        self.oled.text((status_text + dots)[:16], 0, 48, 1)
        self.oled.show()

    def show_wifi_connected(self, ip_addr, ssid):
        """Wi-Fi 連線成功取得 IP 後的即時顯示畫面。"""
        if not self.available:
            return
        self.oled.fill(0)
        self.draw_bitmap(0, 2, ICON_WIFI)
        self.oled.text("WiFi Connected", 10, 2, 1)
        self.oled.hline(0, 14, 128, 1)
        self.oled.text("SSID:" + ssid[:11], 0, 22, 1)
        self.oled.text("IP Address:", 0, 36, 1)
        self.oled.text(ip_addr[:16], 0, 50, 1)
        self.oled.show()

    def render_dashboard(self, wifi_info, dht_data, pir_data, weather_data, footer_page=0):
        """
        主儀表板畫面 (128x64):
        - 頂部 (y=0..14): Wi-Fi 圖示 + 取得的 IP 位址
        - 中段 (y=17..45):
            左半邊: DHT22 溫度計圖示 + 溫度 °C / 水滴圖示 + 濕度 %
            右半邊: PIR 人體感應圖示 + 狀態 (MOTION / CLEAR) 與訊號強度
        - 底部 (y=48..63):
            輪播顯示網路氣象 (天氣圖示 + 室外溫濕度) 與 IP 城市/風速
        """
        if not self.available:
            return

        self.oled.fill(0)

        # 1. 頂部列：Wi-Fi 圖示 + IP 位址
        connected = wifi_info.get("connected", False)
        ip_str = wifi_info.get("ip", "0.0.0.0")
        self.draw_bitmap(0, 2, ICON_WIFI if connected else ICON_WIFI_OFF)
        if connected:
            ip_x = 8 if len(ip_str) >= 15 else 10
            self.oled.text(ip_str[:15], ip_x, 2, 1)
        else:
            self.oled.text("WiFi Offline", 10, 2, 1)
        self.oled.hline(0, 14, 128, 1)

        # 2. 中段左側：本地 DHT22 溫濕度 + 符號
        temp = dht_data.get("temperature")
        hum = dht_data.get("humidity")
        self.draw_bitmap(0, 18, ICON_THERMO)
        if temp is not None:
            self.draw_temp_with_unit(11, 19, "{:.1f}".format(temp))
        else:
            self.oled.text("--.-", 11, 19, 1)

        self.draw_bitmap(0, 32, ICON_DROP)
        if hum is not None:
            self.oled.text("{:.1f}%".format(hum), 11, 33, 1)
        else:
            self.oled.text("--.-%", 11, 33, 1)

        # 中段分隔線與右側：PIR 狀態與符號
        self.oled.vline(72, 16, 29, 1)
        motion = pir_data.get("motion", False)
        self.draw_bitmap(76, 19, ICON_PIR_ACTIVE if motion else ICON_PIR_IDLE)
        if motion:
            # 反白框突顯人員移動警示
            self.oled.fill_rect(86, 18, 42, 10, 1)
            self.oled.text("MOVE!", 87, 19, 0)
        else:
            self.oled.text("IDLE", 88, 19, 1)

        # 顯示觸發次數或 Wi-Fi RSSI
        rssi = wifi_info.get("rssi")
        if rssi is not None:
            self.oled.text("{}dB".format(rssi)[:6], 76, 33, 1)
        else:
            self.oled.text("P:{}".format(pir_data.get("trigger_count", 0))[:6], 76, 33, 1)

        # 3. 底部列：網路免費氣候資訊 (依 IP 定位)
        self.oled.hline(0, 47, 128, 1)
        if weather_data and weather_data.get("ok"):
            icon = _select_weather_icon(weather_data.get("icon", "cloud"))
            self.draw_bitmap(0, 52, icon)
            if footer_page % 2 == 0:
                w_temp = weather_data.get("temperature")
                w_hum = weather_data.get("humidity")
                if w_temp is not None:
                    self.oled.text("W:", 10, 52, 1)
                    self.draw_temp_with_unit(26, 52, "{:.1f}".format(w_temp))
                if w_hum is not None:
                    self.oled.text("{}%".format(int(round(w_hum))), 86, 52, 1)
            else:
                city = weather_data.get("city") or "Online"
                cond = weather_data.get("condition_en") or ""
                line = "{} {}".format(city[:8], cond[:6]).strip()
                self.oled.text(line[:14], 10, 52, 1)
        else:
            self.draw_bitmap(0, 52, ICON_CLOUD)
            self.oled.text("Weather sync..", 10, 52, 1)

        self.oled.show()
