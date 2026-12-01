# NodeMCU-32S IoT × ACR 手繪圖卡

> **最後更新時間**: 2026-12-01 10:13:31 (UTC+8)  
> **使用模型**: GPT-6／內建 imagegen  
> **執行 Agent**: Codex

兩組圖卡各自依原文章節排序，檔名採用「原檔名_兩位序號_概念.png」。 [開啟 HTML 圖卡總覽](IoT_ACR_handdrawn.html)

## IoT 網路基礎

原文：[IoT_basic_b02.md](IoT_basic_b02.md)

### 01 · IoT 五階段學習路線

![IoT 五階段學習路線](handdrawn/IoT_basic_b02_01_iot_roadmap.png)

**對應章節：** 1。從讓板子加入教室 Wi-Fi 開始，依序走到網頁、溫濕度顯示，以及 WebSocket 即時更新與控制。

[IoT_basic_b02_01_iot_roadmap.png](handdrawn/IoT_basic_b02_01_iot_roadmap.png)

### 02 · Wi-Fi 加入順序

![Wi-Fi 加入順序](handdrawn/IoT_basic_b02_02_wifi_join.png)

**對應章節：** 2.2。板子先找到指定 SSID，完成安全驗證，再向 DHCP 取得 IP 位址。圖中的第 6 頻道與 192.168.1.37 是教材示例。

[IoT_basic_b02_02_wifi_join.png](handdrawn/IoT_basic_b02_02_wifi_join.png)

### 03 · 無線電波、頻道與加密

![無線電波、頻道與加密](handdrawn/IoT_basic_b02_03_wifi_radio_security.png)

**對應章節：** 2.3–2.6。AP 提供無線網路，板子以 STA 身分加入。RSSI 越接近 0，接收訊號越強。NodeMCU-32S 使用 2.4 GHz，1、6、11 是教材示範的常用頻道。連線需核對板卡與 AP 支援的 WPA2／WPA3 設定。

[IoT_basic_b02_03_wifi_radio_security.png](handdrawn/IoT_basic_b02_03_wifi_radio_security.png)

### 04 · DHCP 與子網路判斷

![DHCP 與子網路判斷](handdrawn/IoT_basic_b02_04_dhcp_subnet.png)

**對應章節：** 2.7。DHCP 依序進行 Discover、Offer、Request、ACK，交付 IP 與遮罩等設定。以 192.168.1.37 和遮罩 255.255.255.0 為例，192.168.1.52 在同一子網路，192.168.2.37 需經閘道轉送。DNS 可將網域名稱查成 IP 位址。

[IoT_basic_b02_04_dhcp_subnet.png](handdrawn/IoT_basic_b02_04_dhcp_subnet.png)

### 05 · 教室網路、NAT 與防火牆

![教室網路、NAT 與防火牆](handdrawn/IoT_basic_b02_05_classroom_nat.png)

**對應章節：** 3.1–3.4。教室裝置接到同一台無線分享器。往外依序經過校內網路與學校防火牆。NAT 會記錄裝置發起的對外連線，並依記錄將回應送回原裝置。

[IoT_basic_b02_05_classroom_nat.png](handdrawn/IoT_basic_b02_05_classroom_nat.png)

### 06 · 瀏覽器、HTTP 交換與 HTTPS

![瀏覽器、HTTP 交換與 HTTPS](handdrawn/IoT_basic_b02_06_http_exchange.png)

**對應章節：** 4.2–4.7。瀏覽器向板子的 80 號埠送出 GET /，板子回應 200 OK 和 HTML。請求未登記的頁面會收到 404。HTTPS 透過 TLS 加密傳輸並驗證伺服器身分。

[IoT_basic_b02_06_http_exchange.png](handdrawn/IoT_basic_b02_06_http_exchange.png)

### 07 · DHT22 到 OLED 與網頁

![DHT22 到 OLED 與網頁](handdrawn/IoT_basic_b02_07_http_oled_dht22.png)

**對應章節：** 5.1–5.5。GPIO16 讀取 DHT22，GPIO21／GPIO22 透過 I²C 更新 OLED。板子用 millis() 每 2 秒安排量測，同時處理 HTTP 請求。手機每 5 秒重新請求整頁。

[IoT_basic_b02_07_http_oled_dht22.png](handdrawn/IoT_basic_b02_07_http_oled_dht22.png)

