# NodeMCU-32S IoT 程式碼架構與左右對照解說

> **最後更新時間**: 2026-12-01 16:06:32 (UTC+8)  
> **使用模型**: GPT-6  
> **執行 Agent**: Codex

這份教材的 Wi‑Fi 設定使用範例值。實機測試前，請在自己的 Arduino 草稿中填入網路名稱與密碼。

本文件對應原始碼：[iot.ino](iot/iot.ino)（共 512 行）。下方先提供整體架構與資料流，接著以**左欄解說、右欄原始碼**的方式逐段對照說明，點擊每段標題的行號連結即可直接跳轉至對應原始碼位置。

---

## 1. 程式架構與資料流總覽

```mermaid
flowchart TB
  subgraph Hardware["硬體層"]
    DHT["DHT22 感測器 (GPIO 16)"]
    OLED["SSD1306 128x64 OLED (I2C: SDA=21, SCL=22)"]
  end

  subgraph Firmware["ESP32 韌體 (iot.ino)"]
    Setup["setup() 初始化"]
    Loop["loop() 主迴圈"]
    Reader["每 2000ms 讀取 DHT22"]
    Display["OLED 繪製模組"]
    Json["buildStatusJson() 狀態封裝"]
    HTTP["WebServer (Port 80)"]
    WS["WebSocketsServer (Port 81)"]
  end

  subgraph Client["瀏覽器前端 (INDEX_HTML)"]
    Page["監控儀表板 UI"]
    JS["WebSocket Client (ws://IP:81/)"]
  end

  Setup --> Loop
  Loop --> HTTP
  Loop --> WS
  Loop --> Reader
  DHT --> Reader
  Reader --> Display --> OLED
  Reader --> Json --> WS
  HTTP -->|GET /| Page
  WS <-->|JSON 即時推送| JS
  JS --> Page
```

```mermaid
sequenceDiagram
  participant S as DHT22 (GPIO 16)
  participant M as ESP32 loop()
  participant O as SSD1306 OLED
  participant W as WebSocketsServer (:81)
  participant B as 瀏覽器 (INDEX_HTML)

  B->>M: HTTP GET / (Port 80)
  M-->>B: 回傳 INDEX_HTML
  B->>W: 建立 WebSocket 連線 (ws://IP:81/)
  W->>B: onWebSocketEvent(WStype_CONNECTED) 立即回傳目前狀態 JSON

  loop 每 2000ms 執行一次
    M->>S: dht.readHumidity() / dht.readTemperature()
    alt 讀取成功
      M->>O: displaySensorData() 更新 IP、溫濕度與狀態符號
    else 讀取失敗 (NaN)
      M->>O: displayError() 顯示錯誤畫面
    end
    M->>W: buildStatusJson() → webSocket.broadcastTXT(json)
    W-->>B: 推送最新 JSON
    B->>B: updateUI(data) 更新溫濕度、系統資訊與資源使用率
  end
```

---

## 2. 左右對照原始碼解說

<table>
  <thead>
    <tr>
      <th width="38%">程式碼說明（函數 / 資料流）</th>
      <th width="62%">原始碼對照（iot/iot.ino）</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td valign="top">

