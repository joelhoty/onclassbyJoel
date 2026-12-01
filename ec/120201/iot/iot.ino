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
      --bg: #0f172a;
      --card: #1e293b;
      --text: #f8fafc;
      --muted: #94a3b8;
      --accent: #38bdf8;
      --ok: #22c55e;
      --warn: #f59e0b;
      --err: #ef4444;
      --border: #334155;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      padding: 20px;
      line-height: 1.5;
    }
    .container { max-width: 900px; margin: 0 auto; }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      flex-wrap: wrap;
      gap: 10px;
    }
    h1 { font-size: 1.5rem; font-weight: 700; }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.85rem;
      background: var(--card);
      border: 1px solid var(--border);
    }
    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: var(--warn);
    }
    .dot.connected { background: var(--ok); }
    .dot.disconnected { background: var(--err); }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 16px;
      margin-bottom: 16px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px;
    }
    .card h2 {
      font-size: 0.95rem;
      color: var(--muted);
      margin-bottom: 12px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .metric {
      font-size: 2.4rem;
      font-weight: 700;
      color: var(--accent);
    }
    .sub { font-size: 0.9rem; color: var(--muted); margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
    td { padding: 7px 0; border-bottom: 1px solid var(--border); }
    td:first-child { color: var(--muted); }
    td:last-child { text-align: right; font-family: monospace; }
    tr:last-child td { border-bottom: none; }
    .bar-bg {
      width: 100%;
      height: 10px;
      background: #0f172a;
      border-radius: 999px;
      overflow: hidden;
      margin: 10px 0 6px;
    }
    .bar-fill {
      height: 100%;
      background: var(--accent);
      width: 0%;
      transition: width 0.4s ease;
    }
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
        try {
          const data = JSON.parse(event.data);
          updateUI(data);
        } catch (e) {
          console.error("JSON 解析錯誤:", e);
        }
      };

      ws.onclose = () => {
        el("ws-dot").className = "dot disconnected";
        el("ws-status").textContent = "WebSocket 已斷線，重連中...";
        setTimeout(connectWS, 2000);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connectWS();
  </script>
</body>
</html>
)rawliteral";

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
    currentTemp,
    currentHum,
    WIFI_SSID,
    ip.c_str(),
    mac.c_str(),
    rssi,
    millis() / 1000,
    ESP.getChipModel(),
    ESP.getChipRevision(),
    ESP.getCpuFreqMHz(),
    ESP.getSdkVersion(),
    ESP.getFreeHeap(),
    ESP.getHeapSize(),
    ESP.getMinFreeHeap(),
    ESP.getSketchSize(),
    ESP.getFreeSketchSpace(),
    ESP.getFlashChipSize()
  );

  return String(json);
}

void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED) {
    String json = buildStatusJson();
    webSocket.sendTXT(num, json);
  }
}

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
