1. 在nodemuc32s上利用u8g2程式庫，顯示hello, 螢幕是ssd1306 i2c 128x64
2. 增加dht22 使用 https://github.com/adafruit/DHT-sensor-library gpio 16，讓溫溼度顯示在螢幕上，並能對應符號改變
3. 連線到 ssid YOUR_WIFI_SSID wap2: YOUR_WIFI_PASSWORD, 連線後自動取得IP，將IP顯示在ssd 1306
4. 在nodemcu32s上建議web server, 在頁面能顯示溫濕度，系統資訊、資源狀態
5. 增加websocket功能，讓資訊可以即時更新