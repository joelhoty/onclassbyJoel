# NodeMCU-32S IoT × ACR 黑板圖卡

> **最後更新時間**: 2026-12-01 14:01:53 (UTC+8)  
> **使用模型**: GPT-6／內建 imagegen  
> **執行 Agent**: Codex

從 OLED 和手機的顯示結果出發，拆解連線與控制，再用 ACR 的 30°C 提醒任務練習驗收。

[開啟黑板版 HTML 總覽（同頁放大、下載、匯出 PDF）](IoT_ACR_blackboard.html) · [手繪紙本版](IoT_ACR_handdrawn.html)

## IoT 網路與即時控制

原文：[IoT_basic_b02.md](IoT_basic_b02.md)

### 01 · 一筆溫濕度，兩個畫面

![一筆溫濕度，兩個畫面](blackboard/IoT_basic_b02_board_01_sensor_to_screens.png)

**展開作品，對應原文章節 1、5.1–5.5。** 先觀察 OLED 與手機的溫濕度。DHT22 透過 GPIO16 送入板子，由 GPIO21／GPIO22 以 I²C 更新 OLED，手機則透過 Wi-Fi 與 HTTP 取得網頁。板子用 millis() 安排每 2 秒讀取，手機每 5 秒重新請求網頁。

[IoT_basic_b02_board_01_sensor_to_screens.png](blackboard/IoT_basic_b02_board_01_sensor_to_screens.png)

### 02 · 先加入 Wi-Fi，再拿到位址

![先加入 Wi-Fi，再拿到位址](blackboard/IoT_basic_b02_board_02_join_wifi.png)

**拆解連線，對應原文章節 2.1–2.7。** 板子以 STA 身分搜尋 SSID、完成安全驗證，再透過 DHCP 取得位址。NodeMCU-32S 使用 2.4 GHz。第 1、6、11 頻道常用於規劃互不重疊的 20 MHz 頻道。RSSI 越接近 0，訊號越強。

[IoT_basic_b02_board_02_join_wifi.png](blackboard/IoT_basic_b02_board_02_join_wifi.png)

### 03 · 教室內外，資料怎麼走

![教室內外，資料怎麼走](blackboard/IoT_basic_b02_board_03_lan_nat.png)

**拆解連線，對應原文章節 2.7、3.1–3.4。** DHCP 提供 IP、遮罩、閘道與 DNS。以遮罩 255.255.255.0 為例，192.168.1.37 與 192.168.1.52 同屬一個子網路。往外的資料經教室分享器、校內網路與防火牆，NAT 會把對外連線的回應送還原裝置。

[IoT_basic_b02_board_03_lan_nat.png](blackboard/IoT_basic_b02_board_03_lan_nat.png)

### 04 · 瀏覽器先問，板子才答

![瀏覽器先問，板子才答](blackboard/IoT_basic_b02_board_04_http.png)

**拆解連線，對應原文章節 4.1–4.7。** 瀏覽器對板子的 HTTP 80 號埠送出 GET /。板子回應 200 OK 和 HTML。沒有登記的頁面會收到 404。HTTPS 使用 TLS 加密並驗證伺服器身分。

[IoT_basic_b02_board_04_http.png](blackboard/IoT_basic_b02_board_04_http.png)

### 05 · 先載入網頁，再建立 WebSocket

![先載入網頁，再建立 WebSocket](blackboard/IoT_basic_b02_board_05_websocket.png)

**拆解即時控制，對應原文章節 6.1–6.4。** 瀏覽器先透過 HTTP 80 取得 HTML，再對 81 號埠送出 WebSocket 升級請求。板子回應 101 後，兩端可各自發送訊息。板子送 JSON 狀態，手機送 ON／OFF。關閉頁面時可結束 WebSocket 連線。

[IoT_basic_b02_board_05_websocket.png](blackboard/IoT_basic_b02_board_05_websocket.png)

### 06 · 一支手機按下，兩支畫面同步

![一支手機按下，兩支畫面同步](blackboard/IoT_basic_b02_board_06_led_sync.png)

**拆解即時控制，對應原文章節 6.4–6.9。** 手機 A 送 ON 給 NodeMCU-32S，板子點亮 LED，再把 led: 1 廣播給兩支連線中的手機。實作接線是 GPIO32 接 LED 長腳，LED 短腳經 220 Ω 電阻接 GND。

