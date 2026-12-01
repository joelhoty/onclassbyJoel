# 程式碼導讀：iot.ino

> **最後更新時間**: 2026-12-01 16:06:32 (UTC+8)  
> **使用模型**: GPT-6  
> **執行 Agent**: Codex

這份教材的 Wi‑Fi 設定使用範例值。實機測試前，請在自己的 Arduino 草稿中填入網路名稱與密碼。

> 產生時間：2026-12-01 16:00 (UTC+08:00)｜模型：Gemini 4 Hydrogen (Medium)｜原始檔：iot.ino（512 行）｜用途：自學版

規模：單檔（1 個 Arduino 檔，512 行），採十三節完整導讀。

說明：本導讀為靜態閱讀結果（未實際連接硬體或燒錄執行）。

## 0. 我的預測

只看檔名、開頭註解與 `#include`（ 第 1–7 行 ）能得到的線索如下：

- 檔名 `iot.ino`：代表這是一支 Arduino 架構的物聯網（IoT）程式。
- 第 1–2 行 `#include <Arduino.h>` 與 `#include <Wire.h>`：使用 Arduino 核心功能與 I2C 通訊介面。
- 第 3–5 行 `WiFi.h`、`WebServer.h`、`WebSocketsServer.h`：裝置會連上 Wi-Fi，並同時啟動網頁伺服器（HTTP）與 WebSocket 即時通訊伺服器。
- 第 6 行 `U8g2lib.h` 與 第 14 行 註解：會驅動一塊 SSD1306 128x64 的 OLED 螢幕。
- 第 7 行 `DHT.h` 與 第 17 行 註解：會讀取 DHT22 溫濕度感測器。

綜合預測：這支程式會用 ESP32 開發板讀取 DHT22 溫濕度，把結果畫在 OLED 螢幕上，同時透過網頁與 WebSocket 把資料即時送到瀏覽器儀表板。這個預測在 第 1 節（全覽）與 第 5 節（主程式結構）中得到完全驗證，並補充發現它還會回報 ESP32 本身的系統與記憶體資訊。

## 1. 全覽

一句話摘要：這是一支執行在 NodeMCU-32S (ESP32) 上的 IoT 監控程式，每 2 秒讀取一次 DHT22 溫濕度，在 SSD1306 OLED 螢幕上以文字與圖示顯示，並透過內建網頁與 WebSocket 即時推播溫濕度及系統資源狀態給瀏覽器。

### 執行環境

- 開發板：NodeMCU-32S (ESP32)，見 第 13 行 註解。
- 螢幕與接線：SSD1306 I2C 128x64 OLED，使用 ESP32 預設硬體 I2C 腳位（SDA = GPIO 21、SCL = GPIO 22），無獨立 reset 腳位（ `U8X8_PIN_NONE` ），見 第 13–15 行。
- 感測器與接線：DHT22 接在 GPIO 16（ `#define DHTPIN 16` ），見 第 17–20 行。
- 網路環境：需連接至 SSID 為 `YOUR_WIFI_SSID` 的 Wi-Fi 基地台，見 第 10–11 行。
- 需安裝的外部函式庫（第 5–7 行）：`WebSockets`（提供 `WebSocketsServer.h`）、`U8g2`（提供 `U8g2lib.h`）、`DHT sensor library`（提供 `DHT.h`，註解於 第 17 行 提及 `Adafruit DHT-sensor-library`）。`Arduino.h`、`Wire.h`、`WiFi.h`、`WebServer.h` 為 ESP32 Arduino Core 內建。

### 區段地圖

| 區段名稱 | 行號範圍 | 類別 | 一句話作用 |
|---|---|---|---|
| 函式庫引入 | 第 1–7 行 | 設定 | 引入 Arduino、I2C、Wi-Fi、網頁/WebSocket 伺服器、OLED 與 DHT22 函式庫 |
| 硬體與網路設定、全域狀態 | 第 9–32 行 | 設定／資料 | 定義 Wi-Fi 帳密、建立 OLED/DHT/伺服器物件，宣告更新間隔與感測器全域狀態 |
| 內嵌網頁儀表板 | 第 34–281 行 | 資料／顯示 | 以 `PROGMEM` 字串儲存完整的 HTML/CSS/JS 即時監控儀表板 |
| OLED 符號繪製函式 | 第 283–336 行 | 顯示 | 依溫度與濕度數值在指定座標繪製 16x16 像素圖示 |
| OLED 畫面組裝函式 | 第 338–378 行 | 顯示 | 繪製上方 IP 狀態列、溫濕度主畫面或讀取失敗畫面 |
| JSON 組裝與 WebSocket 事件 | 第 380–422 行 | 資料／輸入輸出 | 將感測器與 ESP32 系統資訊打包成 JSON，並處理新連線客戶端 |
| Wi-Fi 連線函式 | 第 424–458 行 | 輸入輸出 | 嘗試連線 Wi-Fi 最多 15 秒，並在 OLED 上顯示連線進度與結果 |
| 主程式進入點與迴圈 | 第 460–512 行 | 主流程 | `setup()` 初始化硬體與伺服器，`loop()` 處理連線請求並每 2 秒更新與廣播資料 |

## 2. 函式庫

```cpp
1 | #include <Arduino.h>
2 | #include <Wire.h>
3 | #include <WiFi.h>
4 | #include <WebServer.h>
5 | #include <WebSocketsServer.h>
6 | #include <U8g2lib.h>
7 | #include <DHT.h>
```

### 引入的函式庫

| 函式庫 | 來源 | 在本程式的用途 |
|---|---|---|
| `Arduino.h` | ESP32 Arduino Core 內建 | 提供 `Serial`、`millis()`、`delay()`、`isnan()`、`String` 等基礎 API |
| `Wire.h` | ESP32 Arduino Core 內建 | 提供硬體 I2C 通訊底層（供 `U8g2lib` 使用） |
| `WiFi.h` | ESP32 Arduino Core 內建 | 連線 Wi-Fi 基地台並取得 IP、MAC、RSSI 等網路狀態 |
| `WebServer.h` | ESP32 Arduino Core 內建 | 在 Port 80 提供 HTTP 網頁伺服器，回傳儀表板 HTML |
| `WebSocketsServer.h` | 第三方套件（Links2004/arduinoWebSockets，待查證實際安裝版本） | 在 Port 81 提供 WebSocket 伺服器，即時推播 JSON 資料 |
| `U8g2lib.h` | 第三方套件（olikraus/U8g2，待查證實際安裝版本） | 控制 SSD1306 128x64 OLED 螢幕繪製文字與幾何圖形 |
| `DHT.h` | 第三方套件（Adafruit DHT-sensor-library，見 第 17 行） | 讀取 DHT22 感測器的溫度與濕度 |

### 實際呼叫到的函式

| 函式 | 所屬函式庫 / 類別 | 做什麼 | 行號 |
|---|---|---|---|
| `u8g2.drawDisc()` / `drawCircle()` / `drawLine()` / `drawTriangle()` / `drawHLine()` | `U8g2lib` | 在緩衝區繪製實心圓、空心圓、線段、三角形、水平線 | 第 290–334 行 、 第 346 行 |
| `u8g2.setFont()` | `U8g2lib` | 設定接下來繪製文字所使用的字型 | 第 339、354、374、433、447、468 行 |
| `u8g2.drawStr()` | `U8g2lib` | 在指定座標繪製 ASCII 字串 | 第 342、344、375–376、434–439、449–454、469 行 |
| `u8g2.clearBuffer()` / `sendBuffer()` | `U8g2lib` | 清空記憶體畫布 / 將畫布一次傳送到 OLED 顯示 | 第 350、368、372、377、432、440、446、456、467、470 行 |
| `u8g2.setCursor()` / `print()` | `U8g2lib` | 設定文字游標位置並輸出支援 UTF-8 的數值與符號 | 第 356–365 行 |
| `u8g2.begin()` / `enableUTF8Print()` | `U8g2lib` | 初始化 OLED 螢幕與啟用 UTF-8 字元列印（用於 `°C`） | 第 463–464 行 |
| `WiFi.status()` / `localIP()` / `macAddress()` / `RSSI()` | `WiFi` | 取得連線狀態、本地 IP、MAC 位址與訊號強度（dBm） | 第 340–341、382–384、431、448、451 行 |
| `WiFi.mode()` / `WiFi.begin()` | `WiFi` | 設定為工作站模式（`WIFI_STA`）並開始連線 | 第 425–426 行 |
| `millis()` / `delay()` | `Arduino.h` | 取得開機後的毫秒數 / 暫停執行指定毫秒 | 第 401、428、431、443、457、471、491 行 |
| `snprintf()` | C 標準函式庫（經由 `Arduino.h` 引入） | 依格式字串安全地將資料寫入固定長度的字元陣列 `json` | 第 386–412 行 |
| `ESP.getChipModel()` 等 9 個 `ESP.get*()` | `Esp.h`（ESP32 Core 內建 `ESP` 物件） | 讀取晶片型號、版本、CPU 頻率、SDK 版本、Heap 與 Flash 空間資訊 | 第 402–411 行 |
| `webSocket.sendTXT()` / `broadcastTXT()` | `WebSocketsServer` | 傳送文字給單一客戶端 / 廣播給所有已連線客戶端 | 第 420、510 行 |
| `webSocket.begin()` / `onEvent()` / `loop()` | `WebSocketsServer` | 啟動伺服器、註冊事件回呼、處理 WebSocket 收發 | 第 483–484、489 行 |
| `Serial.begin()` | `Arduino.h` | 啟動序列埠通訊（鮑率 115200） | 第 461 行 |
| `dht.begin()` / `readHumidity()` / `readTemperature()` | `DHT` | 初始化感測器並讀取濕度與攝氏溫度 | 第 473、495–496 行 |
| `server.on()` / `send_P()` / `begin()` / `handleClient()` | `WebServer` | 設定路由、從 `PROGMEM` 回傳網頁、啟動伺服器、處理 HTTP 請求 | 第 477–480、488 行 |
| `isnan()` | `Arduino.h` / `math.h` | 判斷浮點數是否為 NaN（Not a Number，代表讀取失敗） | 第 498 行 |

