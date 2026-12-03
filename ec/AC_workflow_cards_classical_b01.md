# NodeMCU-32S × AI Agent｜古典藝術圖卡

> **最後更新時間**: 2026-12-03 12:55:55 (UTC+8)
> **使用模型**: GPT-6 (Codex)
> **執行 Agent**: Codex /root

從 OLED 顯示 hello 到 WebSocket 即時監測，用 15 張古典畫風插圖走完專題。

原始教材為 `AC_workflow_1_b04.md`。[開啟 HTML 圖卡](AC_workflow_cards_classical_b01.html)，點選插圖即可放大，也能查看原圖與匯出 PDF。

## 先看全貌（01–04）

從 OLED 上的一行字，看到整個專題的終點與準備工作。

### 01｜從 hello 到即時監測網頁

![透視長桌上依序排列 OLED、白色感測器、開發板與平板。](AC_workflow_cards_classical_b01_assets/card-01.webp)

**畫風**　文藝復興透視畫

每輪新增一項可以實測的功能，讓同一套硬體逐步成為監測系統。

OLED 顯示 hello → 讀取溫溼度 → Wi-Fi 取得 IP → 開啟監測網頁 → 不用重整就更新

第 5 輪的網頁仍需要第 2 輪讀到的溫溼度。回頭想想，每一輪替下一輪準備了什麼？

### 02｜每輪只做一個目標

![古典工作室裡，學習者在筆電與實體板子之間來回確認。](AC_workflow_cards_classical_b01_assets/card-02.webp)

**畫風**　新古典主義

學生定義目標、上板實測並讀程式。Agent 根據目標撰寫與修改程式。

寫目標 → Agent 存檔 → 上板實測 → Review

如果實測失敗，把現象交給 Agent，再用同一標準測一次。做對、看懂後再進下一輪。

### 03｜在正確的資料夾啟動 agy

![窗光照亮書桌與同時顯示檔案和終端機的筆電。](AC_workflow_cards_classical_b01_assets/card-03.webp)

**畫風**　荷蘭黃金時代室內畫

VS Code 開啟的專案資料夾是工作範圍。啟動前確認終端機的路徑與預期專案一致。

開啟專案資料夾 → 開終端機確認路徑 → 執行 agy

看到 Agent 要存檔時，核對檔案路徑是否在自己的專案底下。

### 04｜讓接線和程式腳位一致

![木質桌面上的開發板、OLED、DHT22 與杜邦線靜物。](AC_workflow_cards_classical_b01_assets/card-04.webp)

**畫風**　荷蘭黃金時代靜物畫

實物的腳位標示、提示詞和程式中的設定要對得起來。

| 元件 | 腳位 | 接到 NodeMCU-32S |
| --- | --- | --- |
| OLED | `VCC` | `3.3V` |
| OLED | `GND` | `GND` |
| OLED | `SDA` | `GPIO21` |
| OLED | `SCL` | `GPIO22` |
| DHT22 | `VCC（+）` | `3.3V` |
| DHT22 | `GND（−）` | `GND` |
| DHT22 | `DATA（OUT）` | `GPIO16` |

板子或模組的腳位排列可能不同。接線時直接核對板上的標示。

## 走完一輪（05–10）

把需求交代清楚，在板子上驗收，再回頭讀程式。

### 05｜把需求寫成可以驗收的目標

![羊皮紙上的元件研究圖，旁邊排列六個需求圖示。](AC_workflow_cards_classical_b01_assets/card-05.webp)

**畫風**　文藝復興手稿插畫

把板型、模組、程式庫、腳位、預期結果和檔名寫進目標。

- NodeMCU-32S
- SSD1306（128×64）
- U8g2
- SDA 21／SCL 22
- OLED 顯示 hello
- test_1/test_1.ino

在第一輪結束時，先看螢幕是否顯示 hello，再確認草稿資料夾和 .ino 檔同名。

### 06｜交代完整計畫，這輪只做一項

![新古典主義作坊裡，學習者面對五張計畫紙，只取用第一張。](AC_workflow_cards_classical_b01_assets/card-06.webp)

**畫風**　新古典主義

把五個目標寫進 todo.md，再請 Agent 讀完整份計畫、只做指定項目。

讀 todo.md → 只做第 1 項 → 做完先停 → 等實測結果