### 08 · WebSocket 握手、雙向傳輸與關閉

![WebSocket 握手、雙向傳輸與關閉](handdrawn/IoT_basic_b02_08_websocket_lifecycle.png)

**對應章節：** 6.1–6.3。瀏覽器先送出 HTTP Upgrade，板子以 101 Switching Protocols 回應。連線建立後，板子可主動送溫濕度和 LED 狀態，瀏覽器可送 ON／OFF。任一端都可結束連線。

[IoT_basic_b02_08_websocket_lifecycle.png](handdrawn/IoT_basic_b02_08_websocket_lifecycle.png)

### 09 · 雙埠架構與 LED 接線

![雙埠架構與 LED 接線](handdrawn/IoT_basic_b02_09_websocket_hardware.png)

**對應章節：** 6.4–6.6。80 號埠送出 HTML，81 號埠維持雙向 WebSocket。板子送出 JSON 狀態，手機送出 ON／OFF 指令。LED 長腳接 GPIO32，短腳經 220 Ω 電阻接 GND。

[IoT_basic_b02_09_websocket_hardware.png](handdrawn/IoT_basic_b02_09_websocket_hardware.png)

### 10 · 兩支手機同步 LED 狀態

![兩支手機同步 LED 狀態](handdrawn/IoT_basic_b02_10_two_phone_sync.png)

**對應章節：** 6.7–6.9。手機 A 送 ON 給板子，板子點亮 LED，再向兩支已連線的手機廣播同一份狀態。瀏覽器只更新相關欄位。

[IoT_basic_b02_10_two_phone_sync.png](handdrawn/IoT_basic_b02_10_two_phone_sync.png)

### 11 · 排查與延伸應用

![排查與延伸應用](handdrawn/IoT_basic_b02_11_diagnostics_extensions.png)

**對應章節：** 7–9。排查時依序確認 2.4 GHz Wi-Fi、當前 IP、HTTP、WebSocket 與 LED 接線。延伸可用 mDNS 找板子、設置 /data 供程式讀取 JSON，或由板子透過 MQTT 主動送資料。

[IoT_basic_b02_11_diagnostics_extensions.png](handdrawn/IoT_basic_b02_11_diagnostics_extensions.png)

## ACR 實作學習

原文：[ACR_b02.md](../ACR_b02.md)

### 01 · OLED 30°C 提醒任務

![OLED 30°C 提醒任務](handdrawn/ACR_b02_01_oled_challenge.png)

**對應章節：** 1。在能正常顯示溫度的基礎上，讓 OLED 在有效讀值達 30°C 時顯示提醒，並用序列監控核對實際讀值。

[ACR_b02_01_oled_challenge.png](handdrawn/ACR_b02_01_oled_challenge.png)

### 02 · ACR 主循環與選做分支

![ACR 主循環與選做分支](handdrawn/ACR_b02_02_acr_cycle.png)

**對應章節：** 2。指導者先交代任務與驗收方式。每輪依序進行 Agents、Coding、Review，再留下紀錄。選做路線從 Review 回到 Coding 再改一項，重測後同樣留下紀錄。

[ACR_b02_02_acr_cycle.png](handdrawn/ACR_b02_02_acr_cycle.png)

### 03 · Agents 驗證可用起點

![Agents 驗證可用起點](handdrawn/ACR_b02_03_verify_baseline.png)

**對應章節：** 3 · A。核對板型、接線與程式版本。先確認感測器能在序列監控輸出讀值，再確認 OLED 能顯示固定文字，兩項各自通過後整合並保留基礎版本。

[ACR_b02_03_verify_baseline.png](handdrawn/ACR_b02_03_verify_baseline.png)

### 04 · Coding 門檻與固定輸入測試

![Coding 門檻與固定輸入測試](handdrawn/ACR_b02_04_threshold_test.png)

**對應章節：** 3 · C。用 29、30、31°C 驗收 ≥ 30°C 的提醒條件，預期依序為關、開、開。測完固定輸入後恢復感測器，再確認原來的顯示和序列輸出。

[ACR_b02_04_threshold_test.png](handdrawn/ACR_b02_04_threshold_test.png)

### 05 · Review 從 OLED 往上與往下

![Review 從 OLED 往上與往下](handdrawn/ACR_b02_05_review_up_down.png)

