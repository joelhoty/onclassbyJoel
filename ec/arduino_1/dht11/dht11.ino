#include <Wire.h>
#include <U8g2lib.h>
#include <Adafruit_Sensor.h>
#include <DHT.h>
#include <DHT_U.h>

// DHT11 設定
#define DHTPIN 2       // DHT11 資料腳接在 GPIO 2
#define DHTTYPE DHT11  // 感測器型號為 DHT11

DHT_Unified dht(DHTPIN, DHTTYPE);

// SSD1306 128x64 I2C OLED 設定 (使用 U8g2 Page Buffer 模式以節省 Arduino Uno SRAM)
// Arduino Uno 硬體 I2C 腳位: SDA = A4, SCL = A5
U8G2_SSD1306_128X64_NONAME_1_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);

uint32_t delayMS = 2000;

void setup() {
  Serial.begin(9600);

  // 初始化 OLED
  // 若您的 OLED I2C 位址為 0x3D，可取消下一行註解：
  // u8g2.setI2CAddress(0x3D * 2);
  u8g2.begin();
  u8g2.enableUTF8Print();

  // 初始化 DHT11
  dht.begin();

  // 透過 Adafruit Unified Sensor 取得建議的最小讀取間隔
  sensor_t sensor;
  dht.temperature().getSensor(&sensor);
  if (sensor.min_delay > 0) {
    delayMS = sensor.min_delay / 1000;
  }
  if (delayMS < 1000) {
    delayMS = 1000;
  }
}

void loop() {
  sensors_event_t tempEvent;
  sensors_event_t humiEvent;

  dht.temperature().getEvent(&tempEvent);
  dht.humidity().getEvent(&humiEvent);

  bool tempValid = !isnan(tempEvent.temperature);
  bool humiValid = !isnan(humiEvent.relative_humidity);

  // 序列埠監控視窗輸出 (除錯用)
  if (tempValid) {
    Serial.print(F("Temperature: "));
    Serial.print(tempEvent.temperature, 1);
    Serial.println(F(" °C"));
  } else {
    Serial.println(F("Error reading temperature!"));
  }

  if (humiValid) {
    Serial.print(F("Humidity: "));
    Serial.print(humiEvent.relative_humidity, 1);
    Serial.println(F(" %"));
  } else {
    Serial.println(F("Error reading humidity!"));
  }

  // 更新 SSD1306 OLED 顯示
  u8g2.firstPage();
  do {
    // 標題列
    u8g2.setFont(u8g2_font_helvB10_tf);
    u8g2.setCursor(0, 12);
    u8g2.print(F("DHT11 Monitor"));
    u8g2.drawHLine(0, 16, 128);

    // 顯示溫度
    u8g2.setFont(u8g2_font_helvB12_tf);
    u8g2.setCursor(0, 36);
    u8g2.print(F("Temp: "));
    if (tempValid) {
      u8g2.print(tempEvent.temperature, 1);
      u8g2.print(F(" °C"));
    } else {
      u8g2.print(F("--.- °C"));
    }

    // 顯示濕度
    u8g2.setCursor(0, 58);
    u8g2.print(F("Humi: "));
    if (humiValid) {
      u8g2.print(humiEvent.relative_humidity, 1);
      u8g2.print(F(" %"));
    } else {
      u8g2.print(F("--.- %"));
    }
  } while (u8g2.nextPage());

  delay(delayMS);
}