[IoT_basic_b02_board_06_led_sync.png](blackboard/IoT_basic_b02_board_06_led_sync.png)

### 07 · 把故障定位到一段

![把故障定位到一段](blackboard/IoT_basic_b02_board_07_debug_and_extend.png)

**課堂驗收，對應原文章節 7–9。** 網頁打不開時先核對 2.4 GHz、當前 IP 與 HTTP 80。網頁可開但狀態不更新時，確認 WebSocket 81。板子收到指令而燈沒亮時，再檢查 GPIO32、極性與電阻。延伸可以練習 mDNS、/data JSON 或 MQTT。

[IoT_basic_b02_board_07_debug_and_extend.png](blackboard/IoT_basic_b02_board_07_debug_and_extend.png)

## ACR 實作與回查

原文：[ACR_b02.md](../ACR_b02.md)

### 01 · 從 OLED 任務走一輪 ACR

![從 OLED 任務走一輪 ACR](blackboard/ACR_b02_board_01_task_and_cycle.png)

**從任務起步，對應原文章節 1–2。** 任務是保留溫度顯示與序列輸出，在有效溫度達 30°C 時加上提醒。每輪先交代任務和驗收方式，再依 A 驗證、C 改寫、R 回查的順序完成，最後記錄結果。

[ACR_b02_board_01_task_and_cycle.png](blackboard/ACR_b02_board_01_task_and_cycle.png)

### 02 · 先測元件，再整合

![先測元件，再整合](blackboard/ACR_b02_board_02_baseline.png)

**執行一輪，對應原文章節 3.A。** 核對板型、接線、供電、程式庫與基礎版本，斷電接線。分別確認感測器能印出讀值、OLED 能顯示固定文字。兩項各自通過後再整合，保存基礎程式與輸出。

[ACR_b02_board_02_baseline.png](blackboard/ACR_b02_board_02_baseline.png)

### 03 · 同一組測值，看出門檻差異

![同一組測值，看出門檻差異](blackboard/ACR_b02_board_03_boundary_tests.png)

**執行一輪，對應原文章節 3.C、4。** Coding 先用固定輸入驗收 ≥ 30°C，檢查 29、30、31°C 依序為關、開、開。Review 若確認需求改為只有超過 30°C 才提醒，可選做修改，重測時只有 30°C 變成關閉。測完恢復感測器輸入並確認原功能。

[ACR_b02_board_03_boundary_tests.png](blackboard/ACR_b02_board_03_boundary_tests.png)

### 04 · 從畫面往上、往下追

![從畫面往上、往下追](blackboard/ACR_b02_board_04_review_up_down.png)

**執行一輪，對應原文章節 3.R。** 看到 OLED 顯示 30°C 與提醒時，往下追讀值、變數、判斷與顯示，確認 ≥ 如何處理 30°C。往上查感測時機、螢幕更新與讀取失敗時的畫面。對照程式位置和一筆實測結果。

[ACR_b02_board_04_review_up_down.png](blackboard/ACR_b02_board_04_review_up_down.png)

### 05 · 用實測證據決定下一輪

![用實測證據決定下一輪](blackboard/ACR_b02_board_05_evidence.png)

**課堂驗收，對應原文章節 4–7。** 元件沒反應就回 A 重測，新功能未通過就回 C 比對成功版本，結果能跑卻說不清楚就從 R 的一筆輸出追程式。記下版本、預測、實測和自己的解釋。選做改善時每次只改一項，用同一組輸入重測。

[ACR_b02_board_05_evidence.png](blackboard/ACR_b02_board_05_evidence.png)

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-01 14:01:53] Codex／GPT-6 變更紀錄

- **模型/Agent**: GPT-6 / Codex
- **Prompt 原文**:

```text
將圖片以黑板手寫的風格，在製作一個版本，內容及結構與順序可以調整
```

```text
加入script,點選圖片可放大，不需要像第一版需要上一頁
```

- **變更摘要**: 重排 IoT 與 ACR 的教學順序，製作 12 張粉筆黑板 PNG，建立可在同頁放大、切換、下載和匯出 PDF 的圖卡總覽。

<details>
<summary>圖像生成提示詞（內建 imagegen）</summary>