**對應章節：** 3 · R。以 OLED 的 30°C 提醒為觀察點。往下追讀值、變數、判斷與顯示。往上查讀取時機、程式庫、硬體與失敗時的畫面。

[ACR_b02_05_review_up_down.png](handdrawn/ACR_b02_05_review_up_down.png)

### 06 · 選做改寫與門檻重測

![選做改寫與門檻重測](handdrawn/ACR_b02_06_retest_boundary.png)

**對應章節：** 4。把提醒條件從 ≥ 30°C 改成 > 30°C，以同一組 29、30、31°C 重測。只有 30°C 的提醒會從開變關。

[ACR_b02_06_retest_boundary.png](handdrawn/ACR_b02_06_retest_boundary.png)

### 07 · 卡關回查、學習證據與下一輪

![卡關回查、學習證據與下一輪](handdrawn/ACR_b02_07_evidence_next_round.png)

**對應章節：** 5–7。元件沒反應就回 A 重測。新功能失效就回 C 比較上一個成功版本。R 階段從一筆可見輸出追程式。每輪留下實測、自己的解釋及下一個待驗證的問題。

[ACR_b02_07_evidence_next_round.png](handdrawn/ACR_b02_07_evidence_next_round.png)

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-01 10:03:21] Codex／GPT-6 變更紀錄

- **模型/Agent**: GPT-6 / Codex
- **Prompt 原文**:

```text
'D:\CLASS_NOTE\ec\IOT\IoT_basic_b02.md' 'D:\CLASS_NOTE\ec\IOT\ACR_b02.md' 將這兩份內容中的圖形與重要概念，以手寫、手繪的風格處理成圖片,並根據概念編輯順序與檔名
```

- **變更摘要**: 依兩份教材原文順序製作 18 張手繪 PNG，加入章節對照、圖說與可列印圖卡總覽。

<details>
<summary>圖像生成提示詞（內建 imagegen）</summary>