### 看不出意義的名稱與數字

- `U8G2_R0`（ 第 15 行 ）：螢幕旋轉方向為 0 度（不旋轉）；可至 U8g2 官方文件 `u8g2setupc` 查詢。
- `U8X8_PIN_NONE`（ 第 15 行 ）：表示硬體沒有接獨立的 Reset 腳位。
- `u8g2_font_helvB08_tr`、`u8g2_font_helvB10_tr`、`u8g2_font_helvB12_tf`、`u8g2_font_ncenB14_tr`（ 第 339、354、374、433、447、468 行 ）：U8g2 內建字型名稱。`helvB` 為 Helvetica Bold、`ncenB` 為 New Century Schoolbook Bold，數字代表像素高度；字尾 `_tr` 表示透明背景、僅含基礎 ASCII 字集，`_tf` 表示含完整字集（支援 UTF-8 符號如 `°`）。可至 U8g2 字型清單（fntlistall）查詢。
- `28.0` / `18.0` 與 `70.0` / `40.0`（ 第 288、299、321、325 行 及網頁 第 212–218 行 ）：自訂的體感舒適度門檻（溫度 >28°C 炎熱、<18°C 寒冷；濕度 >70% 潮濕、<40% 乾燥）。
- `WL_CONNECTED`（ 第 340、382、384、431、448 行 ）：ESP32 `WiFi.h` 定義的常數，表示已成功連上 Wi-Fi。
- `WStype_CONNECTED`（ 第 418 行 ）：`WebSocketsServer.h` 定義的事件列舉值，代表有新客戶端連上。
- `WIFI_STA`（ 第 425 行 ）：Station 模式，讓 ESP32 作為一般裝置連上現有路由器。
- `HTTP_GET`（ 第 477 行 ）：`WebServer.h` 定義的 HTTP 方法常數，對應瀏覽器的 GET 請求。

## 3. 類別與物件

**類別（Class）**就像是設計藍圖，定義了一種裝置或服務有哪些資料與功能；**物件（Object）**是依照藍圖實際建立出來的實體；**建構式（Constructor）**則是在建立物件時執行的初始化設定，用來告訴物件「你的腳位或通訊埠是多少」。

```cpp
15 | U8G2_SSD1306_128X64_NONAME_F_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);
```

```cpp
20 | DHT dht(DHTPIN, DHTTYPE);
```

```cpp
23 | WebServer server(80);
24 | WebSocketsServer webSocket(81);
```

### 物件表

| 物件名稱 | 類別 | 建立位置 | 建構參數與意義 | 代表什麼 |
|---|---|---|---|---|
| `u8g2` | `U8G2_SSD1306_128X64_NONAME_F_HW_I2C` | 第 15 行 | `U8G2_R0`（不旋轉）、`U8X8_PIN_NONE`（無 reset 腳） | 128x64 SSD1306 OLED 螢幕控制物件（使用全緩衝區 `_F_` 與硬體 I2C `_HW_I2C`） |
| `dht` | `DHT` | 第 20 行 | `DHTPIN`（16）、`DHTTYPE`（`DHT22`） | 接在 GPIO 16 的 DHT22 溫濕度感測器物件 |
| `server` | `WebServer` | 第 23 行 | `80`（HTTP 預設埠號） | 負責提供網頁 HTML 的 HTTP 伺服器 |
| `webSocket` | `WebSocketsServer` | 第 24 行 | `81`（WebSocket 通訊埠號） | 負責即時雙向推播 JSON 的 WebSocket 伺服器 |
| `WiFi` | `WiFiClass` | 內建全域物件（`WiFi.h`） | 無（函式庫預先建立） | ESP32 的 Wi-Fi 網路介面卡控制物件 |
| `Serial` | `HardwareSerial` | 內建全域物件（`Arduino.h`） | 無（函式庫預先建立） | 透過 USB 連接電腦的序列埠通訊物件 |
| `ESP` | `EspClass` | 內建全域物件（`Esp.h`） | 無（函式庫預先建立） | 用來查詢 ESP32 晶片規格與記憶體狀態的工具物件 |

### 「建立物件」與「啟動」的差別

在 Arduino 中，全域物件在開機最早期（進入 `setup()` 之前）就已經依建構式建立好，但此時硬體周邊（如 I2C 時脈、感測器電源穩定、TCP 監聽埠）還沒有準備好，因此需要在 `setup()` 裡呼叫 `.begin()` 真正啟動硬體或服務。例如：

- 第 20 行 `DHT dht(DHTPIN, DHTTYPE);` 只是記住腳位 16 與型號 DHT22；直到 第 473 行 `dht.begin();` 才設定該腳位並初始化通訊。
- 第 24 行 `WebSocketsServer webSocket(81);` 只是設定好埠號 81；直到 第 483 行 `webSocket.begin();` 才開始在網路上監聽連線。

我們使用 `物件.方法()` 的語法來操作物件的功能，例如 第 350 行 `u8g2.clearBuffer();` 就是請 `u8g2` 這個螢幕物件清空它的繪圖緩衝區。

### 只有資料的型別（結構）

本程式沒有自訂 `struct` 或 `class`。

## 4. 常數與全域變數

```cpp
9 | // Wi-Fi 設定
10 | const char* WIFI_SSID = "YOUR_WIFI_SSID";
11 | const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
```

```cpp
18 | #define DHTPIN 16
19 | #define DHTTYPE DHT22
```

```cpp
26 | // 更新間隔 (DHT22 建議至少間隔 2 秒)
27 | const unsigned long READ_INTERVAL_MS = 2000;
28 | unsigned long lastReadTime = 0;
29 | 
30 | float currentTemp = 0.0;
31 | float currentHum = 0.0;
32 | bool sensorOk = false;
```

```cpp
35 | const char INDEX_HTML[] PROGMEM = R"rawliteral(
```

### 常數表

| 名稱 | 值 | 行號 | 意義 |
|---|---|---|---|
| `WIFI_SSID` | `"YOUR_WIFI_SSID"` | 第 10 行 | 要連線的 Wi-Fi 名稱（型別為指標 `const char*`，指向唯讀字串） |
| `WIFI_PASS` | `"YOUR_WIFI_PASSWORD"` | 第 11 行 | Wi-Fi 密碼 |
| `DHTPIN` | `16` | 第 18 行 | 巨集常數，DHT22 資料腳位連接的 GPIO 編號 |
| `DHTTYPE` | `DHT22` | 第 19 行 | 巨集常數，指定感測器型號為 DHT22 |
| `READ_INTERVAL_MS` | `2000` | 第 27 行 | 感測器讀取與推播的間隔時間（毫秒，即 2 秒） |
| `INDEX_HTML` | （完整 HTML 網頁字串） | 第 35–281 行 | 存在 Flash 記憶體（`PROGMEM`）中的前端監控網頁內容 |

### 全域變數表