如果 Agent 在第一輪就加上 Wi-Fi，先請它回到 OLED 顯示 hello 的範圍。

### 07｜Arduino IDE 要裝什麼、選什麼？

![古典靜物畫中的筆電、開發板、USB 資料線與參考書。](AC_workflow_cards_classical_b01_assets/card-07.webp)

**畫風**　荷蘭黃金時代靜物畫

ESP32 開發板套件讓 IDE 能編譯板子的程式。程式庫提供 OLED 或感測器功能。

安裝 ESP32 套件與所需程式庫 → 選 NodeMCU-32S → 用 USB 資料線連接 → 選對 COM 埠

有多個 COM 埠時，拔插板子各看一次，找出新增的那個連接埠。

### 08｜編譯、燒錄，再親眼驗收

![巴洛克聚光下，學習者近距離觀察上傳後亮起的 OLED。](AC_workflow_cards_classical_b01_assets/card-08.webp)

**畫風**　巴洛克明暗對照

上傳會先編譯，再經 USB 燒錄到開發板。板子重啟後，用實際結果驗收。

編譯通過 → 寫入開發板 → 板子重啟 → OLED 顯示 hello

如果上傳完成但螢幕全黑，先記下這兩項觀察，交給下一張的排錯流程。

### 09｜把看見的現象交給 Agent

![兩名學生在暗掉的 OLED 與出現診斷訊息的筆電之間比對。](AC_workflow_cards_classical_b01_assets/card-09.webp)

**畫風**　巴洛克敘事畫

提供發生在哪一步、完整錯誤或序列埠輸出、實際畫面和接線方式。

已上傳完成 → OLED 全黑 → 記下序列埠輸出 → 回報 SDA 21／SCL 22

若序列埠出現亂碼，先確認監控視窗的速率和程式設定一致。

### 10｜Review 時，從畫面找到程式

![文藝復興手稿以墨線連起小螢幕與筆記上的一段高亮文字。](AC_workflow_cards_classical_b01_assets/card-10.webp)

**畫風**　文藝復興手稿插畫

把當輪成果和知識項目對回程式。先指出位置，再用自己的話說明。

找到初始化 → 追到畫字的位置 → 解釋座標與資料流 → 備份成功版本

改動水平座標之前，先預測 hello 會往哪裡移，再用板子驗證。

## 理解五輪技術（11–15）

沿著資料走一遍，從螢幕和感測器一路到瀏覽器。

### 11｜第 1 輪｜hello 怎麼出現在 OLED？

![手稿式放大鏡把 OLED 畫面放大成清楚的像素格。](AC_workflow_cards_classical_b01_assets/card-11.webp)

**畫風**　文藝復興科學插畫

程式在 setup() 初始化 OLED。U8g2 畫好畫面後，透過 I²C 送到 SSD1306。

初始化 → 畫字到緩衝區 → 經 I²C 送出 → OLED 顯示

128×64 畫面的左上角是 (0, 0)，x 往右、y 往下。drawStr() 的 y 預設對準文字基線。

### 12｜第 2 輪｜溫溼度怎麼變成數字和符號？

![窗邊寫實畫以白色 DHT22 感測器為主要物件。](AC_workflow_cards_classical_b01_assets/card-12.webp)

**畫風**　寫實主義

DHT22 透過 GPIO16 傳送數位讀值。浮點數保留小數，條件判斷用讀值決定圖示。

約每 2 秒讀取 → 檢查讀值是否有效 → 比較溫度門檻 → 更新 OLED

例如 25.6 °C 顯示一般圖示，30 °C 起切換高溫圖示。之後可改用 millis() 計時，讓等待期間仍能處理網路工作。

### 13｜第 3 輪｜開發板的 IP 是誰給的？

![印象派午後窗光映照分享器、ESP32 與小螢幕。](AC_workflow_cards_classical_b01_assets/card-13.webp)

**畫風**　印象派

板子連上 2.4 GHz Wi-Fi 後，通常由分享器透過 DHCP 分配區域網路 IP。

連上 Wi-Fi → DHCP 分配 IP → 讀取本機 IP → 顯示 192.168.1.25

重新連線後取得的 IP 可能不同。開網頁前，以 OLED 目前顯示的地址為準。

### 14｜第 4 輪｜手機怎麼打開板子的網頁？

![窗光下，一支顯示簡易面板的手機面向板子與分享器。](AC_workflow_cards_classical_b01_assets/card-14.webp)