### 區塊 1：程式庫引入、腳位與全域狀態
對照位置：[iot.ino (L1-L32)](iot/iot.ino#L1-L32)

- **通訊與顯示物件**：
  - `u8g2`：使用硬體 I2C 驅動 SSD1306 128x64（NodeMCU-32S 預設 `SDA=21`, `SCL=22`）。
  - `dht`：綁定 `GPIO 16`、`DHT22`。
  - `server(80)` 與 `webSocket(81)`：分別負責 HTTP 網頁與 WebSocket 即時推送。
- **全域狀態變數**：
  - `READ_INTERVAL_MS = 2000` 控制每 2 秒讀取一次 DHT22。
  - `currentTemp`、`currentHum`、`sensorOk` 保存最新讀值，供 OLED 與 `buildStatusJson()` 共用。

      </td>
      <td valign="top">

```cpp
#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <WebServer.h>
#include <WebSocketsServer.h>
#include <U8g2lib.h>
#include <DHT.h>

// Wi-Fi 設定
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

// NodeMCU-32S (ESP32) 預設硬體 I2C 腳位: SDA = GPIO 21, SCL = GPIO 22
// 螢幕規格: SSD1306 I2C 128x64
U8G2_SSD1306_128X64_NONAME_F_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);

// DHT22 感測器設定 (使用 Adafruit DHT-sensor-library)
#define DHTPIN 16
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// Web Server (Port 80) 與 WebSocket Server (Port 81)
WebServer server(80);
WebSocketsServer webSocket(81);

// 更新間隔 (DHT22 建議至少間隔 2 秒)
const unsigned long READ_INTERVAL_MS = 2000;
unsigned long lastReadTime = 0;

float currentTemp = 0.0;
float currentHum = 0.0;
bool sensorOk = false;
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 2：內嵌網頁介面 `INDEX_HTML`（HTML + CSS）
對照位置：[iot.ino (L34-L189)](iot/iot.ino#L34-L189)

- 使用 `PROGMEM` 將網頁存放於 Flash，避免佔用寶貴的 ESP32 RAM。
- **頁面結構**：
  1. **頁首狀態列**：顯示 WebSocket 連線燈號（`#ws-dot`、`.connected` / `.disconnected`）與文字（`#ws-status`）。
  2. **溫濕度卡片**：顯示 `#temp`、`#hum` 與舒適度狀態（`#temp-status`、`#hum-status`）。
  3. **系統資訊表**：顯示 `chipModel`、`cpuFreq`、`sdk`、`ssid`、`ip`、`rssi`、`mac`、`uptime`。
  4. **資源狀態卡**：以進度條 `#heapBar` 視覺化記憶體使用率，並列出 `freeHeap`、`totalHeap`、`minFreeHeap`、`sketchSize`、`freeSketch`、`flashSize`。

      </td>
      <td valign="top">

```cpp
// 網頁 HTML (使用 PROGMEM 節省 RAM)
const char INDEX_HTML[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NodeMCU-32S IoT 監控儀表板</title>
  <style>
    :root {
      --bg: #0f172a; --card: #1e293b; --text: #f8fafc;
      --muted: #94a3b8; --accent: #38bdf8;
      --ok: #22c55e; --warn: #f59e0b; --err: #ef4444; --border: #334155;
    }
    /* ... 響應式卡片與進度條樣式 (L54-L134) ... */
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>NodeMCU-32S 感測與系統監控</h1>
      <div class="badge">
        <span id="ws-dot" class="dot"></span>
        <span id="ws-status">WebSocket 連線中...</span>
      </div>
    </header>

    <div class="grid">
      <div class="card">
        <h2>溫度 (DHT22)</h2>
        <div class="metric" id="temp">-- °C</div>
        <div class="sub" id="temp-status">等待感測器資料...</div>
      </div>
      <div class="card">
        <h2>濕度 (DHT22)</h2>
        <div class="metric" id="hum">-- %</div>
        <div class="sub" id="hum-status">等待感測器資料...</div>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <h2>系統資訊</h2>
        <table>
          <tr><td>晶片型號</td><td id="chipModel">--</td></tr>
          <tr><td>CPU 頻率</td><td id="cpuFreq">--</td></tr>
          <tr><td>SDK 版本</td><td id="sdk">--</td></tr>
          <tr><td>Wi-Fi SSID</td><td id="ssid">--</td></tr>
          <tr><td>IP 位址</td><td id="ip">--</td></tr>
          <tr><td>Wi-Fi 訊號</td><td id="rssi">--</td></tr>
          <tr><td>MAC 位址</td><td id="mac">--</td></tr>
          <tr><td>運行時間</td><td id="uptime">--</td></tr>
        </table>
      </div>
      <div class="card">
        <h2>資源狀態</h2>
        <div>記憶體 (Heap) 使用率：<strong id="heapPct">--%</strong></div>
        <div class="bar-bg"><div id="heapBar" class="bar-fill"></div></div>
        <table>
          <tr><td>可用 Heap</td><td id="freeHeap">--</td></tr>
          <tr><td>總 Heap</td><td id="totalHeap">--</td></tr>
          <tr><td>歷史最小可用 Heap</td><td id="minFreeHeap">--</td></tr>
          <tr><td>韌體大小</td><td id="sketchSize">--</td></tr>
          <tr><td>剩餘韌體空間</td><td id="freeSketch">--</td></tr>
          <tr><td>Flash 容量</td><td id="flashSize">--</td></tr>
        </table>
      </div>
    </div>
  </div>
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 3：前端即時更新腳本 `connectWS()` / `updateUI()`
對照位置：[iot.ino (L190-L281)](iot/iot.ino#L190-L281)

- **`formatBytes()` / `formatUptime()`**：將位元組轉為 `B / KB / MB`，將秒數轉為 `Xh Ym Zs`。
- **`updateUI(data)`**：
  - 若 `data.sensorOk` 為 `true`，更新溫濕度數值並依門檻（溫度 `>28` / `<18`、濕度 `>70` / `<40`）顯示狀態文字；否則顯示 `Error`。
  - 計算 Heap 使用率 `(totalHeap - freeHeap) / totalHeap * 100`，同步更新 `#heapBar` 寬度與所有系統/資源欄位。
- **`connectWS()`**：
  - 連線至 `ws://${location.hostname}:81/`。
  - 收到 `onmessage` 時解析 JSON 並呼叫 `updateUI(data)`。
  - 斷線時（`onclose`）將燈號改為紅色，並在 2 秒後自動重連。

      </td>
      <td valign="top">

```javascript
  <script>
    let ws;
    const el = (id) => document.getElementById(id);

    function formatBytes(bytes) {
      if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + " MB";
      if (bytes >= 1024) return (bytes / 1024).toFixed(1) + " KB";
      return bytes + " B";
    }

    function formatUptime(sec) {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = sec % 60;
      return `${h}h ${m}m ${s}s`;
    }

    function updateUI(data) {
      if (data.sensorOk) {
        el("temp").textContent = data.temp.toFixed(1) + " °C";
        el("hum").textContent = data.hum.toFixed(1) + " %";

        if (data.temp > 28) el("temp-status").textContent = "狀態：炎熱";
        else if (data.temp < 18) el("temp-status").textContent = "狀態：寒冷";
        else el("temp-status").textContent = "狀態：舒適";

        if (data.hum > 70) el("hum-status").textContent = "狀態：潮濕";
        else if (data.hum < 40) el("hum-status").textContent = "狀態：乾燥";
        else el("hum-status").textContent = "狀態：適中";
      } else {
        el("temp").textContent = "Error";
        el("hum").textContent = "Error";
        el("temp-status").textContent = "DHT22 讀取失敗";
        el("hum-status").textContent = "DHT22 讀取失敗";
      }

      el("chipModel").textContent = `${data.chipModel} (Rev ${data.chipRev})`;
      el("cpuFreq").textContent = data.cpuFreq + " MHz";
      el("sdk").textContent = data.sdk;
      el("ssid").textContent = data.ssid;
      el("ip").textContent = data.ip;
      el("rssi").textContent = data.rssi + " dBm";
      el("mac").textContent = data.mac;
      el("uptime").textContent = formatUptime(data.uptime);

      const usedHeap = data.totalHeap - data.freeHeap;
      const pct = data.totalHeap > 0 ? Math.round((usedHeap / data.totalHeap) * 100) : 0;
      el("heapPct").textContent = pct + "%";
      el("heapBar").style.width = pct + "%";

      el("freeHeap").textContent = formatBytes(data.freeHeap);
      el("totalHeap").textContent = formatBytes(data.totalHeap);
      el("minFreeHeap").textContent = formatBytes(data.minFreeHeap);
      el("sketchSize").textContent = formatBytes(data.sketchSize);
      el("freeSketch").textContent = formatBytes(data.freeSketch);
      el("flashSize").textContent = formatBytes(data.flashSize);
    }

    function connectWS() {
      const wsUrl = `ws://${location.hostname}:81/`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        el("ws-dot").className = "dot connected";
        el("ws-status").textContent = "WebSocket 已連線 (即時更新)";
      };
      ws.onmessage = (event) => {
        try { updateUI(JSON.parse(event.data)); }
        catch (e) { console.error("JSON 解析錯誤:", e); }
      };
      ws.onclose = () => {
        el("ws-dot").className = "dot disconnected";
        el("ws-status").textContent = "WebSocket 已斷線，重連中...";
        setTimeout(connectWS, 2000);
      };
      ws.onerror = () => { ws.close(); };
    }

    connectWS();
  </script>