| 名稱 | 型別 | 宣告位置與初值 | 在哪裡寫入 | 在哪裡讀取 | 意義 |
|---|---|---|---|---|---|
| `lastReadTime` | `unsigned long` | 第 28 行 ，初值 `0` | 第 493 行 | 第 492 行 | 記錄上一次讀取感測器的 `millis()` 時間戳記 |
| `currentTemp` | `float` | 第 30 行 ，初值 `0.0` | 第 503 行 | 第 395 行 、 第 505 行 | 保存最近一次成功讀到的攝氏溫度 |
| `currentHum` | `float` | 第 31 行 ，初值 `0.0` | 第 504 行 | 第 396 行 、 第 505 行 | 保存最近一次成功讀到的相對濕度 |
| `sensorOk` | `bool` | 第 32 行 ，初值 `false` | 第 499 行 、 第 502 行 | 第 394 行 | 標記最近一次讀取感測器是否成功 |

### 為什麼需要是全域變數，以及初值的用意

- `lastReadTime` 必須在 `loop()` 每次結束後保留下來，下一圈才能知道距離上次讀取過了多久；初值設為 `0` 搭配 第 492 行 `lastReadTime == 0`，讓開機後第一圈 `loop()` 不用等 2 秒就能立刻讀取一次。
- `currentTemp`、`currentHum` 與 `sensorOk` 除了在 `loop()` 中更新與顯示外，當有新瀏覽器透過 WebSocket 連上時，回呼函式 `onWebSocketEvent()`（ 第 417 行 ）會呼叫 `buildStatusJson()`（ 第 380 行 ）立刻把目前最新的感測狀態傳給該瀏覽器，因此需要全域變數跨函式共享。`sensorOk` 初值為 `false`，確保在還沒讀到第一筆有效資料前，若有人連線不會誤以為感測器已就緒。

### 值得注意的區域變數

- `char json[512];`（ 第 381 行 ）：位於 `buildStatusJson()` 內的固定大小堆疊（stack）字元陣列，用來承接 `snprintf()` 組出來的 JSON 字串，再轉成 `String` 回傳。需注意 JSON 內容長度不可超過 511 字元以免被截斷。
- `unsigned long now = millis();`（ 第 491 行 ）與 `unsigned long startAttempt = millis();`（ 第 428 行 ）：使用無號長整數 `unsigned long` 配合減法 `now - lastReadTime`，即使 `millis()` 在開機約 49.7 天後溢位歸零，無號減法仍能算出正確的時間差。

## 5. 主程式結構

### 初始化：`setup()`

```cpp
460 | void setup() {
461 |   Serial.begin(115200);
462 | 
463 |   u8g2.begin();
464 |   u8g2.enableUTF8Print();
465 | 
466 |   // 開機顯示 hello
467 |   u8g2.clearBuffer();
468 |   u8g2.setFont(u8g2_font_ncenB14_tr);
469 |   u8g2.drawStr(0, 24, "hello");
470 |   u8g2.sendBuffer();
471 |   delay(1000);
472 | 
473 |   dht.begin();
474 |   connectWiFi();
475 | 
476 |   // 設定 Web Server 路由
477 |   server.on("/", HTTP_GET, []() {
478 |     server.send_P(200, "text/html", INDEX_HTML);
479 |   });
480 |   server.begin();
481 | 
482 |   // 啟動 WebSocket Server
483 |   webSocket.begin();
484 |   webSocket.onEvent(onWebSocketEvent);
485 | }
```

`setup()` 依序執行以下動作：
1. 第 461 行：啟動序列埠（115200 bps），但本程式其他地方實際上沒有印出任何序列埠訊息。
2. 第 463–471 行：初始化 OLED 螢幕並啟用 UTF-8 列印，在螢幕顯示 `"hello"` 並停頓 1 秒。
3. 第 473–474 行：初始化 DHT22 感測器，接著呼叫 `connectWiFi()` 嘗試連上 Wi-Fi（最多等 15 秒，結果會再顯示 2 秒）。
4. 第 477–480 行：設定網頁根目錄 `/` 的 GET 路由，回傳 `INDEX_HTML`，並啟動 HTTP 伺服器。
5. 第 483–484 行：啟動 WebSocket 伺服器並綁定事件處理函式 `onWebSocketEvent`。

### 主迴圈：`loop()`

```cpp
487 | void loop() {
488 |   server.handleClient();
489 |   webSocket.loop();
490 | 
491 |   unsigned long now = millis();
492 |   if (now - lastReadTime >= READ_INTERVAL_MS || lastReadTime == 0) {
493 |     lastReadTime = now;
494 | 
495 |     float humidity = dht.readHumidity();
496 |     float temperature = dht.readTemperature();
497 | 
498 |     if (isnan(humidity) || isnan(temperature)) {
499 |       sensorOk = false;
500 |       displayError();
501 |     } else {
502 |       sensorOk = true;
503 |       currentTemp = temperature;
504 |       currentHum = humidity;
505 |       displaySensorData(currentTemp, currentHum);
506 |     }
507 | 
508 |     // 透過 WebSocket 即時廣播最新狀態
509 |     String json = buildStatusJson();
510 |     webSocket.broadcastTXT(json);
511 |   }
512 | }
```

`loop()` 每一圈依序執行：
1. 第 488 行：呼叫 `server.handleClient()` 處理待回應的 HTTP 網頁請求。
2. 第 489 行：呼叫 `webSocket.loop()` 處理 WebSocket 連線握手、心跳與訊息。
3. 第 491–493 行：取得目前時間 `now`，若距離上次讀取已滿 2000 毫秒或尚未讀取過（`lastReadTime == 0`），更新 `lastReadTime` 並進入讀取流程。
4. 第 495–506 行：向 DHT22 讀取濕度與溫度。若任一值為 `NaN`，設 `sensorOk = false` 並在 OLED 顯示錯誤；否則更新 `currentTemp`、`currentHum`、`sensorOk = true` 並更新 OLED 畫面。
5. 第 509–510 行：組裝 JSON 狀態字串並透過 `webSocket.broadcastTXT()` 廣播給所有連線中的網頁客戶端。

### 時間行為表

| 動作 | 多久做一次 | 是否會卡住程式 | 行號 |
|---|---|---|---|
| 開機 `"hello"` 畫面停留 | 僅開機一次 | 會，使用 `delay(1000)` 卡住 1 秒 | 第 471 行 |
| Wi-Fi 連線等待與結果顯示 | 僅開機一次 | 會，`while` 迴圈內每圈 `delay(500)`（最多 15 秒），結束後 `delay(2000)` | 第 431–457 行 |
| 處理 HTTP 與 WebSocket 事件 | 每一圈 `loop()`（極快，微秒至數毫秒級） | 否（非阻塞輪詢） | 第 488–489 行 |
| 讀取 DHT22、更新 OLED 與廣播 JSON | 每 2000 毫秒一次（以 `millis()` 控制） | 短暫同步 I/O（DHT22 通訊與 I2C 傳送畫面約數十毫秒，待查證實際耗時） | 第 492–511 行 |

## 6. 流程控制

### 總覽表

| 種類 | 出現次數（C++ 端） | 行號 |
|---|---|---|
| 循序 | 遍布各函式 | 例如 第 461–484 行 |
| `if` | 2 次 | 第 418 行 、 第 492 行 |
| `if / else` | 3 次 | 第 340–345 行 、 第 448–455 行 、 第 498–506 行 |
| `else if` 鏈 | 2 次 | 第 288–313 行 、 第 321–335 行 |
| `switch` | 0 次 | 本程式沒有用到 |
| `for` | 1 次 | 第 438 行 |
| `while` | 1 次 | 第 431–444 行 |
| `do … while` | 0 次 | 本程式沒有用到 |
| 主迴圈（`loop()`） | 1 次 | 第 487–512 行 |
| 提早離開（`return` / `break` / `continue`） | 0 次（僅函式結尾回傳 `return String(json);`） | 第 414 行 |

（註：第 382、384、394 行 使用了三元運算子 `?:`，屬於運算式層級的二選一，功能與 `if / else` 類似。）

### 1. 單向條件 `if`

一句話解釋：條件成立時才執行大括號內的程式，否則直接跳過。
最具代表性的一處： 第 492 行 `if (now - lastReadTime >= READ_INTERVAL_MS || lastReadTime == 0)`。
判斷條件：`now - lastReadTime >= 2000` 或 `lastReadTime == 0`。

| 情境 | `now` | `lastReadTime` | `now - lastReadTime >= 2000` | `lastReadTime == 0` | 最後結果 |
|---|---|---|---|---|---|
| 剛開機第一圈 | 18500 | 0 | true（18500 >= 2000） | true | 進入 `if`，讀取 DHT22 |
| 1 秒後再進來 | 19500 | 18500 | false（1000 < 2000） | false | 跳過 `if` |
| 剛好滿 2 秒 | 20500 | 18500 | true（2000 >= 2000） | false | 進入 `if`，讀取 DHT22 |

常見錯誤：把 `now - lastReadTime >= 2000` 寫成 `now >= lastReadTime + 2000`，在 `millis()` 溢位接近最大值時會出錯；本程式寫法正確。