```text
IoT_basic_b02_01_iot_roadmap.png
Use case: scientific-educational. Create one standalone landscape classroom sketchnote image from a Taiwanese high school IoT lesson. Straight-on edge-to-edge scan of cream notebook paper with extremely faint dot grid, dark navy handwritten brush pen, mustard and muted teal highlighter, organic ink doodles and handwritten Traditional Chinese. Polished and highly legible, no objects outside the paper. Exact heading: 「NodeMCU-32S 的 IoT 學習路線」. In the center, draw five spacious step boxes in one left-to-right chain with four arrows flowing right; above/below each box draw a tiny clear appropriate doodle: radio, network router, browser, thermometer and humidity drop, lit LED with bidirectional signal. The exact five labels in order: 「連上 Wi-Fi」 → 「看懂教室網路」 → 「開一個網頁」 → 「顯示溫濕度」 → 「即時更新與控制」. Small numerals 1 through 5 within their matching box or tab. No other text, no substituted simplified characters, no cropping. Keep plenty of whitespace and large lettering.

其餘圖卡共用前綴（在前綴與單圖規格之間加一個空格）
Use case: scientific-educational. One independent landscape sketchnote for a Taiwan secondary school lesson. Flat overhead clean scan, warm off-white notebook paper with very faint light gray dot grid, navy hand-drawn brush-pen outlines, teal and mustard highlighter, small meaningful illustrated icons, clear generous margins and spacing, highly legible handwritten Traditional Chinese in Taiwan forms. Clean penmanship, all labels large and dark, no extraneous copy or mockup background. Keep technical notation and arrow directions exact. Use only specified labels and relevant drawings.

IoT_basic_b02_02_wifi_join.png
Title 「板子怎麼連上 Wi-Fi？」. Clear two-column top-to-bottom sequence diagram. Left participant 「NodeMCU-32S」 with board doodle, right participant 「教室 AP」 with router doodle. Six horizontal arrows must alternate right,left,right,left,right,left, in this exact order and with their own labels: right 「搜尋 SSID」, left 「第 6 頻道」, right 「安全驗證」, left 「允許加入」, right 「要求 IP 位址」, left 「192.168.1.37」. Group arrows 1–2, 3–4, 5–6 loosely into three steps with pale background highlights. Avoid any other arrows.

IoT_basic_b02_03_wifi_radio_security.png
Title 「Wi-Fi 的訊號與安全」. Make three panels. Panel one draws an access point and ESP32 sending radio waves, label the router 「AP」 and board 「STA」, with small clear tags 「SSID：網路名稱」 and 「RSSI：訊號強度」, plus 「−52 dBm」. Panel two has two clearly contrasted tiles 「2.4 GHz ✓」 and 「5 GHz ×」 for this board, three separated radio humps marked 「1」「6」「11」 under 2.4 GHz, and small label 「802.11 b/g/n」. Panel three draws a lock for 「WPA2 / WPA3」 and crossed broken lock for 「WEP」. No added text.

IoT_basic_b02_04_dhcp_subnet.png
Title 「DHCP 與子網路」. Two clear large panels. Left shows small 4-step horizontal or vertical flow 「Discover」 → 「Offer」 → 「Request」 → 「ACK」, with a card titled 「網路設定」 under it containing exactly 「IP：192.168.1.37」「遮罩：255.255.255.0」「閘道：192.168.1.1」「DNS：192.168.1.1」. Right shows two short comparison rows with thin highlights, exact addresses 「192.168.1.52」 labeled 「同一網路」 and 「192.168.2.37」 labeled 「不同網路」. Highlight the first three octets in both addresses and only the last octet in thin regular dark ink. No extra IP addresses.

IoT_basic_b02_05_classroom_nat.png
Title 「從教室到網際網路」. Draw exactly this shared network topology with clearly separated elements. In a dotted enclosure 「教室 LAN」 draw three small endpoints each on its own line subtly connecting to one router: 「我的板子」 with 「192.168.1.37」, 「手機」 with 「192.168.1.52」, 「同學的板子」 with 「192.168.1.41」. Router icon labeled 「192.168.1.1」 and 「AP / DHCP / Router / NAT」. From router draw rightward progression 「校內網路」 → 「防火牆」 → 「Internet」 illustrated with school, brick wall, cloud icons. A compact footer only if room: 「多個私有位址共用對外位址」. No crossed arrows or visually ambiguous connector junctions.

IoT_basic_b02_06_http_exchange.png
Title 「瀏覽器怎麼拿到網頁？」. Two endpoint doodles and labels 「瀏覽器 Client」 on left, 「NodeMCU-32S Server」 on right. Small handwritten address on browser 「http://192.168.1.37」. In middle exactly two large parallel separated arrows: browser to board with label 「GET / · Port 80」, board to browser with label 「200 OK + HTML」. Place 「handleRoot()」 near the board in an annotation. Three compact footer tags 「404 找不到」, 「HTTP：明文」, 「HTTPS：TLS 加密與身分驗證」. Above or below the two arrows draw a small webpage thumbnail with no filler text. No arrow from board to browser for GET.

IoT_basic_b02_07_http_oled_dht22.png
Title 「一筆溫濕度，兩個畫面」. Diagram with DHT22 sensor drawn at left, board in middle, one OLED and one smartphone to the right on separate rows. DHT22 connects to board with a single arrow pointing right labeled 「GPIO16」, plus time note 「millis() 每 2 秒讀取」. Board connects to OLED by a right arrow with text 「I²C：GPIO21 / GPIO22」. OLED label 「IP 與溫濕度」. Board and smartphone connected by a clear bidirectional line with arrowheads at both ends, labeled 「Wi-Fi / HTTP」. Smartphone label 「每 5 秒重新整理」. Give the OLED and phone tiny, very readable sketch screen digits 「25.3°C」「60.1%」 if space. No crossed connections.

IoT_basic_b02_08_websocket_lifecycle.png
Title 「WebSocket 連線的三階段」. Sequence diagram with 「瀏覽器」 lifeline on the LEFT and 「NodeMCU-32S」 lifeline on the RIGHT, vertical, corresponding role labels just once. Three bands top to bottom. Band 「1 握手」: a rightward arrow 「GET / · Upgrade: websocket」 and leftward arrow 「101 Switching Protocols」. Band 「2 雙向傳輸」: a leftward arrow 「溫濕度與 LED 狀態」 and a rightward arrow 「ON / OFF」. Band 「3 關閉」: one rightward arrow 「關閉連線」. Keep all five arrowheads clearly visible and unambiguous. Pale contrasting washes for the bands. No additional arrows or text.

IoT_basic_b02_09_websocket_hardware.png
Title 「即時更新與 LED 控制」. In main panel show 「DHT22」 with arrow to 「NodeMCU-32S」 labeled 「GPIO16」. Board directly points to 「OLED」 with a clear separate arrow. Board and 「手機瀏覽器」 are linked by two distinct horizontal lines: one right-pointing arrow 「80 · HTTP / HTML」, one arrow with heads at BOTH ends 「81 · WebSocket」. Beside phone small tags 「JSON」 and 「ON / OFF」. In a separate bottom inset draw an unambiguous horizontal wiring schematic: from terminal 「GPIO32」, through diode LED symbol (anode on the left, cathode bar on the right), then through zigzag resistor 「220 Ω」, then to terminal 「GND」. Put a small label 「LED」 above the symbol. Keep schematic isolated from main diagram and do not draw unconnected parts or invent more wiring.

IoT_basic_b02_10_two_phone_sync.png
Title 「一支手機按下，兩支同步」. Three columns with clear digital doodles left 「手機 A」, center 「NodeMCU-32S」, right 「手機 B」. Exactly three arrows separated vertically with clear tips. The first arrow is from A on the LEFT to the board in CENTER, pointing RIGHT, labeled 「ON」. Near the center show small lit LED with callout 「setLed(true)」. The second arrow goes from board in CENTER to A on LEFT, pointing LEFT, label 「led: 1」. The third arrow goes from board in CENTER to B on RIGHT, pointing RIGHT, label 「led: 1」. Bottom small callout 「broadcastTXT()」. No arrow between phone A and B. No other text.

IoT_basic_b02_11_diagnostics_extensions.png
Title 「從排查到延伸」. Two neat panels with large legible handwriting. Left panel title 「排查順序」. A short numbered step ladder connects 「2.4 GHz Wi-Fi」 → 「確認 IP 與 HTTP :80」 → 「確認 WebSocket :81」 → 「檢查 GPIO32 與 LED」. Right panel title 「下一步」. Exactly three sketched cards with labels 「mDNS：用名稱找板子」, 「/data：提供 JSON」, 「MQTT：送資料到伺服器」. Draw tiny router, address tag, speech bubble, and light for left; name label, curly braces, and cloud broker for right. No code snippets or other text.

ACR_b02_01_oled_challenge.png
Title 「先跑一次 OLED 溫度顯示」. Draw a simply illustrated sensor pointing into a NodeMCU-32S board; two direct visible outputs, an OLED and a serial monitor. Label each small image exactly 「感測器」「NodeMCU-32S」「OLED」「序列監控」. On the OLED prominently put two lines 「30°C」「高溫提醒」. Serial monitor shows only 「30°C」. Bottom colorful note 「有效溫度 ≥ 30°C 時提醒」. Avoid second unrelated threshold or extra code. Make it look like a sketch students can quickly understand.

ACR_b02_02_acr_cycle.png
Title 「每輪怎麼走 ACR」. A five-node simple solid-arrow line left to right with exact labels 「交代任務」「A · Agents」「C · Coding」「R · Review」「記錄結果」. Top of main line has ONLY one looping return arrow from last node 「記錄結果」 to first node 「交代任務」 with arrowhead pointing into first node and label 「下一輪」. Bottom has one distinct optional mustard DASHED branch from node 「R · Review」 down into 「再改一項」, dashed arrow then continues into 「重測與檢視」, then dashed arrow up to 「記錄結果」. Label branch 「選做」. Large clean outlines. Make both paths and ends clear, no other connectors. Leave ample text space.

ACR_b02_03_verify_baseline.png
Title 「A · Agents：先驗證起點」. Draw three horizontal stages. Left a checklist with exact phrases 「核對板型、接線、版本」 and 「斷電接線」. Middle has two distinct rows with separate doodles and exact labels 「感測器 → 序列讀值」 and 「OLED → 固定文字」. Right shows a joined result with phrase 「兩項都通過再整合」 and a saved folder caption 「保存基礎程式與輸出」. Make middle two rows visually distinct and route into same result, no alternate branched failure paths. Include Arduino-style board illustration only as simple sketch.

ACR_b02_04_threshold_test.png
Title 「C · Coding：用三個值驗收」. Three illustrated OLED tiles in a single row showing exactly 「29°C」「30°C」「31°C」 above each tile. Exact status row respectively 「關閉」「開啟」「開啟」, with only tiles 30°C and 31°C bearing a warm warning icon. Header callout 「有效溫度 ≥ 30°C」. Footer callout 「先預測 → 固定輸入 → 恢復感測器」. Preserve three exact values and mapping. No extra digits or formula.

ACR_b02_05_review_up_down.png
Title 「R · Review：從畫面往上與往下」. Strong central focal point: a sketch of one OLED display, two lines on screen 「30°C」「高溫提醒」. Above it place an upward arrow (tip above OLED) to box 「往上理解系統」 with exact questions 「何時讀取？何時更新？」 and 「讀取失敗時，顯示什麼？」. Below OLED place a downward arrow (tip below OLED) to box 「往下讀程式」 with a mini four-part flow 「讀值 → 變數 → if → 顯示」. Small chip and thermometer doodles near top, small {} doodle near bottom. No other directions or arrows.

ACR_b02_06_retest_boundary.png
Title 「只改一個條件，再用同一組值重測」. A very large handwritten 3-column comparison table with EXACT text per cell, exactly four rows (including header). Row 1 「輸入」「原版 ≥ 30°C」「改版 > 30°C」. Row 2 「29°C」「關」「關」. Row 3 「30°C」「開」「關」. Row 4 「31°C」「開」「開」. Light yellow highlight only behind the entire 30°C row. Highlight original and changed comparison symbols carefully, spacing before 30. Footer phrase 「只有 30°C 的結果改變」. Little hand-drawn pencil above table. Do not add any checkmarks that suggest a different status.

ACR_b02_07_evidence_next_round.png
Title 「卡住時回到證據」. Two clear compact sketched notebook columns. Left heading 「先回查」 then three items exactly 「A：重測單一元件」「C：重跑上一個成功版本」「R：從可見輸出追程式」. Right heading 「本輪留下」 with exactly three items 「一筆實測：版本、預測、結果」「一段自己的解釋」「一個待驗證的下一步」. Bottom one small muted teal card 「下一輪：先驗證新條件」. Draw only small meaningful icons of checklist, terminal, open notebook, pencil. Keep spacing as a clean student review sheet.

IoT_basic_b02_03_wifi_radio_security.png｜局部修正提示詞
Use case: scientific-educational. Edit the supplied reference image, a Traditional Chinese hand-drawn Wi-Fi card. Change only the three teal frequency curves under channel numbers 1, 6 and 11 in the middle panel: make them narrower, with fully separated outlines and visibly empty cream spaces between all three curves. Each hump meets the same horizontal baseline at both ends, but the humps never touch, cross, or overlap. Keep each curve centered under its number, keep the three small arrows and existing baseline. Preserve the existing canvas ratio, cream paper, paper grid, panel positions, lettering, labels and every visual outside those curves exactly as provided.

IoT_basic_b02_05_classroom_nat.png｜局部修正提示詞
Use case: scientific-educational. Make a precise correction to the supplied Traditional Chinese hand-drawn classroom network topology. Inside the left dotted 「教室 LAN」 enclosure, replace only the top and bottom TABLET and stylus doodles (to the left of 「我的板子」 and 「同學的板子」) with two small, equally sized, dark blue ESP32 NodeMCU-32S microcontroller circuit board doodles with tiny pin contacts, a single chip and little USB socket. Those two endpoints are microcontroller boards. Keep the middle smartphone exactly the same. Preserve all positions, arrows, Chinese handwriting, labels, IP addresses, networking elements, colors and the full image dimensions. No new text.

ACR_b02_03_verify_baseline.png｜局部修正提示詞
Use case: scientific-educational. Precise correction to the attached handwritten A · Agents classroom note. Replace ONLY the blue Arduino UNO picture in the bottom of the LEFT panel with a navy compact ESP32 NodeMCU-32S circuit board doodle. Typical small rectangular board of ratio about 2:1, pin rows on the two long edges, a single silver chip marked ESP32, and a small silver USB socket at a short edge. Make it unmistakably an ESP32 dev board and remove the Arduino word and infinity logo. Keep the image size, cream dot grid, all other icons, exact Traditional Chinese text, callouts, panels, arrows and design unchanged.
```

</details>

### 🔹 [2026-12-01 10:13:31] Codex／GPT-6 變更紀錄

- **模型/Agent**: GPT-6 / Codex
- **Prompt 原文**:

```text
git commit and push
```

- **變更摘要**: 將 ACR 原文連結指向儲存庫既有的 `ec/ACR_b02.md`，使圖卡總覽發布後可連回教材。
