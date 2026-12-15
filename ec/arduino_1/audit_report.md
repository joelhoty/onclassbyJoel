# DHT11 與 SSD1306 技術與通訊資料蒐集稽核紀錄

- **稽核執行時間**：`2026-12-15 09:11:38 ~ 09:12:13 +08:00`
- **檢證方式**：透過 `search_web` 取得技術摘要與來源重導向連結後，使用 PowerShell `Invoke-WebRequest -Method Head -TimeoutSec 10` 解析最終目標 URL 並驗證 HTTP 回應狀態碼。

---

## 一、技術與通訊重點檢核摘要

### 1. DHT11 溫濕度感測器
- **電氣與量測規格**：工作電壓 `3.3V ~ 5.5V DC`；濕度範圍 `20% ~ 90% RH`（精度 `±5% RH`）；溫度範圍 `0°C ~ 50°C`（精度 `±2°C`）；建議讀取間隔 `>= 2 秒`（Datasheet 最低週期為 1 秒）。
- **單線雙向通訊協定 (Single-Wire)**：
  - 閒置時由上拉電阻（`4.7kΩ ~ 10kΩ`）維持高電位。
  - 主機拉低至少 `18 ms` 後拉高等待 `20 ~ 40 µs` 送出 Start 訊號。
  - DHT11 回應 `80 µs` 低電位 + `80 µs` 高電位。
  - 依序傳送 **40-bit 資料**（8-bit 濕度整數 + 8-bit 濕度小數 + 8-bit 溫度整數 + 8-bit 溫度小數 + 8-bit Checksum）。
  - 位元編碼皆以 `50 µs` 低電位起始，高電位 `26 ~ 28 µs` 為 `0`，`70 µs` 為 `1`。
  - 校驗公式：`Checksum = (Byte0 + Byte1 + Byte2 + Byte3) & 0xFF`。

### 2. SSD1306 I2C OLED 顯示器
- **實體層與速率**：標準雙線 I2C（`SDA`、`SCL`），支援 Standard-mode（`100 kbps`）與 Fast-mode（`400 kbps`）。
- **I2C 從端位址**：依硬體 `SA0` 腳位決定為 `0x3C`（`SA0 = 0`，寫入位址 `0x78`）或 `0x3D`（`SA0 = 1`，寫入位址 `0x7A`）。
- **I2C 寫入框架與 Control Byte**：
  - 順序：`START` → `Slave Address + W(0)` → `ACK` → `Control Byte` → `Command / Data Bytes` → `STOP`。
  - `Control Byte` 結構：`[Co][D/C#][0][0][0][0][0][0]`：
    - `0x00`（`Co=0, D/C#=0`）：後續為單一或連續指令（Command）。
    - `0x80`（`Co=1, D/C#=0`）：指令串流（每個資料位元組後接下一個 Control Byte）。
    - `0x40`（`Co=0, D/C#=1`）：後續為連續 GDDRAM 顯示像素資料（寫入時欄位位址自動遞增）。

---

## 二、資料檢證紀錄表（含取得時間與連結實測結果）

| 主題 | 來源網域 | 取得 / 檢證時間 (`+08:00`) | HTTP 狀態 | 是否可確實取得 | 解析後實際目標連結 | 備註 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DHT11** | `mouser.com` | `2026-12-15 09:12:02` | `HTTP 200` | **是 (OK)** | https://www.mouser.com/datasheet/2/758/DHT11-Technical-Data-Sheet-Translated-Version-1143054.pdf | 官方英文翻譯版 Datasheet PDF，可直接下載 |
| **DHT11** | `upm.es` | `2026-12-15 09:12:03` | `HTTP 200` | **是 (OK)** | https://moodle.upm.es/en-abierto/pluginfile.php/47163/mod_page/content/10/DHT11.PDF | 大學課程公開存檔之 DHT11 PDF |
| **DHT11** | `waveshare.com` | `2026-12-15 09:12:06` | `HTTP 200` | **是 (OK)** | https://www.waveshare.com/wiki/DHT11_Temperature-Humidity_Sensor | Waveshare 技術 Wiki 頁面 |
| **DHT11** | `tme.eu` | `2026-12-15 09:12:08` | `HTTP 403` | **否 (FAIL)** | https://www.tme.eu/Document/7a4fd48d400b8c4c8309ef1e2b13cdd4/MR003-005-1.pdf | 伺服器回傳 403 Forbidden（自動化請求被擋） |
| **DHT11** | `nznelectronics.co.nz` | `2026-12-15 09:12:08` | `HTTP 200` | **是 (OK)** | https://www.nznelectronics.co.nz/apps/nzn/doc/dht11-temperature-humidity-sensor-bare-4-pin/46287718678624 | 產品規格與接腳文件 |
| **SSD1306** | `soldered.com` | `2026-12-15 09:12:10` | `HTTP 200` | **是 (OK)** | https://docs.soldered.com/ssd1306/how-it-works/ | SSD1306 運作原理技術文件 |
| **SSD1306** | `arduino-forth.com` | `2026-12-15 09:12:10` | `HTTP 200` | **是 (OK)** | https://arduino-forth.com/article/composants_displays_SSD1306oled128x32 | 含 Control Byte (`0x00`/`0x40`/`0x80`) 說明 |
| **SSD1306** | `stackexchange.com` | `2026-12-15 09:12:13` | `HTTP 403` | **否 (FAIL)** | https://electronics.stackexchange.com/questions/411116/not-understanding-ssd1306-oled-display-datasheet | 自動化 HEAD 請求回傳 403（防爬蟲阻擋） |
| **SSD1306** | `banana-pi.org` | `2026-12-15 09:12:13` | `HTTP 200` | **是 (OK)** | https://docs.banana-pi.org/en/BPI-Leaf-S3/MicroPython/I2C_SSD1306_OLED_display | 含 I2C 位址 `0x3C` 技術說明 |

---

## 三、稽核結論
- **實測樣本數**：9 筆搜尋來源重導向連結。
- **可確實取得 (`HTTP 200`)**：7 筆（77.8%），其中包含 Mouser 的 DHT11 完整 Datasheet PDF 與 Soldered / Arduino-Forth 的 SSD1306 技術文件，足以支撐前述程式設計與原理說明。
- **無法透過自動化請求取得 (`HTTP 403`)**：2 筆（22.2%），皆因目標網站對無瀏覽器特徵之 `HEAD` 請求回傳 `403 Forbidden`，建議稽核時改以瀏覽器人工開啟或採信 `HTTP 200` 之一次來源（如 Mouser Datasheet）。