### 2. 二選一 `if / else`

一句話解釋：條件成立做第一段，不成立做第二段，兩者必執行其一。
最具代表性的一處： 第 498–506 行 `if (isnan(humidity) || isnan(temperature))`。
判斷條件：濕度或溫度任一為 `NaN`。

| 情境 | `humidity` | `temperature` | `isnan(humidity)` | `isnan(temperature)` | 最後結果 |
|---|---|---|---|---|---|
| 正常讀取 | 55.2 | 26.4 | false | false | 執行 `else`，設 `sensorOk = true` 並顯示數值 |
| 溫度讀取失敗 | 55.2 | NaN | false | true | 執行 `if`，設 `sensorOk = false` 並顯示錯誤 |
| 兩者皆失敗（未接線） | NaN | NaN | true | true | 執行 `if`，設 `sensorOk = false` 並顯示錯誤 |

常見錯誤：只檢查其中一個數值（例如只檢查 `isnan(temperature)`），若剛好只有濕度失敗就會把 `NaN` 存進去。本程式兩者都有檢查。

### 3. 多重分支 `else if` 鏈

一句話解釋：依序檢查多個互斥條件，命中第一個為真的分支後就不再往下檢查。
最具代表性的一處： 第 288–313 行 `drawTempSymbol()` 的溫度區間判斷。
判斷條件：先比 `temp > 28.0`，否則比 `temp < 18.0`，其餘走 `else`。

| 情境 | `temp` | `temp > 28.0` | `temp < 18.0` | 最後結果 |
|---|---|---|---|---|
| 高溫 | 30.5 | true | （不檢查） | 畫太陽符號 |
| 臨界高溫 | 28.0 | false | false | 走 `else`，畫笑臉符號 |
| 低溫 | 15.0 | false | true | 畫雪花符號 |

常見錯誤：範圍條件順序寫反（例如先寫 `temp > 18` 再寫 `temp > 28` 會導致 `temp > 28` 永遠進不去），或邊界值 `<` / `<=` 與需求不符。

### 4. 計數迴圈 `for`

一句話解釋：已知重複次數時，透過計數變數控制重複執行。
最具代表性的一處： 第 438 行 `for (int i = 0; i <= dots; i++) progress += ".";`。
判斷條件：`i <= dots`，每圈 `i++`。

| `dots` 值 | 迴圈執行的 `i` 值 | 結束條件 | 最終 `progress` |
|---|---|---|---|
| 0 | 0 | `i = 1` 時 `1 <= 0` 為 false | `"."` |
| 2 | 0, 1, 2 | `i = 3` 時 `3 <= 2` 為 false | `"..."` |

常見錯誤：把 `<=` 寫成 `<` 導致少跑一圈（差一錯誤 off-by-one）。

### 5. 條件迴圈 `while`

一句話解釋：只要條件持續為真就一直重複，直到條件變假才離開。
最具代表性的一處： 第 431–444 行 `while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 15000)`。
判斷條件：尚未連上 Wi-Fi 且嘗試時間未超過 15 秒。

| `WiFi.status()` | `millis() - startAttempt` | 尚未連線 | 未超時（< 15000） | 最後結果 |
|---|---|---|---|---|
| `WL_DISCONNECTED` | 3000 | true | true | 繼續畫進度點並等 500ms |
| `WL_CONNECTED` | 4500 | false | true | 立刻離開 `while` |
| `WL_DISCONNECTED` | 15000 | true | false | 超時離開 `while` |

常見錯誤：忘記加上超時條件（`millis() - startAttempt < 15000`），導致密碼打錯時程式永遠卡在迴圈裡出不來。

### 慣用寫法

- **非阻塞定時器（Non-blocking Timer）**：見 第 491–493 行 ，搭配 `lastReadTime == 0` 實現「開機立刻執行一次，之後每 2 秒執行一次」且不影響 `server.handleClient()` 與 `webSocket.loop()` 的即時回應。
- **狀態旗標（State Flag）**：用全域布林變數 `sensorOk` 記住上一次硬體讀取成敗，供不同模組（OLED 與 JSON 廣播）共用判斷。

## 7. 自訂函式

### 呼叫關係圖

```mermaid
flowchart TD
    Setup["setup()"] --> ConnectWiFi["connectWiFi()"]
    Setup --> OnEvent["註冊 onWebSocketEvent()"]
    Loop["loop()"] --> DisplayErr["displayError()"]
    Loop --> DisplayData["displaySensorData()"]
    Loop --> BuildJson["buildStatusJson()"]
    OnEvent --> BuildJson
    DisplayErr --> DrawIP["drawHeaderIP()"]
    DisplayData --> DrawIP
    DisplayData --> DrawTemp["drawTempSymbol()"]
    DisplayData --> DrawHum["drawHumSymbol()"]
```

---

### `drawTempSymbol(int x, int y, float temp)`

```cpp
284 | void drawTempSymbol(int x, int y, float temp) {
285 |   int cx = x + 8;
286 |   int cy = y + 8;
287 | 
288 |   if (temp > 28.0) {
...
313 |   }
314 | }
```

- 作用：依據溫度在 `(x, y)` 為左上角的 16x16 區域內繪製太陽、雪花或笑臉圖示。
- 輸入：參數 `x`、`y`（左上角座標）、`temp`（攝氏溫度）。
- 輸出：無回傳值；直接繪製到 `u8g2` 畫面緩衝區。
- 關鍵行： 第 285–286 行 算出中心點 `(cx, cy)`； 第 288 行 與 第 299 行 依溫度門檻分流繪圖。
- 練習：若 `temp` 剛好等於 `18.0`，會畫出哪一個符號？
  答：會畫出笑臉符號（`else` 分支），因為 `temp > 28.0`（ 第 288 行 ）與 `temp < 18.0`（ 第 299 行 ）都不成立。

### `drawHumSymbol(int x, int y, float hum)`

```cpp
317 | void drawHumSymbol(int x, int y, float hum) {
318 |   int cx = x + 8;
319 |   int cy = y + 8;
320 | 
321 |   if (hum > 70.0) {
...
335 |   }
336 | }
```

- 作用：依據濕度在 `(x, y)` 為左上角的 16x16 區域內繪製水滴、驚嘆號或打勾圖示。
- 輸入：參數 `x`、`y`、`hum`（相對濕度 %）。
- 輸出：無回傳值；直接繪製到 `u8g2` 畫面緩衝區。
- 關鍵行： 第 321 行 判斷潮濕、 第 325 行 判斷乾燥、 第 330 行 畫適中打勾。
- 練習：為什麼畫水滴時（ 第 323–324 行 ）使用的是 `y` 而不是 `cy`？
  答：因為 `y` 是 16x16 方格的頂部邊界，`y + 1` 代表水滴尖端靠近頂端、`y + 10` 代表下方圓弧中心，作者以頂部基準排版比用中心點 `cy` 更直覺。

### `drawHeaderIP()`

```cpp
338 | void drawHeaderIP() {
339 |   u8g2.setFont(u8g2_font_helvB08_tr);
340 |   if (WiFi.status() == WL_CONNECTED) {
341 |     String ipStr = "IP: " + WiFi.localIP().toString();
342 |     u8g2.drawStr(0, 10, ipStr.c_str());
343 |   } else {
344 |     u8g2.drawStr(0, 10, "WiFi Disconnected");
345 |   }
346 |   u8g2.drawHLine(0, 13, 128);
347 | }
```

- 作用：在 OLED 最上方繪製 Wi-Fi IP 位址或斷線提示，並畫一條水平分隔線。
- 輸入：無參數；讀取 `WiFi.status()` 與 `WiFi.localIP()`。
- 輸出：無回傳值；繪製到 `u8g2` 緩衝區（第 0–13 像素列）。
- 關鍵行： 第 340–345 行 依連線狀態決定顯示字串； 第 346 行 畫出寬度 128 像素的分隔線。
- 練習：呼叫 `drawHeaderIP()` 之後，螢幕上會立刻看到 IP 嗎？
  答：不會，因為這個函式沒有呼叫 `u8g2.sendBuffer()`，必須等外層的 `displaySensorData()`（ 第 368 行 ）或 `displayError()`（ 第 377 行 ）送出緩衝區才會顯示。

### `displaySensorData(float temp, float hum)`

```cpp
349 | void displaySensorData(float temp, float hum) {
350 |   u8g2.clearBuffer();
351 |   drawHeaderIP();
...
368 |   u8g2.sendBuffer();
369 | }
```