</body>
</html>
)rawliteral";
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 4：OLED 動態符號繪製
對照位置：[iot.ino (L283-L336)](iot/iot.ino#L283-L336)

使用 U8g2 幾何繪圖指令在 `16x16` 像素區域繪製狀態符號：
- **`drawTempSymbol(x, y, temp)`**：
  - `temp > 28.0`：太陽（實心圓 + 8 條光芒）
  - `temp < 18.0`：雪花（十字 + 對角線）
  - `18.0 ~ 28.0`：笑臉（外圓 + 雙眼 + 微笑弧線）
- **`drawHumSymbol(x, y, hum)`**：
  - `hum > 70.0`：實心水滴（三角形 + 實心圓）
  - `hum < 40.0`：驚嘆號警示（圓框 + 豎線 + 圓點）
  - `40.0 ~ 70.0`：打勾（圓框 + 勾號）

      </td>
      <td valign="top">

```cpp
// 依據溫度繪製對應符號 (16x16 區域)
void drawTempSymbol(int x, int y, float temp) {
  int cx = x + 8;
  int cy = y + 8;

  if (temp > 28.0) {
    // 炎熱：太陽符號
    u8g2.drawDisc(cx, cy, 4);
    u8g2.drawLine(cx, cy - 7, cx, cy - 5);
    u8g2.drawLine(cx, cy + 5, cx, cy + 7);
    u8g2.drawLine(cx - 7, cy, cx - 5, cy);
    u8g2.drawLine(cx + 5, cy, cx + 7, cy);
    u8g2.drawLine(cx - 5, cy - 5, cx - 3, cy - 3);
    u8g2.drawLine(cx + 3, cy + 3, cx + 5, cy + 5);
    u8g2.drawLine(cx - 5, cy + 5, cx - 3, cy + 3);
    u8g2.drawLine(cx + 3, cy - 3, cx + 5, cy - 5);
  } else if (temp < 18.0) {
    // 寒冷：雪花符號
    u8g2.drawLine(cx, cy - 7, cx, cy + 7);
    u8g2.drawLine(cx - 7, cy, cx + 7, cy);
    u8g2.drawLine(cx - 5, cy - 5, cx + 5, cy + 5);
    u8g2.drawLine(cx - 5, cy + 5, cx + 5, cy - 5);
  } else {
    // 舒適：笑臉符號
    u8g2.drawCircle(cx, cy, 7);
    u8g2.drawDisc(cx - 3, cy - 2, 1);
    u8g2.drawDisc(cx + 3, cy - 2, 1);
    u8g2.drawLine(cx - 3, cy + 2, cx - 1, cy + 4);
    u8g2.drawLine(cx - 1, cy + 4, cx + 1, cy + 4);
    u8g2.drawLine(cx + 1, cy + 4, cx + 3, cy + 2);
  }
}

// 依據濕度繪製對應符號 (16x16 區域)
void drawHumSymbol(int x, int y, float hum) {
  int cx = x + 8;
  int cy = y + 8;

  if (hum > 70.0) {
    // 潮濕：實心水滴符號
    u8g2.drawTriangle(cx, y + 1, cx - 5, y + 9, cx + 5, y + 9);
    u8g2.drawDisc(cx, y + 10, 5);
  } else if (hum < 40.0) {
    // 乾燥：驚嘆號警示符號
    u8g2.drawCircle(cx, cy, 7);
    u8g2.drawLine(cx, cy - 4, cx, cy + 1);
    u8g2.drawDisc(cx, cy + 4, 1);
  } else {
    // 適中：打勾符號
    u8g2.drawCircle(cx, cy, 7);
    u8g2.drawLine(cx - 4, cy, cx - 1, cy + 3);
    u8g2.drawLine(cx - 1, cy + 3, cx + 4, cy - 3);
  }
}
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 5：OLED 畫面排版與錯誤處理
對照位置：[iot.ino (L338-L378)](iot/iot.ino#L338-L378)

- **`drawHeaderIP()`**：在螢幕頂部繪製 `IP: x.x.x.x`（未連線時顯示 `WiFi Disconnected`）與水平分隔線。
- **`displaySensorData(temp, hum)`**：
  - 清除緩衝區並畫上 IP 標題列。
  - 左側顯示 `T: xx.x °C` 與 `H: xx.x %`，右側 `(108, 20)` 與 `(108, 44)` 繪製對應符號後呼叫 `sendBuffer()`。
- **`displayError()`**：感測器回傳 `NaN` 時顯示 `DHT22 Read Failed!`。

      </td>
      <td valign="top">

```cpp
void drawHeaderIP() {
  u8g2.setFont(u8g2_font_helvB08_tr);
  if (WiFi.status() == WL_CONNECTED) {
    String ipStr = "IP: " + WiFi.localIP().toString();
    u8g2.drawStr(0, 10, ipStr.c_str());
  } else {
    u8g2.drawStr(0, 10, "WiFi Disconnected");
  }
  u8g2.drawHLine(0, 13, 128);
}

void displaySensorData(float temp, float hum) {
  u8g2.clearBuffer();
  drawHeaderIP();

  // 溫濕度數值顯示 (支援 UTF-8 顯示 °C)
  u8g2.setFont(u8g2_font_helvB12_tf);

  u8g2.setCursor(0, 34);
  u8g2.print("T: ");
  u8g2.print(temp, 1);
  u8g2.print(" °C");
  drawTempSymbol(108, 20, temp);

  u8g2.setCursor(0, 58);
  u8g2.print("H: ");
  u8g2.print(hum, 1);
  u8g2.print(" %");
  drawHumSymbol(108, 44, hum);

  u8g2.sendBuffer();
}

void displayError() {
  u8g2.clearBuffer();
  drawHeaderIP();
  u8g2.setFont(u8g2_font_helvB10_tr);
  u8g2.drawStr(0, 34, "DHT22 Read");
  u8g2.drawStr(0, 52, "Failed!");
  u8g2.sendBuffer();
}
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 6：JSON 封裝與 WebSocket 事件
對照位置：[iot.ino (L380-L422)](iot/iot.ino#L380-L422)

- **`buildStatusJson()`**：使用固定大小 `char json[512]` 與 `snprintf` 組合感測器、Wi-Fi、ESP 晶片與 Heap/Flash 資訊，免去額外引入 `ArduinoJson` 程式庫。
- **`onWebSocketEvent(...)`**：當瀏覽器剛連上（`WStype_CONNECTED`）時立即推播一次 `buildStatusJson()`，讓畫面一開啟就能顯示資料。

      </td>
      <td valign="top">

```cpp
String buildStatusJson() {
  char json[512];
  String ip = (WiFi.status() == WL_CONNECTED) ? WiFi.localIP().toString() : "0.0.0.0";
  String mac = WiFi.macAddress();
  int rssi = (WiFi.status() == WL_CONNECTED) ? WiFi.RSSI() : 0;

  snprintf(
    json, sizeof(json),
    "{\"sensorOk\":%s,\"temp\":%.1f,\"hum\":%.1f,"
    "\"ssid\":\"%s\",\"ip\":\"%s\",\"mac\":\"%s\",\"rssi\":%d,"
    "\"uptime\":%lu,\"chipModel\":\"%s\",\"chipRev\":%d,"
    "\"cpuFreq\":%u,\"sdk\":\"%s\","
    "\"freeHeap\":%u,\"totalHeap\":%u,\"minFreeHeap\":%u,"
    "\"sketchSize\":%u,\"freeSketch\":%u,\"flashSize\":%u}",
    sensorOk ? "true" : "false",
    currentTemp, currentHum,
    WIFI_SSID, ip.c_str(), mac.c_str(), rssi,
    millis() / 1000,
    ESP.getChipModel(), ESP.getChipRevision(),
    ESP.getCpuFreqMHz(), ESP.getSdkVersion(),
    ESP.getFreeHeap(), ESP.getHeapSize(), ESP.getMinFreeHeap(),
    ESP.getSketchSize(), ESP.getFreeSketchSpace(), ESP.getFlashChipSize()
  );

  return String(json);
}

void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    String json = buildStatusJson();
    webSocket.sendTXT(num, json);
  }
}
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 7：Wi-Fi 連線流程 `connectWiFi()`
對照位置：[iot.ino (L424-L458)](iot/iot.ino#L424-L458)

- 以 `WIFI_STA` 模式連線至 `YOUR_WIFI_SSID`。
- 在 OLED 顯示動態進度點（`...`），最多等待 15 秒；成功後顯示 `WiFi.localIP()`，失敗則顯示檢查提示並繼續啟動後續程式。

      </td>
      <td valign="top">

```cpp
void connectWiFi() {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  unsigned long startAttempt = millis();
  int dots = 0;

  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 15000) {
    u8g2.clearBuffer();
    u8g2.setFont(u8g2_font_helvB08_tr);
    u8g2.drawStr(0, 16, "Connecting WiFi...");
    u8g2.drawStr(0, 32, WIFI_SSID);

    String progress = "";
    for (int i = 0; i <= dots; i++) progress += ".";
    u8g2.drawStr(0, 48, progress.c_str());
    u8g2.sendBuffer();

    dots = (dots + 1) % 6;
    delay(500);
  }

  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_helvB08_tr);
  if (WiFi.status() == WL_CONNECTED) {
    u8g2.drawStr(0, 18, "WiFi Connected!");
    u8g2.drawStr(0, 36, "IP Address:");
    u8g2.drawStr(0, 52, WiFi.localIP().toString().c_str());
  } else {
    u8g2.drawStr(0, 28, "WiFi Connect Failed");
    u8g2.drawStr(0, 46, "Check SSID/Password");
  }
  u8g2.sendBuffer();
  delay(2000);
}
```

      </td>
    </tr>
    <tr>
      <td valign="top">

### 區塊 8：系統初始化與主迴圈 `setup()` / `loop()`
對照位置：[iot.ino (L460-L512)](iot/iot.ino#L460-L512)

- **`setup()`**：
  1. 初始化 `Serial` 與 `u8g2`，開啟 UTF-8 並顯示 `"hello"` 1 秒。
  2. 初始化 `dht` 並執行 `connectWiFi()`。
  3. 註冊 `server.on("/", ...)` 回傳 `INDEX_HTML`，啟動 HTTP 與 WebSocket 服務。
- **`loop()`**：
  - 持續執行 `server.handleClient()` 與 `webSocket.loop()`。
  - 每 2 秒讀取 DHT22、更新 OLED（`displaySensorData` 或 `displayError`），並廣播最新 JSON 給所有 WebSocket 客戶端。

      </td>
      <td valign="top">

```cpp
void setup() {
  Serial.begin(115200);

  u8g2.begin();
  u8g2.enableUTF8Print();

  // 開機顯示 hello
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_ncenB14_tr);
  u8g2.drawStr(0, 24, "hello");
  u8g2.sendBuffer();
  delay(1000);

  dht.begin();
  connectWiFi();

  // 設定 Web Server 路由
  server.on("/", HTTP_GET, []() {
    server.send_P(200, "text/html", INDEX_HTML);
  });
  server.begin();

  // 啟動 WebSocket Server
  webSocket.begin();
  webSocket.onEvent(onWebSocketEvent);
}

void loop() {
  server.handleClient();
  webSocket.loop();

  unsigned long now = millis();
  if (now - lastReadTime >= READ_INTERVAL_MS || lastReadTime == 0) {
    lastReadTime = now;

    float humidity = dht.readHumidity();
    float temperature = dht.readTemperature();

    if (isnan(humidity) || isnan(temperature)) {
      sensorOk = false;
      displayError();
    } else {
      sensorOk = true;
      currentTemp = temperature;
      currentHum = humidity;
      displaySensorData(currentTemp, currentHum);
    }

    // 透過 WebSocket 即時廣播最新狀態
    String json = buildStatusJson();
    webSocket.broadcastTXT(json);
  }
}
```

      </td>
    </tr>
  </tbody>
</table>

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-01 16:06:32] Codex／GPT-6 變更紀錄

- **模型/Agent**: GPT-6 / Codex
- **Prompt 原文**:

```text
git commit and push
```

- **變更摘要**: 將 Wi‑Fi 設定統一為範例值，更新公開版原始碼連結與教材的列印、複製控制。