**畫風**　荷蘭黃金時代室內畫

手機和板子在可互通的區域網路時，瀏覽器送出 HTTP 請求，板子的 Web Server 回傳 HTML。

瀏覽器請求首頁 → ESP32 回傳 HTML → 顯示溫溼度與系統狀態

網頁還能列出可用記憶體與運行時間。若同一 Wi-Fi 裡仍連不上，可再檢查網路是否隔離裝置。

### 15｜第 5 輪｜網頁怎麼在原地更新數字？

![藍金厚塗筆觸在開發板和儀表板之間雙向流動。](AC_workflow_cards_classical_b01_assets/card-15.webp)

**畫風**　後印象派

頁面建立 WebSocket 連線後，板子可主動送資料，瀏覽器收到便更新畫面。雙方都可在同一條連線傳送訊息。

瀏覽器建立連線 → ESP32 推送新讀值 → 瀏覽器更新數字

可比較手動重新整理與持續連線的差別。例如溫度由 25.6 °C 變成 25.8 °C 時，只更新數字即可。


## 插圖製作

插圖由內建 ImageGen 生成，風格涵蓋文藝復興、新古典主義、荷蘭黃金時代、巴洛克、寫實主義、印象派與後印象派。圖旁的排版文字和接線表提供可查讀的技術細節。

<details>
<summary>查看 ImageGen 共用與逐張提示詞</summary>

共用前綴

> Use case: scientific-educational. Original landscape 3:2 illustration for a Traditional Chinese classroom card about an ESP32 project. The artwork occupies the whole rectangular image, with no border. Gallery-quality painted texture and clear large focal objects. Anachronistic modern electronics are intentional. Text and technical diagrams are supplied in HTML alongside this image. Do not render any visible text, characters, numbers, signatures, watermarks, labels or logos. Scene and style:

