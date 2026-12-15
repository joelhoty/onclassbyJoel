# NodeMCU-32S 物聯網監控平台 (MicroPython)

> **最後更新時間**: 2026-12-15 15:07:16 (UTC+8)
> **使用模型**: GPT-6 (Codex)
> **執行 Agent**: Codex /root

依據 `plan.md` 實作的 ESP32 (NodeMCU-32S) MicroPython 物聯網監控系統，整合 **Wi-Fi 自動取得 IP**、**SSD1306 128×64 OLED 圖形符號介面**、**WebSocket 即時網頁儀表板**、**DHT22 溫濕度**、**PIR 紅外線人體感應**、**系統資源監控**，以及**依公開 IP 自動定位的免費即時氣象資訊**。

---

## 功能特色

1. **Wi-Fi 自動連線與 IP 顯示**：連線至 `YOUR_WIFI_SSID`（WPA2: `YOUR_WIFI_PASSWORD`），DHCP 自動取得 IP 後顯示於 OLED 螢幕頂部與序列埠，斷線自動重連。
2. **即時 WebSocket 儀表板**：內建非同步 HTTP 與 RFC 6455 WebSocket 伺服器（Port 80），無需外部套件，支援多瀏覽器同時連線、自動重連與雙向控制指令。
3. **SSD1306 128×64 OLED 圖示介面**：內建自訂點陣圖示（Wi-Fi、溫度計、水滴、`°C`、人體移動、晴/雲/雨/雷天氣符號），同步顯示本地 DHT22 溫濕度、PIR 狀態與網路氣象。
4. **PIR 紅外線人體感應（GPIO 16）**：中斷 + 高頻輪詢偵測移動，狀態變化立即透過 WebSocket 推播至網頁並記錄事件歷史與累計觸發次數。
5. **ESP32 系統資訊與資源監控**：即時顯示 RAM 使用率、Flash 儲存空間、CPU 頻率、晶片溫度、運行時間（Uptime）、Wi-Fi 訊號強度（RSSI）、MAC 位址與 WebSocket 線上連線數。
6. **免費 IP 自動定位氣象**：透過非同步 HTTP 呼叫 `ip-api.com` 取得對外公開 IP 位置，再向 `Open-Meteo` 取得免金鑰即時天氣（氣溫、體感、濕度、風速、WMO 天氣狀態），並於網頁自動計算**室內外溫差與濕度差**。

---

## 硬體接線表 (NodeMCU-32S)

| 模組 | 模組腳位 | NodeMCU-32S 腳位 | 備註 |
| :--- | :--- | :--- | :--- |
| **SSD1306 OLED (128×64 I2C)** | VCC / GND | 3.3V / GND | I2C 位址 `0x3C`（若為 `0x3D` 會自動偵測） |
| | SDA | **GPIO 21** | I2C0 SDA |
| | SCL | **GPIO 22** | I2C0 SCL |
| **DHT22 溫濕度感測器** | VCC / GND | 3.3V / GND | 裸晶片建議加 4.7kΩ~10kΩ 上拉電阻；模組版通常已內建 |
| | DATA | **GPIO 25** | 預設每 3 秒讀取一次 |
| **PIR 紅外線感應器 (如 HC-SR501)** | VCC / GND | 5V (VIN) 或 3.3V / GND | 依模組規格供電；訊號輸出為 3.3V 邏輯 |
| | OUT | **GPIO 16** | 高電位 (`1`) 表示偵測到移動 |

---

## 專案檔案結構

```text
D:\python_project_1\
├── boot.py              # 開機初始化 (關閉底層雜訊、釋放記憶體)
├── main.py              # 主程式：Wi-Fi 管理與多任務非同步排程
├── config.py            # Wi-Fi、GPIO 腳位、I2C 與輪詢週期集中設定
├── ssd1306.py           # 純 MicroPython SSD1306 I2C 驅動程式
├── oled_ui.py           # OLED 128×64 畫面與點陣符號圖示繪製
├── sensors.py           # DHT22、PIR 與 ESP32 系統資源收集模組
├── weather_service.py   # 非同步 HTTP 免費 IP 定位 + Open-Meteo 氣象服務
├── web_server.py        # 非同步 HTTP 串流伺服器 + RFC 6455 WebSocket 伺服器
├── www/
│   └── index.html       # 響應式暗色物聯網儀表板 (零外部 CDN 依賴)
└── tests/
    └── test_local.py    # 電腦端自動化單元與整合測試腳本
```

---

## 上傳至 NodeMCU-32S 步驟

上傳前，請在本機的 `config.py` 填入自己的 Wi-Fi 名稱與密碼，分別取代 `YOUR_WIFI_SSID` 和 `YOUR_WIFI_PASSWORD`。

### 方法一：使用 Thonny IDE（最簡單）
1. 確認 NodeMCU-32S 已燒錄 MicroPython 韌體（建議 v1.20 以上）。
2. 開啟 Thonny，右下角選擇 `MicroPython (ESP32)` 與對應 COM 埠。
3. 在 ESP32 根目錄建立 `www` 資料夾，將本專案的下列檔案依相同結構上傳至 ESP32：
   - `boot.py`, `main.py`, `config.py`, `ssd1306.py`, `oled_ui.py`, `sensors.py`, `weather_service.py`, `web_server.py`
   - `www/index.html`
4. 按下 ESP32 的 `EN/RST` 重置鍵（或在 Thonny 執行 `main.py`）。
5. 觀察 OLED 螢幕顯示取得的 DHCP IP（例如 `192.168.x.x`），以同區網電腦或手機瀏覽器開啟 `http://<該IP>` 即可觀看即時儀表板。

### 方法二：使用 `mpremote` 命令列
```powershell
pip install mpremote
mpremote connect auto fs mkdir :www
mpremote connect auto fs cp boot.py main.py config.py ssd1306.py oled_ui.py sensors.py weather_service.py web_server.py :
mpremote connect auto fs cp www/index.html :www/index.html
mpremote connect auto reset
```

---

## 電腦端驗證測試

在電腦端即可驗證語法、OLED 像素邊界、真實免費 IP 氣象 API 與 WebSocket 伺服器：

```powershell
python tests\test_local.py
```

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-15 15:07:16] [GPT-6 (Codex) / Codex /root] 發布教材
- **模型/Agent**: GPT-6 (Codex) / Codex /root
- **Prompt 原文**:
  ```text
  檢查資料更新 重新索引後提交上傳
  ```
- **變更摘要**: 整理提交版本，將 Wi-Fi 連線資料改為範例值。