```text
所有圖卡共用前綴（在前綴與單圖規格之間加一個空格）
Use case: scientific-educational. Draw one landscape 16:9 blackboard teaching card for a Taiwan high-school classroom. Entire canvas is a straight-on, edge-to-edge matte dark green slate blackboard (near #142824). Subtle chalk dust, generous safe margins, actual dry chalk texture in all strokes, handwritten Traditional Chinese Taiwan characters and Latin labels. Use crisp ivory white for most lettering and lines, sparing pastel yellow and pale aqua for technical highlights, muted salmon only for errors. Large and highly legible handwriting, enough contrast for projection. Open classroom diagram, freehand layout, no thick colored fill behind text, no desk, frame, people, signatures, page number or photo props. Follow exact text and arrows.

IoT_basic_b02_board_01_sensor_to_screens.png
Title 「一筆溫濕度，兩個畫面」. Left sketch white DHT22 sensor labeled 「DHT22」. Single right arrow 「GPIO16」 goes from the sensor to centered ESP32 board labeled 「NodeMCU-32S」. From board, separate upper rightward arrow 「I²C · GPIO21 / GPIO22」 ends at 「OLED」 doodle, with display 「25.3°C」「60.1%」. Lower connector with arrowheads at BOTH ends 「Wi-Fi / HTTP」 joins board to phone, labeled 「手機瀏覽器」. Below sensor note 「每 2 秒讀取」 and below phone note 「每 5 秒重新整理」. Use no other text or arrows.

IoT_basic_b02_board_02_join_wifi.png
Title 「先加入 Wi-Fi，再拿到位址」. Main central sequence with exactly 3 large clearly spaced chalk boxes joined by right-pointing arrows: 「尋找 SSID」 → 「安全驗證」 → 「DHCP 分配 IP」. At top left a small ESP32 sketch caption 「STA」, at top right a small antenna router caption 「AP」. Across bottom draw three independent chalk notes 「2.4 GHz ✓」 with tiny channel tags 「1」「6」「11」 as separated squares, 「RSSI：−52 dBm」 with signal bars, and 「WPA2 / WPA3」 with a lock. No radio curve graphs, no extra arrows and no redundant labels.

IoT_basic_b02_board_03_lan_nat.png
Title 「教室內外，資料怎麼走」. Draw a clear network topology centered on board. In left dashed enclosure 「教室 LAN」 place two endpoints on separate rows, ESP32 labeled 「192.168.1.37」 and smartphone labeled 「192.168.1.52」. Both lines join one Wi-Fi router with chalk label 「閘道 192.168.1.1」 and sublabel 「AP · DHCP · NAT」. Then one connected rightward chain from router to 「校內網路」 → 「防火牆」 → 「Internet」 with school, bricks and cloud. A single footnote 「遮罩 255.255.255.0」 aligned under left enclosure. Neither endpoint is a tablet. Render all addresses literally.

IoT_basic_b02_board_04_http.png
Title 「瀏覽器先問，板子才答」. Two large endpoint chalk doodles, left 「瀏覽器」 laptop, right 「NodeMCU-32S」 board. Exactly two horizontal arrows clearly separated. Upper arrow points from laptop LEFT to board RIGHT, verbatim label 「GET / · HTTP 80」. Lower arrow points from board RIGHT to laptop LEFT, verbatim label 「200 OK + HTML」. Under this draw two separate little side notes 「404：找不到頁面」 and 「HTTPS：TLS 加密與身分驗證」. Use two arrowheads total, avoid decorative arrows and extra text. Leave broad negative space around the chalk markings.

IoT_basic_b02_board_05_websocket.png
Title 「先載入網頁，再建立 WebSocket」. Simple two-lifeline sequence diagram LEFT participant 「瀏覽器」 and RIGHT participant 「NodeMCU-32S」. Five horizontal messages top to bottom. Arrow #1 points LEFT from board to browser with exact label 「HTTP 80：送出 HTML」. Arrow #2 points RIGHT with exact label 「WebSocket 81：Upgrade」. Arrow #3 points LEFT with exact label 「101 Switching Protocols」. Arrow #4 points LEFT with label 「JSON 溫濕度與燈況」. Arrow #5 points RIGHT with label 「ON / OFF」. Yellow chalk for arrows 2 and 3, pale aqua for arrows 4 and 5. Low-key footer 「關閉頁面可結束連線」. Every line has exactly ONE clear arrowhead. No arrowheads pointing up or down, no extra copy.

IoT_basic_b02_board_06_led_sync.png
Title 「一支手機按下，兩支畫面同步」. Main chalk drawing: left endpoint 「手機 A」, middle 「NodeMCU-32S」, right 「手機 B」. On the left half draw an upper arrow pointing RIGHT from A to board with 「ON」, and a lower arrow pointing LEFT from board to A with 「led: 1」. On right half draw one arrow pointing RIGHT from board to B with 「led: 1」. No arrow touches both phones. Bottom, separate by a horizontal chalk line, put a text-only ordered wiring checklist in exact form 「GPIO32 → LED 長腳 / 短腳 → 220 Ω → GND」; within checklist the LED long/short form identifies a single component, no drawn circuit or realistic loose wires. Three arrowheads in top region. Small chalk yellow glow beside center board.

IoT_basic_b02_board_07_debug_and_extend.png
Title 「把故障定位到一段」. Main chalk board left three numbered short lines with no decision branches, exact text 「1　連不上：Wi-Fi / IP」「2　不更新：WebSocket 81」「3　燈不亮：指令 / GPIO32」. Small antenna, message and bulb doodles, one per line. On right separated by chalk Rule put title 「再試一步」 with three clearly spaced lines 「mDNS：名稱」「/data：JSON」「MQTT：資料上傳」. Use white sentence strokes and aqua key labels. No fabricated error messages or extra text.

ACR_b02_board_01_task_and_cycle.png
Title 「從 OLED 任務走一輪 ACR」. Upper left chalk sketch tiny OLED with exact rendered screen 「30°C」 and 「高溫提醒」. Large text next to it 「有效溫度 ≥ 30°C」, underlined with yellow chalk. Across bottom exactly four boxes in straight left-to-right sequence: 「A · 核對起點」 → 「C · 實測功能」 → 「R · 回查原因」 → 「記錄證據」. Three clean right-pointing arrows. No optional branch on this card, no decorative copy. Important typography exact mathematical sign ≥.

ACR_b02_board_02_baseline.png
Title 「A｜先測元件，再整合」. Left small checklist on slate, exact labels 「板型、接線、版本」 and 「斷電接線」. Center shows two independent wide rows clearly separated with a clean single arrow symbol inside each as text: 「感測器 → 序列讀值」 and 「OLED → 固定文字」. Depict a generic three pin DHT sensor and small OLED beside their rows. Right side joined into one simple item 「兩項通過再整合」 and below 「保存基礎版本」. If you sketch microcontroller, only ESP32 dev board with two parallel pin rows and small USB, no Arduino Uno. No additional text.

ACR_b02_board_03_boundary_tests.png
Title 「C｜同一組測值，看出門檻差異」. Draw a very large chalk table with exactly THREE columns and FOUR rows. Write exact literals, row 1 「輸入」 | 「初版 ≥ 30°C」 | 「選做 > 30°C」; row 2 「29°C」 | 「關」 | 「關」; row 3 「30°C」 | 「開」 | 「關」; row 4 「31°C」 | 「開」 | 「開」. Use a thin yellow chalk underline ONLY in the 30°C row and keep the mathematical comparison signs very distinct. Footer 「測完恢復感測器輸入」. Use real imperfect chalk handwriting but absolutely correct truth table. No icons inside the table and no extra arrows.

ACR_b02_board_04_review_up_down.png
Title 「R｜從畫面往上、往下追」. In vertical stack centered on chalkboard. Middle illustrated OLED with exactly 「30°C」 and 「高溫提醒」. From its top ONE arrow points up to upper cluster 「往上：理解系統」 with short note 「何時更新？讀取失敗怎麼辦？」. From its bottom ONE arrow points down to lower cluster 「往下：追蹤程式」 with exact chain 「讀值 → 變數 → if → 顯示」. Cream main text, yellow system note, aqua code chain. Use broad spacing and no other connectors.

ACR_b02_board_05_evidence.png
Title 「用實測證據決定下一輪」. A simple two-column chalk note. LEFT column heading 「卡住時」 and three aligned items exactly 「A：重測元件」「C：比對成功版本」「R：從輸出追程式」. RIGHT column heading 「本輪留下」 and three aligned items exactly 「版本、預測、實測」「自己的解釋」「一個待驗證問題」. Add a crisp bottom underline and a single separate line 「選做：只改一項 → 重測 → 記錄」. Minimal tick marks, no other words, no photo objects, all lettering safely inside the frame.
```

</details>