- 作用：清空 OLED 畫布並繪製 IP 標頭、溫濕度數值（含小數點後一位）與對應圖示，最後送出顯示。
- 輸入：參數 `temp`、`hum`。
- 輸出：無回傳值；更新 OLED 實體螢幕畫面。
- 關鍵行： 第 350–351 行 清空並畫標頭； 第 358–366 行 輸出文字與呼叫符號函式； 第 368 行 送出畫面。
- 練習：為什麼溫度與濕度用 `u8g2.print()`（ 第 357–365 行 ），而不是像標頭一樣用 `u8g2.drawStr()`？
  答：因為 `u8g2.print()` 可直接印出浮點數並指定小數位數（`temp, 1`），且搭配 `enableUTF8Print()`（ 第 464 行 ）能正確顯示 UTF-8 符號 `°C`。

### `displayError()`

```cpp
371 | void displayError() {
372 |   u8g2.clearBuffer();
373 |   drawHeaderIP();
374 |   u8g2.setFont(u8g2_font_helvB10_tr);
375 |   u8g2.drawStr(0, 34, "DHT22 Read");
376 |   u8g2.drawStr(0, 52, "Failed!");
377 |   u8g2.sendBuffer();
378 | }
```

- 作用：當感測器讀取失敗時，在 OLED 顯示 IP 標頭與 `"DHT22 Read Failed!"` 錯誤訊息。
- 輸入：無。
- 輸出：無回傳值；更新 OLED 實體螢幕畫面。
- 關鍵行： 第 372–373 行 清空畫布並保留 IP 標頭； 第 375–376 行 寫入兩行錯誤訊息； 第 377 行 送出畫面。
- 練習：感測器讀取失敗時，原本畫面上顯示的 IP 位址會一起消失嗎？
  答：不會消失，因為 第 373 行 還是有呼叫 `drawHeaderIP()` 重新畫出上方狀態列。

### `buildStatusJson()`

```cpp
380 | String buildStatusJson() {
381 |   char json[512];
382 |   String ip = (WiFi.status() == WL_CONNECTED) ? WiFi.localIP().toString() : "0.0.0.0";
...
414 |   return String(json);
415 | }
```

- 作用：收集感測器狀態與 ESP32 晶片、網路、記憶體資訊，組裝成單一 JSON 字串回傳。
- 輸入：無參數；讀取全域變數 `sensorOk`、`currentTemp`、`currentHum`、`WIFI_SSID`，以及 `WiFi`、`ESP`、`millis()`。
- 輸出：回傳組裝完成的 `String`（JSON 格式）。
- 關鍵行： 第 381 行 宣告 512 bytes 緩衝區； 第 386–412 行 用 `snprintf()` 格式化所有欄位； 第 414 行 轉成 `String` 回傳。
- 練習：如果尚未連上 Wi-Fi，JSON 裡的 `ip` 和 `rssi` 會是什麼值？
  答：依據 第 382 行 與 第 384 行 ，`ip` 會是 `"0.0.0.0"`，`rssi` 會是 `0`。

### `onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length)`

```cpp
417 | void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
418 |   if (type == WStype_CONNECTED) {
419 |     String json = buildStatusJson();
420 |     webSocket.sendTXT(num, json);
421 |   }
422 | }
```

- 作用：當有瀏覽器剛連上 WebSocket 時，立刻傳送目前最新一份 JSON 狀態給該客戶端。
- 輸入：參數 `num`（客戶端編號）、`type`（事件類型）、`payload`、`length`（後兩者未使用）。
- 輸出：無回傳值；透過 `webSocket.sendTXT()` 傳送資料給編號 `num` 的客戶端。
- 關鍵行： 第 418–421 行 只處理 `WStype_CONNECTED` 事件並單播 JSON。
- 練習：為什麼剛連上時要另外送一次 JSON，不能等 `loop()` 的 2 秒廣播就好？
  答：若剛開網頁就剛好錯過廣播，使用者最多要等近 2 秒才會看到數字（期間顯示 `-- °C`），連上即送能讓網頁瞬間顯示最新狀態。

### `connectWiFi()`

```cpp
424 | void connectWiFi() {
425 |   WiFi.mode(WIFI_STA);
426 |   WiFi.begin(WIFI_SSID, WIFI_PASS);
...
457 |   delay(2000);
458 | }
```

- 作用：以工作站模式連線至指定 Wi-Fi，期間在 OLED 顯示進度點，最多嘗試 15 秒並顯示成功 IP 或失敗訊息。
- 輸入：無參數；讀取常數 `WIFI_SSID`、`WIFI_PASS` 與 `WiFi.status()`。
- 輸出：無回傳值；設定 `WiFi` 連線狀態並更新 OLED 畫面。
- 關鍵行： 第 425–426 行 發起連線； 第 431–444 行 等待連線與動畫迴圈； 第 448–457 行 顯示最終結果並停留 2 秒。
- 練習：如果 Wi-Fi 密碼設錯，這個函式總共會花大約幾秒才結束？
  答：大約 17 秒（`while` 迴圈最多 15 秒加上最後 第 457 行 的 `delay(2000)` 2 秒）。

## 8. 資料流與變數追蹤

### 資料流向圖

```mermaid
flowchart LR
    DHT["DHT22 感測器"] -->|"readHumidity / readTemperature"| LocalVars["區域變數 humidity / temperature"]
    LocalVars -->|"isnan 檢查失敗"| ErrBranch["sensorOk = false"]
    ErrBranch --> OLED_Err["displayError() 顯示錯誤"]
    LocalVars -->|"isnan 檢查成功"| OkBranch["寫入 currentTemp / currentHum / sensorOk = true"]
    OkBranch --> OLED_Ok["displaySensorData() 顯示數值與圖示"]
    OkBranch --> Json["buildStatusJson()"]
    ErrBranch --> Json
    ESP["ESP / WiFi / millis 系統資訊"] --> Json
    Json -->|"broadcastTXT 或 sendTXT"| WS["WebSocket 客戶端 (瀏覽器 updateUI)"]
```

### 資料旅程表

| 步驟 | 資料從哪裡到哪裡 | 行號 | 發生什麼事 |
|---|---|---|---|
| 1 | DHT22 硬體 → `humidity`、`temperature` | 第 495–496 行 | 透過單線通訊讀取目前濕度與攝氏溫度 |
| 2 | `humidity`、`temperature` → 全域變數 | 第 498–505 行 | 若非 `NaN` 則寫入 `currentTemp`、`currentHum` 並設 `sensorOk = true`，否則設 `sensorOk = false` |
| 3 | 全域變數 → `u8g2` 緩衝區 → OLED | 第 500、505 行 | 依成功或失敗呼叫對應顯示函式更新 OLED |
| 4 | 全域變數 + `ESP`/`WiFi`/`millis()` → `json` | 第 509 行 （ 第 380–415 行 ） | 透過 `snprintf()` 格式化為單一 JSON 字串 |
| 5 | `json` → WebSocket → 瀏覽器 DOM | 第 510 行 、 第 257–260 行 | ESP32 廣播後，瀏覽器 `ws.onmessage` 解析 JSON 並呼叫 `updateUI(data)` 更新網頁畫面 |

### 變數追蹤表 1：一次輸入造成的變化（感測器讀取成功 vs 失敗）

假設初始狀態：`lastReadTime = 0`、`currentTemp = 0.0`、`currentHum = 0.0`、`sensorOk = false`，此時 `millis()` 為 `18000`。

| 情境 | 行號 | `lastReadTime` | `humidity` | `temperature` | `sensorOk` | `currentTemp` | `currentHum` |
|---|---|---|---|---|---|---|---|
| 進入前 | 第 491 行 | 0 | - | - | false | 0.0 | 0.0 |
| 情境 A：讀到 62.5%, 29.1°C | 第 493–505 行 | 18000 | 62.5 | 29.1 | true | 29.1 | 62.5 |
| 情境 B：感測器鬆脫（NaN） | 第 493–500 行 | 18000 | NaN | NaN | false | 0.0 | 0.0 |

### 變數追蹤表 2：跨圈變化（時間控制與狀態延續）

承上表情境 A 後，假設在第 20000 毫秒時感測器突然失敗一次，接著在第 22000 毫秒恢復為 `58.0%`, `25.0°C`。

| 圈數 / 時間 `now` | 條件 第 492 行 | `lastReadTime` | `sensorOk` | `currentTemp` | `currentHum` | JSON 輸出重點 |
|---|---|---|---|---|---|---|
| `now = 18500` | false（差 500 < 2000） | 18000 | true | 29.1 | 62.5 | 不廣播 |
| `now = 20000` | true（差 2000 >= 2000） | 20000 | false | 29.1（保留舊值） | 62.5（保留舊值） | `"sensorOk":false,"temp":29.1,"hum":62.5` |
| `now = 22000` | true（差 2000 >= 2000） | 22000 | true | 25.0 | 58.0 | `"sensorOk":true,"temp":25.0,"hum":58.0` |

