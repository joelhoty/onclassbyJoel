# NodeMCU-32S 溫溼度與 IP 顯示實作規格

> **最後更新時間**: 2026-12-03 14:56:19 (UTC+8)
> **使用模型**: GPT-6 (Codex)
> **執行 Agent**: Codex /root

1. 在nodemcu32s上接ssd1306 I2C, 128x64 `,使用u8g2的程式庫
2. 增加wifi連線, ssid YOUR_WIFI_SSID wpa2:YOUR_WIFI_PASSWORD,自動取得IP，IP顯示在ssd1306上
3. 增加dht22 在 gpio 16, 讓螢幕顯示溫濕度與對應的符號 使用這一個程式庫 https://github.com/adafruit/DHT-sensor-library

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-03 14:56:19] [GPT-6 (Codex) / Codex /root] 收錄教材
- **模型/Agent**: GPT-6 (Codex) / Codex /root
- **Prompt 原文**:
  ```text
  git commit and push
  ```
- **變更摘要**: 提交版的 Wi-Fi 連線資料改用範例值，原稿存於本機忽略資料夾。
