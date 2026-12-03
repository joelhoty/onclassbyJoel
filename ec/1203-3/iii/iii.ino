#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <U8g2lib.h>
#include <DHT.h>

const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

#define DHTPIN 16
#define DHTTYPE DHT22

// NodeMCU-32S 預設 I2C 腳位: SDA = GPIO 21, SCL = GPIO 22
// 使用 SSD1306 128x64 I2C OLED，Full Buffer 模式 (_F_HW_I2C)
U8G2_SSD1306_128X64_NONAME_F_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);
DHT dht(DHTPIN, DHTTYPE);

String ipStr = "0.0.0.0";
unsigned long lastReadMs = 0;
const unsigned long READ_INTERVAL_MS = 2000;

void drawStatus(const char* line2, const char* line3 = "") {
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_ncenB14_tr);
  u8g2.drawStr(0, 18, "hello");

  u8g2.setFont(u8g2_font_ncenB08_tr);
  u8g2.drawStr(0, 38, line2);
  if (line3[0] != '\0') {
    u8g2.drawStr(0, 54, line3);
  }
  u8g2.sendBuffer();
}

void drawThermometerIcon(int x, int y) {
  // 溫度計外框與水銀球
  u8g2.drawFrame(x + 2, y, 5, 12);
  u8g2.drawBox(x + 4, y + 4, 1, 8);
  u8g2.drawDisc(x + 4, y + 13, 3);
}

void drawDropletIcon(int x, int y) {
  // 水滴符號
  u8g2.drawTriangle(x + 4, y, x, y + 9, x + 8, y + 9);
  u8g2.drawDisc(x + 4, y + 10, 4);
}

void drawSensorScreen(float temp, float hum, bool valid) {
  char tempBuf[16];
  char humBuf[16];

  if (valid) {
    snprintf(tempBuf, sizeof(tempBuf), "%.1f °C", temp);
    snprintf(humBuf, sizeof(humBuf), "%.1f %%", hum);
  } else {
    snprintf(tempBuf, sizeof(tempBuf), "--.- °C");
    snprintf(humBuf, sizeof(humBuf), "--.- %%");
  }

  u8g2.clearBuffer();

  // 頂部顯示 IP 位址
  u8g2.setFont(u8g2_font_6x10_tf);
  u8g2.drawStr(0, 10, ("IP:" + ipStr).c_str());
  u8g2.drawHLine(0, 13, 128);

  // 溫度符號與數值
  drawThermometerIcon(4, 19);
  u8g2.setFont(u8g2_font_ncenB12_tf);
  u8g2.drawUTF8(22, 34, tempBuf);

  // 濕度符號與數值
  drawDropletIcon(4, 43);
  u8g2.drawUTF8(22, 58, humBuf);

  u8g2.sendBuffer();
}

void setup() {
  Serial.begin(115200);
  u8g2.begin();
  dht.begin();

  drawStatus("Connecting WiFi...");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  ipStr = WiFi.localIP().toString();
  Serial.println();
  Serial.print("WiFi connected, IP: ");
  Serial.println(ipStr);

  drawStatus("WiFi Connected", ("IP: " + ipStr).c_str());
  delay(1500);
}

void loop() {
  unsigned long now = millis();
  if (lastReadMs == 0 || now - lastReadMs >= READ_INTERVAL_MS) {
    lastReadMs = now;

    float hum = dht.readHumidity();
    float temp = dht.readTemperature();
    bool valid = !isnan(hum) && !isnan(temp);

    if (valid) {
      Serial.printf("Temp: %.1f C, Hum: %.1f %%\n", temp, hum);
    } else {
      Serial.println("Failed to read from DHT22 sensor!");
    }

    drawSensorScreen(temp, hum, valid);
  }
}