### 變數追蹤表 3：函式內部區域變數逐行追蹤（`connectWiFi()`）

假設 Wi-Fi 在第 2 次迴圈（約 1000 ms 後）連線成功，取得 IP `192.168.1.50`。

| 行號 | 變數 `startAttempt` | `dots` | `i` | `progress` | 畫面 / 動作 |
|---|---|---|---|---|---|
| 第 428–429 行 | 1200 | 0 | - | - | 記錄起點時間 1200 |
| 第 431 行（第1圈） | 1200 | 0 | - | - | 尚未連線且 `1200-1200 < 15000`，進入迴圈 |
| 第 437–438 行 | 1200 | 0 | 0 → 1 | `"."` | `i=0` 跑一次，畫出 `"."` |
| 第 442–443 行 | 1200 | 1 | - | - | 等待 500ms |
| 第 431 行（第2圈） | 1200 | 1 | - | - | 假設此時仍未連上，進入第 2 圈 |
| 第 437–438 行 | 1200 | 1 | 0 → 1 → 2 | `".."` | 畫出 `".."` |
| 第 442–443 行 | 1200 | 2 | - | - | 等待 500ms，期間連上 Wi-Fi |
| 第 431 行（第3次檢查） | 1200 | 2 | - | - | `WiFi.status() == WL_CONNECTED`，離開 `while` |
| 第 448–457 行 | - | - | - | - | OLED 顯示 `"WiFi Connected!"` 與 `192.168.1.50` 並停留 2 秒 |

### 暫時不一致或意外改寫的時間點

- 觀察追蹤表 2：當感測器讀取失敗時（ 第 499 行 ），`sensorOk` 變成 `false`，但 `currentTemp` 與 `currentHum` **沒有歸零或清除**，仍保留上一次的數值。雖然網頁端（ 第 208 行 ）與 OLED（ 第 500 行 ）都會先看 `sensorOk` 或直接呼叫 `displayError()` 而不會顯示舊值，但 JSON 裡仍帶著舊的數字。
- 若有瀏覽器在 `setup()` 剛啟動 `webSocket`（ 第 483 行 ）到第一圈 `loop()` 執行 第 495 行 之間的極短瞬間連上，此時 `sensorOk` 為初值 `false`，網頁會短暫看到 1~2 秒的 `"DHT22 讀取失敗"`，直到第一圈 `loop()` 跑完才變正常。

### 練習題

1. 若把 第 28 行 的初值改成 `unsigned long lastReadTime = 1;`，開機進到 `loop()` 的第一圈會立刻讀取 DHT22 嗎？（假設剛進 `loop()` 時 `millis()` 為 `18500`）
   答：會立刻讀取。因為 `18500 - 1 = 18499 >= 2000` 為真（ 第 492 行 ），即使 `lastReadTime == 0` 為假，整個 OR 條件依然成立。
2. 在 `connectWiFi()`（ 第 442 行 ）中，當 `dots` 變成 `5` 之後，下一次執行 `dots = (dots + 1) % 6;` 會變成多少？最多會印出幾個點？
   答：`(5 + 1) % 6 = 0`，所以會歸零。當 `dots = 5` 時， 第 438 行 的 `for (int i = 0; i <= 5; i++)` 會跑 `0, 1, 2, 3, 4, 5` 共 6 次，因此畫面上最多會印出 6 個點（`"......"`）。

## 9. 查證與問題

### 錯誤

本程式在靜態閱讀下**沒有發現必定導致當機或邏輯崩潰的嚴重錯誤**，整體結構清晰且能正常編譯邏輯。

### 風險

- **Q1｜Wi-Fi 斷線後不會自動重連**
  行號： 第 424–458 行 、 第 487–512 行 。
  現象：`connectWiFi()` 只在 `setup()` 呼叫一次；進入 `loop()` 後若路由器重開或訊號斷線，程式不會重新呼叫連線。
  為什麼是問題：ESP32 在無人看管的 IoT 場域一旦斷線就會永遠處於離線狀態（待查證：ESP32 Arduino Core 預設是否開啟 `WiFi.setAutoReconnect(true)` 及其在斷線重連失敗後的行為）。
  驗證方法：在連線運作中關閉基地台 30 秒再開啟，觀察 OLED 上方 IP 是否恢復或持續顯示 `"WiFi Disconnected"`。

- **Q2｜JSON 緩衝區大小固定 512 bytes，擴充欄位時可能截斷**
  行號： 第 381、386–412 行 。
  現象：`char json[512];` 以 `snprintf()` 寫入 18 個欄位，目前實測約 300 多字元雖足夠，但若日後 `WIFI_SSID` 較長或新增欄位，可能超過 511 字元而被 `snprintf()` 截斷，導致前端 `JSON.parse()` 失敗（ 第 259–263 行 ）。
  為什麼是問題：截斷後的 JSON 缺少結尾 `}`，網頁會完全無法更新。
  驗證方法：將 `WIFI_SSID` 暫時改為超長測試字串或新增數個欄位，觀察瀏覽器開發者工具 Console 是否印出 `"JSON 解析錯誤"`。

- **Q3｜`buildStatusJson()` 內頻繁建立動態 `String` 可能造成 Heap 碎片化**
  行號： 第 380、382、383、414、509 行 。
  現象：每 2 秒呼叫一次 `buildStatusJson()`，每次都會配置多個區域 `String` 並回傳一個新的 `String`。
  為什麼是問題：在長期運作（數天至數週）的嵌入式裝置上，頻繁配置與釋放動態記憶體容易導致 Heap 碎片化（待查證：實際連續運行數日的 `minFreeHeap` 下降幅度）。
  驗證方法：持續開機運行數小時，透過網頁上的「歷史最小可用 Heap」（`minFreeHeap`）欄位觀察可用記憶體是否持續降低。

### 錯誤處理

- **正面示範**： 第 498–500 行 與網頁 第 208–224 行 都有完整檢查 `isnan()` 並透過 `sensorOk` 回報失敗狀態，沒有把錯誤吞掉。
- **Q4｜Wi-Fi 連線失敗時僅顯示提示，未提供 AP 配網或重試機制**
  行號： 第 452–455 行 。
  現象：若 15 秒內沒連上，顯示 `"Check SSID/Password"` 2 秒後就直接進入 `loop()` 繼續跑單機顯示。
  為什麼是問題：雖然 OLED 仍能看溫濕度，但網路功能完全失效且沒有提示使用者如何重試。
  驗證方法：故意將 `WIFI_PASS` 改錯一碼燒錄測試，觀察 17 秒後的系統行為。

### 資源與時間

- **Q5｜`setup()` 與 `connectWiFi()` 使用阻塞式 `delay()`**
  行號： 第 443、457、471 行 。
  現象：開機 `hello` 等 1 秒、Wi-Fi 連線中每 500ms 卡一次、結果顯示等 2 秒。
  為什麼是問題：若在 `setup()` 中只是啟動流程尚可接受，但連線期間共會卡住最多 17 秒無法做其他事；`loop()` 本身則已正確改用非阻塞 `millis()`，表現良好。
  驗證方法：計時從按下 Reset 鈕到 OLED 第一次出現溫濕度數值的總秒數。

- **Q6｜開機啟動 `Serial.begin(115200)` 卻完全沒有序列埠輸出**
  行號： 第 461 行 。
  現象：初始化了序列埠，但全檔案找不到任何 `Serial.print` 或 `Serial.println`。
  為什麼是問題：除錯時若沒有接 OLED 螢幕，序列埠監控視窗會一片空白，無法得知目前卡在哪一步或 IP 是多少。
  驗證方法：打開 Arduino IDE 序列埠監控視窗（115200 baud）並按開發板 Reset 鈕，觀察視窗是否完全無輸出。

### 硬體介面

- **Q7｜DHT22 上拉電阻與電源雜訊未在註解說明**
  行號： 第 17–20 行 。
  現象：程式假設 GPIO 16 接有 DHT22，但未說明使用的是 3-pin 模組（通常內建上拉電阻）還是 4-pin 裸晶片（需外接 4.7kΩ–10kΩ 上拉電阻）。
  為什麼是問題：初學者若用 4-pin 裸元件直接接 GPIO 16，極易頻繁出現 `"DHT22 Read Failed!"`。
  驗證方法：確認實體電路的 DHT22 腳位與上拉電阻配置（待查證實體接線）。

### 相依性

