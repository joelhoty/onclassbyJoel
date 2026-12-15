# 專案問題追蹤與修復紀錄 (Issue Log)

> **最後更新時間**: 2026-12-15 15:07:16 (UTC+8)
> **使用模型**: GPT-6 (Codex)
> **執行 Agent**: Codex /root

本文件記錄 **NodeMCU-32S (ESP32 MicroPython) 物聯網監控平台** 從開發、本地模擬測試到實機部署（`COM5` / `192.168.10.30`）過程中遇到的所有軟硬體問題、根因分析、修復方案與驗證結果。

---

## 問題總覽

| 編號 | 日期 | 分類 | 問題摘要 | 狀態 |
| :--- | :--- | :--- | :--- | :--- |
| [ISSUE-001](#issue-001) | 2026-12-15 | OLED 顯示 | 128×64 螢幕文字與 15 字元 IP 水平裁切 | ✅ 已解決 |
| [ISSUE-002](#issue-002) | 2026-12-15 | WebSocket | RFC 6455 握手 GUID 拼寫錯誤導致驗算不符 | ✅ 已解決 |
| [ISSUE-003](#issue-003) | 2026-12-15 | I2C / OLED | 未接 OLED 時硬體 `I2C.scan()` 洗版超時卡住約 6 秒 | ✅ 已解決 |
| [ISSUE-004](#issue-004) | 2026-12-15 | Wi-Fi 狀態機 | 重連時拋出 `Wifi Internal State Error` | ✅ 已解決 |
| [ISSUE-005](#issue-005) | 2026-12-15 | Wi-Fi 認證 | 密碼誤植導致連線失敗（`status 202`） | ✅ 已解決 |
| [ISSUE-006](#issue-006) | 2026-12-15 | 硬體腳位 / DHT22 | DHT22 接於純輸入腳（GPIO 35 / 34）無法讀取（`ETIMEDOUT`） | ✅ 已解決 |
| [ISSUE-007](#issue-007) | 2026-12-15 | PIR / WebSocket | 紅外線感應器狀態更新不夠即時與併發推播風險 | ✅ 已解決 |

---

## 詳細紀錄

### ISSUE-001
- **問題現象**：在 `tests/test_local.py` 的 `MockOLED` 像素邊界測試中，`"WiFi Connected!"`（15 字元、起點 `x=10`）寬度達 `130px`，超出 SSD1306 `128px` 寬度導致最後字元被截斷；15 字元長 IP（如 `192.168.100.123`）亦有同樣問題。
- **根因分析**：MicroPython `framebuf` 內建字型每字 `8×8px`，搭配左側 `8px` Wi-Fi 圖示與間距後僅剩 `118px`（14 字元）。
- **修復方案**：
  - 於 `oled_ui.py` 將連線提示縮短為 `"WiFi Connected"`（14 字元）。
  - 當 IP 長度 `>= 15` 時，起始 X 座標動態調整為 `x=8`（`8 + 15×8 = 128px`），確保零裁切。
- **驗證結果**：`python tests\test_local.py` 之 `test_oled_ui()` 邊界斷言全數通過。

---

### ISSUE-002
- **問題現象**：RFC 6455 單元測試 `compute_ws_accept("dGhlIHNhbXBsZSBub25jZQ==")` 回傳值與標準答案 `s3pPLMBiTxaQ9kYGzzhZRbK+xOo=` 不符，將導致瀏覽器拒絕 WebSocket 升級。
- **根因分析**：`web_server.py` 中 `WS_GUID` 誤植為 `47BF`，正確規範常數為 `47DA`。
- **修復方案**：
  - 於 `web_server.py` 修正 `WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"`。
  - 保留 RFC 6455 官方向量驗證於 `tests/test_local.py` 防止回歸。
- **驗證結果**：本地測試與實機 `ws://192.168.10.30/ws` 皆正常回傳 `HTTP/1.1 101 Switching Protocols` 並穩定雙向通訊。

---

### ISSUE-003
- **問題現象**：實機部署至 `COM5`（MicroPython v1.29）且尚未接上 OLED 時，序列埠連續洗版 112 筆 `E i2c.master: I2C software timeout`，開機流程卡住約 6 秒。
- **根因分析**：ESP-IDF v5 硬體 I2C 驅動在未接外部上拉電阻（浮接）狀態下呼叫 `i2c.scan()`，每個位址（`0x08`–`0x77`）均會等待 50ms 逾時。
- **修復方案**：
  - 於 `main.py` 的 `init_oled()` 改用 `machine.SoftI2C`，且僅針對 OLED 常見位址 `0x3C`、`0x3D` 呼叫 `i2c.writeto(addr, b"")` 精準探測。
  - 探測不到時於 `< 50ms` 內自動切換為無螢幕降級模式（headless）。
- **驗證結果**：重啟實機驗證無任何 I2C 超時洗版，瞬間完成初始化並進入 Wi-Fi 連線流程。

---

### ISSUE-004
- **問題現象**：Wi-Fi 首次連線逾時後，背景重連任務報錯：`E wifi:sta is connecting, cannot set config` / `Wifi Internal State Error`。
- **根因分析**：前一次非阻塞 `wlan.connect()` 仍在進行中（`status == 1001`），背景任務未檢查狀態即再次呼叫 `wlan.connect()`。
- **修復方案**：
  - 於 `main.py` 的 `WiFiManager.ensure_connected()` 加入 `if self.wlan.status() == 1001: return False`。
  - 重連前先執行 `self.wlan.disconnect()` 並等待 `200ms` 再呼叫 `connect()`。
  - 偵測到 `status == 202`（認證失敗）時即時印出明確提示並於 OLED 顯示 `Auth Fail`。
- **驗證結果**：實機重連過程無任何 `Wifi Internal State Error`。

---

### ISSUE-005
- **問題現象**：ESP32 可掃描到訊號極佳的 `YOUR_WIFI_SSID`（`-44 dBm`，Channel 5，WPA2），但使用初始設定密碼 `INCORRECT_PASSWORD` 連線約 6 秒後回傳狀態碼 `202`（`STAT_WRONG_PASSWORD`）。
- **根因分析**：密碼字母誤植（正確應為 `YOUR_WIFI_PASSWORD`）。
- **修復方案**：
  - 更新 `config.py`（`WIFI_PASSWORD = "YOUR_WIFI_PASSWORD"`）與 `README.md`，並透過 `mpremote` 上傳至 `COM5`。
- **驗證結果**：開發板成功連線至 `YOUR_WIFI_SSID`，DHCP 取得 `192.168.10.30`，成功啟動 Port 80 Web 伺服器並抓取免費氣象（`Chiayi City 25.1°C`）。

---

### ISSUE-006
- **問題現象**：DHT22 持續回報 `[Errno 116] ETIMEDOUT`（`read_count: 0`），使用者回饋感測器曾接於 `GPIO 35` 並詢問是否可改接 `GPIO 34`。
- **根因分析**：
  - ESP32 硬體設計上，**`GPIO 34、35、36 (VP)、39 (VN)` 為純輸入腳（Input-Only）**，沒有輸出電路也沒有內部上拉／下拉電阻。
  - DHT22 為雙向單線協議，ESP32 必須先將腳位切換為 OUTPUT 拉低電位喚醒感測器，因此接於純輸入腳物理上無法運作。
- **修復方案**：
  - 改用安全雙向腳 **`GPIO 25`**（同步更新 `config.py`、`www/index.html`、`README.md`、`km.html`）。
  - 於 `sensors.py` 將 `DHT22Sensor` 改為 `machine.Pin(pin_num, machine.Pin.IN, machine.Pin.PULL_UP)` 補上內部上拉電阻增強相容性。
  - 於 `km.html` 第 2 章新增 **ESP32 GPIO 腳位限制與選腳原則** 完整對照表，避免後續誤踩純輸入腳／開機啟動腳／Flash 保留腳。
- **驗證結果**：改接 `GPIO 25` 並上傳重啟後，實機透過 WebSocket 成功讀回即時溫濕度（`24.9°C / 51.6%`）。

---

### ISSUE-007
- **問題現象**：使用者回饋網頁上的紅外線感應器（PIR, `GPIO 16`）狀態沒有即時變動。
- **根因分析**：
  1. 原先 `pir_task` 採 `100ms` 固定週期輪詢，若感測器產生極短脈衝可能在兩次輪詢間漏計 `trigger_count`。
  2. `pir_task` 觸發推播與 `display_and_broadcast_task` 每 2 秒定時推播同時呼叫 `broadcast_json()`，缺少寫入鎖時可能併發寫入同一 `StreamWriter` 造成封包損毀或斷線。
  3. 開發板重啟後，瀏覽器 WebSocket 可能處於 TCP 半開（half-open）狀態而未觸發 `onclose`，導致畫面停滯。
  4. 硬體端 HC-SR501 模組本身的「延遲時間（Tx）」旋鈕與 2.5 秒封鎖期亦會造成輸出訊號維持高電位數秒不變。
- **修復方案**：
  - **`sensors.py`**：導入 `asyncio.ThreadSafeFlag`，`GPIO 16` 雙緣中斷發生時 `< 1ms` 內直接喚醒 `pir_task`；新增 `_irq_seen_high` 確保捕捉極短脈衝，並於 payload 加入即時 `raw_value`（`0` / `1`）。
  - **`web_server.py`**：於 `WebSocketClient.send_frame()` 加入 `asyncio.Lock()`，確保所有協程推播嚴格序列寫入不碰撞。
  - **`main.py`**：`pir_task` 改用 `wait_for_change()` 並優先執行 `broadcast_json()` 後再刷新 OLED，降低網頁端延遲。
  - **`www/index.html`**：於 PIR 卡片右上角即時顯示 `GPIO 16 · 電位 HIGH (1) / LOW (0)`，偵測 `trigger_count` 遞增亦立即記錄事件，並加入 **7 秒無推播自動重連** 的半開連線守護計時器。
- **驗證結果**：本地 `tests/test_local.py` 全數通過；實機 `ws://192.168.10.30/ws` 穩定推播 `raw_value`、`motion`、`trigger_count`，無任何錯誤或斷線。

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-15 15:07:16] [GPT-6 (Codex) / Codex /root] 發布教材
- **模型/Agent**: GPT-6 (Codex) / Codex /root
- **Prompt 原文**:
  ```text
  檢查資料更新 重新索引後提交上傳
  ```
- **變更摘要**: 整理提交版本，將 Wi-Fi 連線資料改為範例值。