1. **文藝復興透視畫**　Italian High Renaissance oil painting, one-point perspective in a luminous study, earthy ochre and cobalt. An elongated horizontal workbench leads from a single glowing tiny OLED at the near left, past a white sensor and a small ESP32 development board, to a modern tablet with simple dashboard rectangles on the right. Clean progression from tiny component to system.
2. **新古典主義**　French Neoclassical oil painting, precise hard contours, balanced figurative composition with restrained red and slate blue. Inside a columned academy workshop, an adult teacher and a teenage learner plan next to a modern laptop, then the learner examines a tiny illuminated electronics board with a magnifier. Use desk, hands, laptop and board to show an orderly collaborative process.
3. **荷蘭黃金時代室內畫**　Dutch Golden Age window-lit genre painting in warm brown, deep blue and pearl tones. A teenager at a tidy study desk points at an open laptop showing a restrained split-panel editor with blocks and a luminous blinking cursor. Simple folders visible as recognizable icons on screen. Natural sidelight, recognizable objects, intimate three-quarter angle.
4. **荷蘭黃金時代靜物畫**　Dutch Golden Age still-life oil painting, restrained warm light, near overhead. Arrange a realistic modern ESP32 NodeMCU-32S development board, a tiny black rectangular I2C OLED module, a white vented DHT22 plastic sensor module and thin unconnected red, black, blue and ochre jumper wires on an aged dark wood tabletop. Clear separation between components. Do not show wires actually mapped to any pins; technical wiring is supplied in a separate caption.
5. **文藝復興手稿插畫**　Renaissance scientific manuscript illustration, warm parchment, brown ink and muted watercolor, a central clean exploded study of one tiny OLED module and ESP32 board accompanied by six small carefully ordered ink vignettes of a board, panel, closed reference book, cable ends, lit plain screen, and a closed folder. No script, no faux writing, full rectangular artwork.
6. **新古典主義**　French Neoclassical oil painting with crisp contours. A learner seated inside a quiet academy lines up five unmarked project sheets on a long wooden table, touching only the first sheet, warmly lit from a high window; four remaining sheets are visible side by side in softer light. A tiny OLED rests next to the first. Clear action and visual hierarchy.
7. **荷蘭黃金時代靜物畫**　Precise Dutch Golden Age tabletop still life, rich amber with sage green and dark umber. Organized modern laptop at a three-quarter angle, a realistically small black ESP32 board and a visibly attached USB cable, with a book beside it. The screen uses only simple neutral interface rectangles. Optically rendered materials, practical workshop atmosphere.
8. **巴洛克明暗對照**　Baroque chiaroscuro oil painting with intense directed warm light and legible dark detail. Close-up of a learner's hands looking at a powered ESP32 dev board connected over a simple USB cable to an editor laptop, small black rectangular OLED visibly emitting a soft blue glow with no legible symbols on it. Keep the board, the OLED and USB port easy to distinguish. No flames or smoke.
9. **巴洛克敘事畫**　Baroque oil workshop interior with directional amber light. Two students investigating an apparently dark tiny OLED module beside a modern editor screen with a short column of abstract rust red diagnostic strokes. One hand holds the dark module, another indicates the laptop diagnostics; a few loose colored thin jumper wires below. A focused investigative mood, clearly readable foreground.
10. **文藝復興手稿插畫**　Renaissance engineering sketchbook illustration on warm ivory paper, with clean sepia pen lines and restrained blue watercolor. Draw only two inanimate objects: a small modern rectangular OLED module glowing blue on the left, and an open engineering notebook with short abstract horizontal marks on the right. A thin curved sepia leader line travels from one point on the OLED to a highlighted band on the notebook. Meticulous hatching and a quiet cream margin, purely still life. No people, no body parts, no writing or text.
11. **文藝復興科學插畫**　Renaissance scientific study with carefully hatched pen, natural blue pigment and cream paper. A three-quarter view of an ESP32 microcontroller and one rectangular black OLED. A larger artist's magnifying lens reveals a crisp pixel lattice of blue squares and a single luminance point; two differently colored unconnected jumper wires rest on the table. Coordinate labels and precise wiring provided elsewhere. Do not render axis numbers or crossing pins.
12. **寫實主義**　19th-century European Realist oil painting with grounded detail, soft light, olive and raw umber. An upright white DHT22 sensor with clearly visible vent grille on an interior windowsill, compact ESP32 and a tiny softly lit OLED beside it, with mist and sunlight through the glass outside and a learner carefully observing the panel from the side. Device with vented plastic case sharply foregrounded.
13. **印象派**　Late 19th-century Impressionist oil painting with broken pastel strokes. A soft afternoon light enters a modern study; three clearly readable focal objects on a long table, a compact white home Wi-Fi router with two antennae, a small ESP32 circuit board, and a blue luminous rectangular OLED. Pale blues, lavender shadows and warm lemon highlights. No decorative signal lines.
14. **荷蘭黃金時代室內畫**　Dutch Golden Age interior genre oil painting, quiet window light, rich lapis and ochre. A person's hand holds a modern smartphone displaying a simple blank dashboard made of panels, facing a small ESP32 board and a compact white router on the same table. Keep the three devices unmistakable and well lit; smartphone no text.
15. **後印象派**　Late 19th-century Post-Impressionist oil painting, expressive directional impasto and rich ultramarine, cobalt and complementary warm yellow. A compact modern ESP32 board and small tablet dashboard across a shared workshop tabletop, linked visually by flowing indigo and gold brushstrokes in two directions, the tablet's value area glows subtly. Deliberate composition, readable modern equipment silhouettes, no glyphs, no diagrams.

</details>

---

## 📝 提示詞歷史與變更記錄 (Prompt Archive)

### 🔹 [2026-12-03 12:44:15] [GPT-6 (Codex) / Codex /root] 古典藝術版
- **模型/Agent**: GPT-6 (Codex) / Codex /root
- **Prompt 原文**:
  ```text
  我想設計另一個風格的影像圖卡，將手寫黑板風格改為古典藝術畫風格(例如各大畫家派別)配合清楚的文字與插圖
  ```
- **變更摘要**: 沿用 15 張概念圖卡的順序，使用內建 ImageGen 逐張生成古典風格插圖，另以可選取的文字和表格呈現技術資訊。新增 Markdown 與可放大、切換及匯出 PDF 的 HTML 版。

### 🔹 [2026-12-03 12:55:55] [GPT-6 (Codex) / Codex /root] 點選插圖放大
- **模型/Agent**: GPT-6 (Codex) / Codex /root
- **Prompt 原文**:
  ```text
  以html方式整理，可以點選圖片並放大
  ```
- **變更摘要**: 封面及 15 張圖卡的插圖可直接點選放大，並可從放大視窗開啟原尺寸圖片。