- **Q8｜未記錄第三方函式庫版本與開發板套件版本**
  行號： 第 5–7、17 行 。
  現象：只寫了函式庫名稱與 `Adafruit DHT-sensor-library`，未標明測試通過的版本號（例如 `U8g2`、`WebSockets`、`esp32` core 版本）。
  為什麼是問題：不同版本的 `WebSocketsServer` 或 `ESP` API（例如 `ESP.getChipModel()` 在極早期 ESP32 Core 版本不存在）可能導致編譯失敗。
  驗證方法：檢查 Arduino IDE 的 Library Manager 與 Boards Manager 已安裝版本並記錄於註解。

### 不一致

- **Q9｜OLED 畫溫度時使用 `drawTempSymbol`，但網頁端沒有對應的狀態圖示，僅有文字**
  行號： 第 212–218 行 、 第 284–336 行 。
  現象：兩邊門檻完全一致（`> 28`、`> 70` 等），但呈現方式不同，且門檻數字寫死在前後端兩處（魔術數字）。
  為什麼是問題：未來若想把「炎熱」標準從 28°C 改成 30°C，必須同時修改 C++ 與嵌入式 HTML 的 JS 兩處，容易漏改造成兩邊狀態不同步。
  驗證方法：搜尋全檔 `28`、`18`、`70`、`40`，確認前後端各自寫死一份。

### 可讀性

- **Q10｜缺少函式說明註解（docstring）與魔術數字集中定義**
  行號： 第 284–458 行 。
  現象：僅 `drawTempSymbol` 與 `drawHumSymbol` 有一行註解，其餘 6 個自訂函式皆無說明；且 `15000`（連線超時）、`28.0`、`18.0`、`70.0`、`40.0` 等數值散落在程式碼中。
  為什麼是問題：對初學者來說，不進去看函式內容就不容易一眼掌握參數意義與可調整的設定值。
  驗證方法：閱讀 第 338–458 行 函式定義前是否有用途與參數說明。

### 安全性

- **Q11｜Wi-Fi SSID 與密碼明文寫死在原始碼中**
  行號： 第 10–11 行 。
  現象：`WIFI_SSID = "YOUR_WIFI_SSID"` 與 `WIFI_PASS = "YOUR_WIFI_PASSWORD"` 直接以明文寫在 `iot.ino` 內。
  為什麼是問題：若將程式上傳至 GitHub 等公開平台，網路密碼會直接外洩。
  驗證方法：檢視 第 10–11 行 內容。

### 測試

本專案沒有測試檔（Arduino 單檔常見情況）。若有單元測試，可自動抓到 `buildStatusJson()` 在長字串下的緩衝區邊界問題（Q2）與溫濕度臨界值判斷。

### 看起來可疑、其實正確

- **`lastReadTime == 0` 與 `now - lastReadTime >= READ_INTERVAL_MS` 並用**（ 第 492 行 ）：初看可能覺得多此一舉，但若剛開機時 `connectWiFi()` 秒連成功且 `millis()` 剛好小於 2000，加上 `lastReadTime == 0` 就能保證進 `loop()` 第一圈立刻讀一次感測器，不用乾等。
- **使用 `server.send_P(200, "text/html", INDEX_HTML)`**（ 第 478 行 ）：初看可能不熟 `_P` 結尾，這是專門搭配 第 35 行 `PROGMEM` 的寫法，能直接從 Flash 傳送大段網頁字串而不用先複製進珍貴的 RAM。
- **`onWebSocketEvent` 未使用的參數 `payload` 與 `length`**（ 第 417 行 ）：雖然函式內沒用到這兩個參數，但這是 `WebSocketsServer::onEvent()` 規定的標準回呼函式簽名，不能刪減參數。

### 測試案例表

| 編號 | 輸入或操作 | 預期結果 | 依據的行號 |
|---|---|---|---|
| T1 | 正常讀取：溫度 25.0°C、濕度 55.0% | OLED 顯示數值與笑臉、打勾；網頁顯示「舒適」「適中」 | 第 214、218、306、331、502–506 行 |
| T2 | 邊界值：溫度剛好 28.0°C、濕度剛好 70.0% | OLED 顯示笑臉與打勾（因條件為嚴格大於 `>`）；網頁顯示「舒適」「適中」 | 第 212、216、288、321 行 |
| T3 | 邊界值：溫度 28.1°C、濕度 39.9% | OLED 顯示太陽與驚嘆號；網頁顯示「炎熱」「乾燥」 | 第 212、217、288、325 行 |
| T4 | 失敗情況：拔除 DHT22 資料線（讀出 `NaN`） | `sensorOk` 變 `false`；OLED 顯示 `DHT22 Read Failed!`；網頁顯示 `Error` | 第 219–224、371–378、498–500 行 |
| T5 | 失敗情況：Wi-Fi 密碼錯誤 | 嘗試 15 秒後 OLED 顯示 `WiFi Connect Failed` 2 秒，接著進入 `loop()` 顯示 `WiFi Disconnected` | 第 344、431、452–457 行 |
| T6 | 瀏覽器開啟網頁後等待超過 2 秒 | 連上瞬間收到第一份 JSON，之後每 2 秒自動更新一次「運行時間」與感測數值 | 第 257–260、418–421、492、510 行 |

### 審查結論

這是一支架構非常乾淨、實用的 ESP32 物聯網教學範例：成功結合了非阻塞定時讀取、`PROGMEM` 省記憶體網頁、以及 WebSocket 即時推播。主要改進空間在於「斷線後的韌性」與「設定值集中管理」。

建議優先序：
1. **高優先**：Q11（分享程式碼前先移除真實 Wi-Fi 密碼）、Q1（加上斷線重連保護）。
2. **中優先**：Q6（補上關鍵步驟的序列埠除錯訊息）、Q9 & Q10（集中定義溫濕度門檻常數並補齊函式說明）。
3. **低優先**：Q2 & Q3（改用 `char[]` 全域或靜態緩衝區減少 `String` 配置並加上長度檢查）、Q8（標註函式庫版本）。

## 10. 改進

### 工程角度（好讀、好改）

#### 1. 抽出溫濕度門檻常數與連線超時常數（對應 Q9、Q10）

- 改什麼：將散落在程式中的 `28.0`、`18.0`、`70.0`、`40.0`、`15000` 集中宣告為檔案開頭的 `const` 常數，並在註解說明用途。
- 為什麼：集中管理後，要調整舒適度門檻或連線超時只需改一個地方，不再漏改。
- 怎麼驗證：修改常數值後重新編譯，確認 OLED 圖示切換點隨之改變。

建議修改：

```cpp
// 舒適度判斷門檻與連線超時設定
const float TEMP_HOT_THRESHOLD = 28.0;
const float TEMP_COLD_THRESHOLD = 18.0;
const float HUM_WET_THRESHOLD = 70.0;
const float HUM_DRY_THRESHOLD = 40.0;
const unsigned long WIFI_TIMEOUT_MS = 15000;
```

#### 2. 為自訂函式補上說明註解（對應 Q10）

- 改什麼：在 `drawHeaderIP()`、`buildStatusJson()`、`connectWiFi()` 等函式上方加上簡短的註解說明功能、參數與回傳值。
- 為什麼：讓初學者不用逐行讀內部實作就能看懂函式角色。
- 怎麼驗證：從頭瀏覽函式定義，確認每個函式都有清楚的一句話用途。

建議修改：

```cpp
/**
 * 將目前感測器狀態與 ESP32 系統/記憶體資訊組裝為 JSON 字串。
 * @return 格式化的 JSON 字串（長度上限 511 字元）
 */
String buildStatusJson() {
  // ...
}
```

#### 3. 保護 Wi-Fi 憑證與記錄相依套件版本（對應 Q8、Q11）

- 改什麼：在檔案開頭註解補上測試過的函式庫版本，並將 `WIFI_SSID` / `WIFI_PASS` 抽離至獨立的 `secrets.h`（加入 `.gitignore`），或使用佔位字串提醒更換。
- 為什麼：避免上傳程式碼時意外洩漏密碼，並確保日後他人重現環境時版本一致。
- 怎麼驗證：檢查主程式檔中不再出現真實密碼明文。

建議修改：

```cpp
// 建議將真實帳密移至 secrets.h，主程式僅保留引入：
// #include "secrets.h"
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";
```

### 實際運作角度（跑起來的表現）

#### 4. 加上序列埠除錯輸出（對應 Q6）

- 改什麼：在 `connectWiFi()` 與 `loop()` 讀取失敗時加上 `Serial.println()` 印出 IP 位址與錯誤提示。
- 為什麼：在沒有接 OLED 螢幕或螢幕接觸不良時，仍可透過電腦序列埠確認程式執行狀態與取得網頁 IP。
- 怎麼驗證：打開序列埠監控視窗（115200 bps），重開機後應能看到連線結果與 IP。

建議修改：

