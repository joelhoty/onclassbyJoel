# 參考資料與技術文獻索引 (Reference)

本文件彙整 `Arduino Uno + DHT11 + SSD1306 (I2C)` 專案所使用之本地產出檔案與經檢證之外部技術參考來源。

---

## 一、專案本地檔案

| 檔案 | 說明 |
| :--- | :--- |
| [`dht11/dht11.ino`](dht11/dht11.ino) | Arduino Uno 主程式（GPIO 2 接 DHT11，使用 `DHT_Unified` 與 `U8g2` Page Buffer 驅動 SSD1306 I2C OLED） |
| [`wiring.svg`](wiring.svg) | Arduino Uno、DHT11 與 SSD1306 詳細接線圖（含腳位對照與色碼標註） |
| [`dht11.html`](dht11.html) | 互動式程式解說網頁（含函式庫、資料流圖、核心程式碼、感測器原理與 Live Simulator） |
| [`audit_report.md`](audit_report.md) | 技術資料蒐集與連結可達性稽核報告 |

---

## 二、DHT11 溫濕度感測器參考資料

### 已實測可取得 (`HTTP 200 OK`)
1. **Mouser — DHT11 Technical Data Sheet (Translated Version)**
   - 連結：https://www.mouser.com/datasheet/2/758/DHT11-Technical-Data-Sheet-Translated-Version-1143054.pdf
   - 檢證時間：`2026-12-15 09:12:02 +08:00`
   - 內容摘要：工作電壓 `3.3V–5.5V`、濕度 `20–90% RH (±5% RH)`、溫度 `0–50°C (±2°C)`、單線雙向通訊時序與 40-bit 資料格式。
2. **Universidad Politécnica de Madrid (UPM) — DHT11 Datasheet PDF**
   - 連結：https://moodle.upm.es/en-abierto/pluginfile.php/47163/mod_page/content/10/DHT11.PDF
   - 檢證時間：`2026-12-15 09:12:03 +08:00`
   - 內容摘要：電氣特性與單線通訊時序規格文件。
3. **Waveshare Wiki — DHT11 Temperature-Humidity Sensor**
   - 連結：https://www.waveshare.com/wiki/DHT11_Temperature-Humidity_Sensor
   - 檢證時間：`2026-12-15 09:12:06 +08:00`
   - 內容摘要：感測器規格整理與應用說明。
4. **NZN Electronics — DHT11 Temperature Humidity Sensor (Bare 4-Pin)**
   - 連結：https://www.nznelectronics.co.nz/apps/nzn/doc/dht11-temperature-humidity-sensor-bare-4-pin/46287718678624
   - 檢證時間：`2026-12-15 09:12:08 +08:00`
   - 內容摘要：4-pin 裸裝接腳定義、上拉電阻建議（`4.7kΩ–10kΩ`）與建議採樣間隔（`>= 2 秒`）。

### 自動化請求受限 (`HTTP 403 Forbidden`)
5. **TME — MR003-005-1.pdf**
   - 連結：https://www.tme.eu/Document/7a4fd48d400b8c4c8309ef1e2b13cdd4/MR003-005-1.pdf
   - 檢證時間：`2026-12-15 09:12:08 +08:00`
   - 備註：伺服器對自動化 `HEAD` 請求回傳 `403 Forbidden`，需以瀏覽器手動開啟確認。

---

## 三、SSD1306 I2C OLED 參考資料

### 已實測可取得 (`HTTP 200 OK`)
1. **Soldered Electronics Docs — How SSD1306 Works**
   - 連結：https://docs.soldered.com/ssd1306/how-it-works/
   - 檢證時間：`2026-12-15 09:12:10 +08:00`
   - 內容摘要：SSD1306 顯示原理、7-bit I2C 從端位址（`0x3C` / `0x3D`）與顯示記憶體結構。
2. **Arduino-Forth — SSD1306 OLED Display**
   - 連結：https://arduino-forth.com/article/composants_displays_SSD1306oled128x32
   - 檢證時間：`2026-12-15 09:12:10 +08:00`
   - 內容摘要：I2C Control Byte 定義（`0x00` 單一指令、`0x80` 指令串流、`0x40` GDDRAM 資料串流）。
3. **Banana Pi Docs — I2C SSD1306 OLED Display**
   - 連結：https://docs.banana-pi.org/en/BPI-Leaf-S3/MicroPython/I2C_SSD1306_OLED_display
   - 檢證時間：`2026-12-15 09:12:13 +08:00`
   - 內容摘要：I2C 接線與預設位址 `0x3C` 說明。

### 自動化請求受限 (`HTTP 403 Forbidden`)
4. **Electrical Engineering Stack Exchange — Understanding SSD1306 OLED Display Datasheet**
   - 連結：https://electronics.stackexchange.com/questions/411116/not-understanding-ssd1306-oled-display-datasheet
   - 檢證時間：`2026-12-15 09:12:13 +08:00`
   - 備註：自動化 `HEAD` 請求回傳 `403 Forbidden`（網站防爬蟲機制）。

---

## 四、使用之 Arduino 函式庫清單

| 程式庫名稱 | 用途 |
| :--- | :--- |
| `Wire.h` | Arduino 內建硬體 I2C 通訊庫（Uno 對應 `A4=SDA`, `A5=SCL`） |
| `U8g2` (`U8g2lib.h`) | 單色顯示器繪圖函式庫（本專案採 `_1_` Page Buffer 模式節省 SRAM） |
| `Adafruit Unified Sensor` (`Adafruit_Sensor.h`) | 統一感測器抽象層（提供 `sensor_t` 與 `sensors_event_t`） |
| `DHT sensor library` (`DHT.h`, `DHT_U.h`) | DHT11 驅動與 `DHT_Unified` 介面實作 |