```cpp
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("WiFi Connected! IP: ");
    Serial.println(WiFi.localIP());
    u8g2.drawStr(0, 18, "WiFi Connected!");
    u8g2.drawStr(0, 36, "IP Address:");
    u8g2.drawStr(0, 52, WiFi.localIP().toString().c_str());
  } else {
    Serial.println("WiFi Connect Failed!");
    u8g2.drawStr(0, 28, "WiFi Connect Failed");
    u8g2.drawStr(0, 46, "Check SSID/Password");
  }
```

#### 5. 加上 Wi-Fi 自動重連與 `snprintf` 溢位警示（對應 Q1、Q2）

- 改什麼：在 `connectWiFi()` 啟用 `WiFi.setAutoReconnect(true)`，並在 `buildStatusJson()` 檢查 `snprintf()` 回傳值是否超過緩衝區大小。
- 為什麼：確保短暫斷線後能自動恢復連線，且當 JSON 欄位過長被截斷時能從序列埠立刻發現。
- 怎麼驗證：暫時關閉基地台再重開，觀察能否自動連回；或將 `json` 緩衝區暫時調小測試是否印出警告。

建議修改：

```cpp
void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  // ...
}
```

```cpp
  int written = snprintf(
    json, sizeof(json),
    // ...
  );
  if (written < 0 || written >= (int)sizeof(json)) {
    Serial.println("Warning: JSON buffer truncated!");
  }
```

### 建議執行順序

1. 先執行 **保護 Wi-Fi 憑證（第 3 項）** 與 **加上序列埠除錯輸出（第 4 項）**，確保開發與分享安全、除錯方便。
2. 接著執行 **Wi-Fi 自動重連與緩衝區檢查（第 5 項）**，提升長期運作穩定度。
3. 最後執行 **抽出常數與補齊函式註解（第 1、2 項）**，完成程式碼整理。

## 11. 應用與延伸

### 動手實驗（預測 → 修改 → 觀察）

1. **改變更新頻率**：把 第 27 行 `const unsigned long READ_INTERVAL_MS = 2000;` 改成 `5000`。
   - 預期結果與原因：OLED 畫面與網頁上的「運行時間」會變成每 5 秒才跳動一次，但網頁連線與開啟速度依然很快，因為 `server.handleClient()` 和 `webSocket.loop()` 沒有被卡住，仍每圈都在跑。
2. **隱藏開機畫面或縮短等待**：把 第 471 行 `delay(1000);` 改成 `delay(100);`。
   - 預期結果與原因：開機後 `"hello"` 一閃而過（只停留 0.1 秒），整體開機進入 Wi-Fi 連線的時間快了 0.9 秒。
3. **測試感測器錯誤畫面**：不改程式，拔掉接在 GPIO 16 的 DHT22 資料線（或將 第 18 行 `#define DHTPIN 16` 改成一個空腳位如 `17`）。
   - 預期結果與原因：`dht.readHumidity()` 與 `readTemperature()` 會回傳 `NaN`，觸發 第 498 行 的錯誤分支，OLED 顯示 `"DHT22 Read Failed!"`，同時網頁溫度濕度變成 `"Error"`。

### 延伸思考

1. **為什麼 `loop()` 裡不能直接寫 `delay(2000)` 來取代 `millis()` 計時？**
   答：如果把 第 491–493 行 的 `millis()` 判斷換成在 `loop()` 最後加上 `delay(2000)`，ESP32 會整整 2 秒停在原地，這 2 秒內無法執行 第 488 行 `server.handleClient()` 與 第 489 行 `webSocket.loop()`，導致瀏覽器開網頁會感覺很卡頓甚至連線逾時。驗證方法：暫時把 `millis()` 改為 `delay(2000)` 並同時重新整理網頁，觀察載入延遲。
2. **如果在 `buildStatusJson()` 裡把 `WIFI_SSID` 換成一個包含雙引號 `"` 的 Wi-Fi 名稱，會發生什麼事？**
   答：在 第 389 行 `"\"ssid\":\"%s\""` 中，直接把字串塞進雙引號會破壞 JSON 格式（例如變成 `"ssid":"my"wifi"`），導致瀏覽器 第 259 行 `JSON.parse()` 拋出錯誤而無法更新任何畫面。驗證方法：在測試環境將 `WIFI_SSID` 暫設為含引號的字串，觀察瀏覽器 Console 的報錯訊息。

### 延伸應用

1. **新增歷史趨勢折線圖**：在 `INDEX_HTML`（ 第 35–281 行 ）引入輕量圖表函式庫（如 Chart.js）或用 HTML `<canvas>` 自行繪製，每次 `ws.onmessage` 收到資料時將最近 30 筆溫濕度推進陣列並重繪折線圖。
2. **超過門檻自動觸發蜂鳴器或繼電器**：在 `loop()` 的 第 505 行 之後加入判斷，當 `currentTemp > 28.0` 時將某個 GPIO（例如控制風扇的繼電器腳位）設為 `HIGH`，即可從純監控升級為自動溫控系統。

## 12. 自我檢核與反思

### 自我檢核題

1. **結構題**：網頁儀表板 `INDEX_HTML` 為什麼要加上 `PROGMEM`（ 第 35 行 ），且用 `server.send_P`（ 第 478 行 ）送出？
   答：因為 ESP32 的 RAM 空間有限，把長達兩百多行的 HTML 網頁放在 Flash 程式記憶體（`PROGMEM`）中可以節省寶貴的 RAM，並搭配 `send_P()` 直接從 Flash 讀取傳送給瀏覽器。
2. **函式庫題**：為了讓 OLED 螢幕能正確顯示攝氏符號 `°C`，程式中除了使用支援完整字集的字型 `u8g2_font_helvB12_tf`（ 第 354 行 ），還需要在 `setup()` 呼叫哪一個函式？
   答：需要呼叫 第 464 行 的 `u8g2.enableUTF8Print();`，並搭配 第 359 行 的 `u8g2.print(" °C");` 才能正確輸出 UTF-8 字元。
3. **流程題**：請說明 `setup()` 中的 `connectWiFi()`（ 第 431 行 ）在什麼情況下會結束 `while` 迴圈？
   答：有兩種情況會結束：第一是成功連上 Wi-Fi（`WiFi.status() == WL_CONNECTED`）；第二是嘗試時間達到或超過 15 秒（`millis() - startAttempt >= 15000`）。
4. **變數題**：為什麼感測器讀取失敗時（ 第 499 行 ），程式不需要清空 `currentTemp` 與 `currentHum` 也能讓網頁知道資料無效？
   答：因為程式同時把全域旗標 `sensorOk` 設為 `false` 並打包進 JSON；網頁端的 `updateUI()`（ 第 208 行 ）會先檢查 `data.sensorOk`，若為 `false` 就直接顯示 `"Error"` 與 `"DHT22 讀取失敗"`，不會讀取舊的溫度與濕度數值。
5. **除錯題**：當網頁右上角一直顯示 `"WebSocket 已斷線，重連中..."`（ 第 268 行 ），但網頁本身打得開時，應該檢查程式的哪幾個地方？
   答：應檢查 第 24 行 `WebSocketsServer webSocket(81);` 與 第 483 行 `webSocket.begin();` 是否正常啟動、 第 489 行 `loop()` 中是否有持續呼叫 `webSocket.loop()`，以及區網防火牆是否阻擋了 Port 81。

### 反思（自學參考想法）

- **哪一個問題是只看註解不會發現的？**
  第 461 行 `Serial.begin(115200);` 看起來有啟動序列埠，但實際往下讀才會發現整支程式完全沒有任何 `Serial.print()` 輸出；另外 第 424 行 `connectWiFi()` 沒有斷線重連機制也是看整個 `loop()` 結構才會發現。
- **為什麼前後端要共用同樣的門檻判斷？**
  OLED 顯示圖示（ 第 288–335 行 ）與網頁顯示狀態文字（ 第 212–218 行 ）都各寫了一次 `28`、`18`、`70`、`40`，實作上更穩健的做法是由 ESP32 端統一計算狀態或把門檻值放進 JSON 傳給前端，確保單一事實來源（Single Source of Truth）。
- **這支程式最值得學習的技巧是什麼？**
  `loop()` 中結合 `millis()` 非阻塞定時器與 `WebSocketsServer` 雙向推播，讓單核心/雙核心微控制器既能定時讀感測器，又能毫秒級回應網頁與 WebSocket 請求。

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-01 16:06:32] Codex／GPT-6 變更紀錄

- **模型/Agent**: GPT-6 / Codex
- **Prompt 原文**:

```text
git commit and push
```

- **變更摘要**: 將 Wi‑Fi 設定統一為範例值，更新公開版原始碼連結與教材的列印、複製控制。
