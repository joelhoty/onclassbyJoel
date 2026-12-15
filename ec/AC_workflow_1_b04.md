<!-- Path: 教材庫/NodeMcu32s | Timestamp: 2026-12-02 18:03:30 | Version: b04 | Model: Opus-5.5 -->
# 用 VSCode 與 Antigravity CLI（agy）開發 NodeMCU-32S

_老師示範過一次之後，你可以照這份重點自己再做一遍。_

這份操作手冊帶你走完整個專題：開好環境、把目標交代給 AI Agent、用 Arduino IDE 把程式燒進板子、最後讀懂程式在做什麼。

重點不是「讓 AI 幫你寫完」。重點是你能說清楚要什麼、確認它真的做到，並且看得懂它做了什麼。

---

## 這份手冊的兩個重點

| 重點 | 在學什麼 | 你要做到 | 手冊中的位置 |
|-----|--------|--------|-----------|
| **重點一：工作流程** | 怎麼跟 Agent 合作 | 一次交代一個目標，自己上傳實測，最後讀懂程式 | 步驟一～步驟四 |
| **重點二：內容** | 每一行目標要做出什麼、背後有哪些知識 | 不只做出來，還能說明用到的知識 | 步驟二「每一行目標，都是一組要學的知識」、步驟四、「重點二：知識項目說明」 |

**重點一**是方法。學會了，換一個新專題也能用同樣的方式跟 Agent 合作。

**重點二**是內容。目標清單的每一行，是一個要做出來的東西（實作項目），也是一組要學會的知識（知識項目）。做出來之後，要回頭把這些知識補起來、複習過。

### 一張圖看懂兩個重點

上半部是**每一輪都要走的 4 個步驟**。下半部左邊是**整個專題的 5 輪路線**，右邊是**每一輪背後要學的知識**。

<div align="center">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 775" width="100%" style="max-width:900px" role="img" aria-label="兩個重點總覽圖：上方是每一輪的四個步驟，下方是五輪路線與各輪的知識項目" font-family="'PingFang TC','Noto Sans TC','Microsoft JhengHei',sans-serif">
  <defs>
    <marker id="acw-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#6b7280"/>
    </marker>
  </defs>
  <text x="30" y="34" font-size="18" font-weight="bold" fill="#3b82f6">重點一：每一輪都走這 4 步</text>
  <text x="870" y="34" font-size="13" fill="#6b7280" text-anchor="end">藍框：你做的事　紫框：Agent 做的事</text>
  <rect x="30" y="70" width="170" height="56" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="115" y="93" font-size="14" fill="#1e3a8a" text-anchor="middle" font-weight="bold">步驟二</text>
  <text x="115" y="114" font-size="15" fill="#1e3a8a" text-anchor="middle">寫清楚一個目標</text>
  <rect x="250" y="70" width="170" height="56" rx="8" fill="#ede9fe" stroke="#8b5cf6" stroke-width="1.5"/>
  <text x="335" y="93" font-size="14" fill="#4c1d95" text-anchor="middle" font-weight="bold">Agent</text>
  <text x="335" y="114" font-size="15" fill="#4c1d95" text-anchor="middle">寫程式、存檔</text>
  <rect x="470" y="70" width="170" height="56" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="555" y="93" font-size="14" fill="#1e3a8a" text-anchor="middle" font-weight="bold">步驟三</text>
  <text x="555" y="114" font-size="15" fill="#1e3a8a" text-anchor="middle">上傳到板子、實測</text>
  <rect x="690" y="70" width="170" height="56" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="775" y="93" font-size="14" fill="#1e3a8a" text-anchor="middle" font-weight="bold">步驟四</text>
  <text x="775" y="114" font-size="15" fill="#1e3a8a" text-anchor="middle">Review 讀懂程式</text>
  <line x1="200" y1="98" x2="248" y2="98" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <line x1="420" y1="98" x2="468" y2="98" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <line x1="640" y1="98" x2="688" y2="98" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <text x="665" y="88" font-size="13" fill="#6b7280" text-anchor="middle">對</text>
  <path d="M555,126 V152 H335 V128" fill="none" stroke="#6b7280" stroke-width="1.8" stroke-dasharray="6 4" marker-end="url(#acw-ah)"/>
  <text x="445" y="174" font-size="13" fill="#6b7280" text-anchor="middle">結果不對：把現象告訴 Agent，再改一次</text>
  <text x="775" y="150" font-size="13" fill="#6b7280" text-anchor="middle">讀懂了，進入下一輪</text>
  <line x1="20" y1="194" x2="880" y2="194" stroke="#9ca3af" stroke-width="1" stroke-opacity="0.5"/>
  <text x="30" y="224" font-size="18" font-weight="bold" fill="#3b82f6">重點一：照路線做 5 輪</text>
  <text x="290" y="224" font-size="18" font-weight="bold" fill="#16a34a">重點二：每一輪要學的知識</text>
  <rect x="30" y="236" width="230" height="44" rx="8" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.5"/>
  <text x="145" y="263" font-size="15" fill="#374151" text-anchor="middle">步驟一：開啟環境（只做一次）</text>
  <line x1="145" y1="280" x2="145" y2="298" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="300" width="230" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="145" y="327" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">第 1 輪</text>
  <text x="145" y="349" font-size="14" fill="#1e3a8a" text-anchor="middle">OLED 顯示 hello</text>
  <line x1="260" y1="332" x2="290" y2="332" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4 3"/>
  <rect x="290" y="300" width="580" height="64" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
  <text x="310" y="327" font-size="15" fill="#14532d">Arduino 程式結構（setup / loop）・程式庫與 #include</text>
  <text x="310" y="349" font-size="15" fill="#14532d">I2C 通訊・OLED 解析度與座標</text>
  <line x1="145" y1="364" x2="145" y2="382" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="384" width="230" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="145" y="411" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">第 2 輪</text>
  <text x="145" y="433" font-size="14" fill="#1e3a8a" text-anchor="middle">顯示溫溼度與符號</text>
  <line x1="260" y1="416" x2="290" y2="416" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4 3"/>
  <rect x="290" y="384" width="580" height="64" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
  <text x="310" y="411" font-size="15" fill="#14532d">GPIO・數位感測器・讀取間隔</text>
  <text x="310" y="433" font-size="15" fill="#14532d">浮點數・if 條件判斷</text>
  <line x1="145" y1="448" x2="145" y2="466" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="468" width="230" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="145" y="495" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">第 3 輪</text>
  <text x="145" y="517" font-size="14" fill="#1e3a8a" text-anchor="middle">連 WiFi、顯示 IP</text>
  <line x1="260" y1="500" x2="290" y2="500" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4 3"/>
  <rect x="290" y="468" width="580" height="64" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
  <text x="310" y="495" font-size="15" fill="#14532d">WiFi 連線（SSID、WPA2、2.4 GHz）</text>
  <text x="310" y="517" font-size="15" fill="#14532d">DHCP 自動取得 IP・IP 位址</text>
  <line x1="145" y1="532" x2="145" y2="550" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="552" width="230" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="145" y="579" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">第 4 輪</text>
  <text x="145" y="601" font-size="14" fill="#1e3a8a" text-anchor="middle">Web Server</text>
  <line x1="260" y1="584" x2="290" y2="584" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4 3"/>
  <rect x="290" y="552" width="580" height="64" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
  <text x="310" y="579" font-size="15" fill="#14532d">區域網路・HTTP 的請求與回應</text>
  <text x="310" y="601" font-size="15" fill="#14532d">HTML・系統資訊（記憶體、運行時間）</text>
  <line x1="145" y1="616" x2="145" y2="634" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="636" width="230" height="64" rx="8" fill="#dbeafe" stroke="#3b82f6" stroke-width="1.5"/>
  <text x="145" y="663" font-size="15" fill="#1e3a8a" text-anchor="middle" font-weight="bold">第 5 輪</text>
  <text x="145" y="685" font-size="14" fill="#1e3a8a" text-anchor="middle">WebSocket 即時更新</text>
  <line x1="260" y1="668" x2="290" y2="668" stroke="#6b7280" stroke-width="1.5" stroke-dasharray="4 3"/>
  <rect x="290" y="636" width="580" height="64" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="1.5"/>
  <text x="310" y="663" font-size="15" fill="#14532d">重新整理網頁和 WebSocket 的差別</text>
  <text x="310" y="685" font-size="15" fill="#14532d">雙向即時通訊</text>
  <line x1="145" y1="700" x2="145" y2="718" stroke="#6b7280" stroke-width="1.8" marker-end="url(#acw-ah)"/>
  <rect x="30" y="720" width="230" height="40" rx="8" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.5"/>
  <text x="145" y="745" font-size="15" fill="#374151" text-anchor="middle">完成專題</text>
</svg>
</div>

---

## 重點一：整個流程長什麼樣子

### 整個專題的路線

先開好環境，再照目標清單一輪做一個目標，總共 5 輪。

```mermaid
flowchart LR
    S["步驟一<br/>開啟環境"] --> R1["第 1 輪<br/>OLED 顯示"]
    R1 --> R2["第 2 輪<br/>溫溼度"]
    R2 --> R3["第 3 輪<br/>WiFi 與 IP"]
    R3 --> R4["第 4 輪<br/>Web Server"]
    R4 --> R5["第 5 輪<br/>WebSocket"]
    R5 --> END["完成專題"]
```

### 每一輪做什麼

每一輪都走同樣的步驟。結果不對，就回到 Agent 修改；結果對了，讀懂程式再進下一輪。

```mermaid
flowchart TD
    A["步驟二<br/>寫清楚這一輪的目標"] --> B["Agent 寫程式、存檔"]
    B --> C["步驟三<br/>上傳到板子、實測"]
    C --> D{"結果對嗎？"}
    D -- "對" --> E["步驟四<br/>Review 讀懂程式"]
    E --> F["進入下一輪"]
    D -- "不對" --> G["把錯誤訊息或現象告訴 Agent"]
    G --> B
```

一次只做一個目標。做對了、看懂了，才進下一個。

---

## 開始之前：先準備好這些

### 軟體與帳號

| 項目 | 用途 | 怎麼確認準備好了 |
|------|------|----------------|
| VSCode | 開資料夾、開終端機、看 Agent 產生的檔案 | 能打開，上方選單有 File、Terminal |
| Antigravity CLI（`agy`） | 在終端機裡跟 AI Agent 對話，讓它寫程式 | 在終端機輸入 `agy` 會有回應，不會說找不到指令 |
| Google 帳號 | 登入 `agy` 用 | 你記得帳號和密碼 |
| Arduino IDE | 安裝程式庫、編譯程式、上傳到板子 | 能打開，看得到「上傳」按鈕（右箭頭圖示） |

### 硬體

| 項目 | 說明 |
|------|------|
| NodeMCU-32S 開發板 | 這次的主角，內建 WiFi |
| USB 線 | 要能**傳資料**，不能只是充電線 |
| SSD1306 OLED 螢幕（I2C，128×64） | 顯示文字、溫溼度、IP |
| DHT22 溫溼度感測器 | 量溫度和溼度 |
| 杜邦線、麵包板 | 接線用 |

### 接線對照

接錯線，程式再正確也不會動。先照這張表接好再開始。

| 元件腳位 | 接到 NodeMCU-32S | 說明 |
|---------|----------------|------|
| OLED `VCC` | `3.3V` | 電源 |
| OLED `GND` | `GND` | 接地 |
| OLED `SDA` | `GPIO21` | I2C 資料線（ESP32 預設） |
| OLED `SCL` | `GPIO22` | I2C 時脈線（ESP32 預設） |
| DHT22 `VCC`（+） | `3.3V` | 電源 |
| DHT22 `DATA`（OUT） | `GPIO16` | 跟目標清單裡寫的腳位一致 |
| DHT22 `GND`（-） | `GND` | 接地 |

> 💡 **腳位要跟 prompt 一致**：你在目標裡寫「DHT22 接 GPIO 16」，Agent 就會照這個寫程式。實際接線跟 prompt 不一樣，就讀不到數值。

---

## 步驟一：開啟開發環境

### 1. 開啟 VSCode

**做什麼**：打開 VSCode。

**為什麼**：VSCode 是你的工作桌。左邊看檔案，下面開終端機跟 Agent 對話，兩邊同時看得到。

### 2. File → Open Folder，選擇專案資料夾

**做什麼**：點上方選單 `File` → `Open Folder`，選你要放程式的資料夾。建議先建一個新的空資料夾，例如 `nodemcu_project`。

**為什麼**：Agent 會把程式存在**你打開的這個資料夾裡**。選錯資料夾，程式就會存到你找不到的地方。

**做完會看到**：VSCode 左邊的檔案總管出現這個資料夾的名字。

### 3. Terminal → New Terminal，開啟終端機

**做什麼**：點上方選單 `Terminal` → `New Terminal`。畫面下方會出現終端機。Windows 11 預設是 PowerShell。

**為什麼**：從 VSCode 開的終端機，會自動「站在」你剛剛打開的資料夾裡。`agy` 就會在這個資料夾工作。

**做完會看到**：終端機最前面顯示的路徑，結尾是你的專案資料夾名稱，例如：

```text
PS C:\Users\student\nodemcu_project>
```

### 4. 輸入 `agy`，登入 Google 帳號

**做什麼**：在終端機輸入：

```powershell
agy
```

第一次使用時，會要求你登入 Google 帳號。照畫面指示登入。

**為什麼**：`agy` 是 Antigravity 的命令列工具。登入之後，你就能直接在終端機裡用文字跟 AI Agent 對話，請它讀檔案、寫程式、存檔。

**做完會看到**：終端機進入 `agy` 的對話畫面，等你輸入要求。

> ⚠️ **Agent 會先問你同意**：Agent 要建立檔案、修改檔案或執行指令時，可能會先問你。**先看清楚它要做什麼**，再決定要不要同意。不確定的時候，可以直接問它「你為什麼要這樣做？」

---

## 步驟二：把目標寫清楚

### 為什麼要拆成小目標

如果你一次跟 Agent 說「幫我做一個溫溼度網頁監控系統」，它會一口氣寫出很長的程式。出錯時，你很難知道是哪裡錯。你也很難看懂。

拆成小目標，每一步只多加一個功能：

- 出錯時，你知道問題一定在**剛加的那一塊**
- 你每次只需要讀懂一小段新程式
- 每一步都能實際看到成果，確認前面是對的

### 範例：專題目標清單

下面是老師之前測試過的目標清單。從顯示文字開始，一步一步加上感測器、WiFi、網頁。

```text
1. 在 NodeMCU-32S 上利用 U8g2 程式庫顯示 hello，螢幕是 SSD1306 I2C 128x64，將程式存為 "test_1/test_1.ino"
2. 增加 DHT22，使用 https://github.com/adafruit/DHT-sensor-library，接在 GPIO 16，讓溫溼度顯示在螢幕上，並能依數值改變對應的符號
3. 連線到 WiFi（SSID：你的WiFi名稱，WPA2 密碼：你的WiFi密碼），連線後自動取得 IP，將 IP 顯示在 SSD1306
4. 在 NodeMCU-32S 上建立 Web Server，在網頁上顯示溫溼度、系統資訊、資源狀態
5. 增加 WebSocket 功能，讓網頁上的資訊可以即時更新
```

> 💡 **為什麼存成 `test_1/test_1.ino`**：Arduino IDE 規定 `.ino` 檔要放在**同名的資料夾**裡。檔案沒有放在同名資料夾時，Arduino IDE 開啟時會問你要不要幫你建資料夾並搬進去。先在 prompt 裡講好，就不會多這一步。

> ⚠️ **WiFi 密碼不要寫進要分享的檔案**：把 `你的WiFi名稱`、`你的WiFi密碼` 換成你自己的，但這份檔案不要上傳或傳給別人。另外，ESP32 只能連 **2.4 GHz** 的 WiFi，連不到 5 GHz。

### 重點二：每一行目標，都是一組要學的知識

目標清單的每一行，寫的是**要做出來的東西**。可是要做出來，一定會碰到一些知識：螢幕怎麼跟板子溝通、感測器怎麼讀、板子怎麼上網。

這些知識就藏在那一行裡。Agent 可以幫你寫出程式，但知識要你自己學會。所以每一行目標，都要看成兩件事：

- **實作項目**：這一輪要做出什麼、看到什麼結果
- **知識項目**：做的過程用到哪些觀念，可以拿來補充和複習

| 目標 | 實作項目 | 知識項目 |
|-----|---------|---------|
| 1 | OLED 顯示 hello | Arduino 程式結構（`setup`/`loop`）、程式庫與 `#include`、I2C 通訊、OLED 解析度與座標 |
| 2 | 顯示溫溼度與符號 | GPIO、數位感測器、讀取間隔、浮點數、`if` 條件判斷 |
| 3 | 連 WiFi、顯示 IP | WiFi 連線（SSID、WPA2、2.4 GHz）、DHCP 自動取得 IP、IP 位址 |
| 4 | Web Server | 區域網路、HTTP 的請求與回應、HTML、系統資訊（記憶體、運行時間） |
| 5 | WebSocket 即時更新 | 重新整理網頁和 WebSocket 的差別、雙向即時通訊 |

越後面的目標，會用到越多前面的知識。例如第 4 輪的網頁要顯示溫溼度，就還是要用到第 2 輪讀感測器的方法。前面的知識沒弄懂，後面會越來越難看懂。

每一個知識項目在講什麼、在程式裡長什麼樣子，都用白話整理在後面的「重點二：知識項目說明」。做每一輪之前，可以先翻到那一輪的說明看一遍。

#### 怎麼用知識項目：補充和複習

**補充：看完說明還是不懂，請 Agent 解釋**

做之前或做完之後都可以問。問的時候，把知識項目和你的程式連在一起：

```text
我正在做 todo.md 的第 1 項。請用高中生聽得懂的話，解釋「I2C 通訊」是什麼，並指出 test_1/test_1.ino 裡哪幾行用到它。
```

**為什麼要指定「哪幾行用到它」**：只聽解釋，很快就忘了。對照到自己的程式，你才知道這個知識在實際程式裡長什麼樣子。

**複習：Review 時逐項打勾**

到了步驟四讀程式時，拿出這一輪的知識項目，一項一項對照。每一項都做到下面兩件事，才在「重點二：知識項目說明」那一輪最後的清單打勾：

1. 在程式裡**指出**它在哪幾行
2. 用**自己的話**說出它在做什麼

沒辦法打勾的項目，就是你要回頭補充的地方。

**自己寫新目標時，也列出知識項目**

以後你自己設計新的專題，寫每一行目標時，也試著想想背後有哪些知識項目。想不出來的時候，可以請 Agent 幫忙：

```text
請讀 todo.md，為每一個目標列出完成它會用到的知識項目，每一項用一句話說明。直接回覆給我就好，不要修改 todo.md。
```

Agent 列出來之後，你還是要看過一遍：哪些你已經會、哪些還不會、哪些跟這個目標其實沒關係。

### 好的目標要寫清楚哪些事

每個目標都試著寫出這幾件事：

| 要寫清楚的事 | 範例 | 沒寫會怎樣 |
|------------|------|----------|
| 用什麼板子 | NodeMCU-32S | Agent 可能寫成 Arduino Uno 的程式 |
| 用什麼元件、型號 | SSD1306 I2C 128x64、DHT22 | 螢幕大小或通訊方式不對，畫面亂掉 |
| 用哪個程式庫 | U8g2、Adafruit DHT 程式庫網址 | Agent 自己挑一個，你電腦上沒裝 |
| 接在哪個腳位 | GPIO 16 | 程式讀錯腳位，數值讀不到 |
| 要看到什麼結果 | 螢幕顯示 hello、IP 顯示在螢幕 | 你無法判斷到底成功了沒 |
| 檔案存在哪裡 | `test_1/test_1.ino` | 找不到檔案，或每次存成不同檔名 |

對照看看：

| 模糊的寫法 | 清楚的寫法 |
|----------|----------|
| 幫我讓螢幕顯示字 | 在 NodeMCU-32S 上用 U8g2 程式庫，在 SSD1306 I2C 128x64 螢幕顯示 hello |
| 加上溫度 | 增加 DHT22，接在 GPIO 16，使用 Adafruit DHT 程式庫，把溫度和溼度顯示在螢幕上 |
| 做一個網頁 | 建立 Web Server，網頁上顯示溫溼度、系統資訊、資源狀態 |

### 兩種交代目標的方式

**方式 A：直接在 `agy` 裡貼一個目標**

適合目標很短、只是想試試看的時候。每次只貼**一條**。

**方式 B：寫成專題計畫檔（例如 `todo.md`）**

把整份目標清單、需求、限制條件寫在專案資料夾裡的 `todo.md`，內容就像上面的「範例：專題目標清單」。然後跟 Agent 說：

```text
請先讀 todo.md，了解整個專題。現在只做第 1 項，做完先停下來，等我測試。
```

**為什麼建議用方式 B**：

- Agent 每次都能回頭讀同一份檔案，不會忘記前面的要求
- 你自己也看得到整個專題的全貌和進度
- 下一輪只要說「第 1 項測試成功了，請做第 2 項」

> 💡 **記得叫 Agent 停下來**：加上「做完先停下來，等我測試」，Agent 才不會一口氣把 5 項全部做完。

---

## 步驟三：用 Arduino IDE 上傳與實測

Agent 寫好程式、存成檔案之後，換你上場。你要用 Arduino IDE 把程式放進板子，並親眼確認結果。

### 1. 第一次使用：安裝 ESP32 開發板套件

**只需要做一次。**

1. 打開 Arduino IDE
2. 點左邊的「開發板管理員」圖示（或 `工具` → `開發板` → `開發板管理員`）
3. 搜尋 `esp32`
4. 安裝 **esp32 by Espressif Systems**

**為什麼**：Arduino IDE 原本只認得 Arduino 自家的板子。裝了這個套件，它才知道怎麼把程式編譯給 ESP32 系列（包含 NodeMCU-32S）。

### 2. 安裝程式需要的程式庫

**做什麼**：

1. 打開 Agent 寫的 `.ino` 檔，看最上面的 `#include` 那幾行
2. 每一個 `#include` 通常對應一個要安裝的程式庫
3. 點左邊的「程式庫管理員」圖示（或 `工具` → `管理程式庫`）
4. 搜尋程式庫名稱，按「安裝」

| 程式中看到 | 在程式庫管理員搜尋 | 安裝哪一個 |
|----------|----------------|----------|
| `#include <U8g2lib.h>` | `U8g2` | U8g2 by oliver |
| `#include <DHT.h>` | `DHT sensor library` | DHT sensor library by Adafruit |
| `#include <WiFi.h>`、`#include <WebServer.h>` | 不用搜尋 | ESP32 開發板套件已內建 |

安裝 Adafruit 的 DHT 程式庫時，會跳出視窗問你要不要一起安裝其他需要的程式庫（例如 Adafruit Unified Sensor）。選 **全部安裝**。

**為什麼**：程式庫是別人寫好的功能。程式裡寫了 `#include`，但電腦上沒裝那個程式庫，編譯時就會出現 `No such file or directory` 的錯誤。

> 💡 **不確定要裝哪些？直接問 Agent**：
>
> ```text
> 這個程式需要在 Arduino IDE 安裝哪些程式庫？請列出程式庫名稱、作者和 GitHub 網址。
> ```
>
> 更謹慎的做法：在目標裡就先指定程式庫的 GitHub 網址（像範例第 2 項那樣），Agent 寫的程式和你裝的程式庫才會是同一個。

### 3. 開啟程式，選開發板與連接埠

1. `檔案` → `開啟`，選 `test_1/test_1.ino`
2. `工具` → `開發板` → `esp32` → 選 **NodeMCU-32S**
3. 用 USB 線接上板子
4. `工具` → `連接埠` → 選板子的連接埠（Windows 會是 `COM3`、`COM5` 這類名稱）

**為什麼**：

- **開發板**選錯，程式會照錯的規格編譯，可能編譯失敗或上傳後不會動
- **連接埠**是電腦跟板子溝通的通道。電腦上可能有好幾個，要選到板子那一個

> 💡 **找不到是哪個 COM？** 先拔掉板子看一次連接埠清單，再插上看一次。多出來的那一個就是板子。

### 4. 上傳程式

**做什麼**：按左上角的「上傳」按鈕（右箭頭圖示）。

**為什麼**：上傳會做兩件事：先**編譯**（把程式翻譯成板子看得懂的格式），再**燒錄**（透過 USB 寫進板子）。

**做完會看到**：下方輸出視窗最後出現類似 `Hard resetting via RTS pin...` 的訊息，代表上傳完成，板子會自動重新啟動並執行新程式。

### 5. 實測：親眼確認結果

對照你寫的目標，一項一項確認：

| 目標 | 你應該看到 |
|-----|----------|
| 1 | OLED 螢幕顯示 hello |
| 2 | 螢幕顯示溫度和溼度數字；用手握住感測器，數字會變，符號也跟著變 |
| 3 | 螢幕顯示一串 IP，例如 `192.168.1.25` |
| 4 | 手機或電腦連**同一個 WiFi**，瀏覽器輸入那個 IP，看到網頁上的溫溼度和系統資訊 |
| 5 | 網頁不用按重新整理，數字就會自己更新 |

需要看更多細節時，打開 `工具` → `序列埠監控視窗`。右下角的速率要跟程式裡 `Serial.begin(...)` 括號中的數字一樣（常見是 `115200`），不然會看到亂碼。

### 6. 結果不對時：把現象告訴 Agent

不要只說「不能用」。把**你看到的東西**原封不動告訴 Agent：

```text
上傳時出現這個錯誤：（把輸出視窗的紅色錯誤訊息整段貼上）
```

```text
程式上傳成功，但 OLED 螢幕全黑，序列埠監控視窗顯示：（貼上內容）
我的接線是 SDA 接 GPIO21，SCL 接 GPIO22。
```

**為什麼**：Agent 看不到你的板子和螢幕。你給它的資訊越具體（錯誤訊息、看到的畫面、接線方式），它越能找到真正的問題。

---

## 步驟四：Review 程式碼做了什麼

### 為什麼一定要讀程式

程式能動，不代表你學會了。

每完成一個目標，回頭讀 Agent 寫的程式，並對照你當初的要求和這一輪的知識項目。你會慢慢看懂：

- 你的一句話，變成了哪幾行程式
- 新加的功能，插在原本程式的哪裡
- 每一個知識項目，在程式裡長什麼樣子

這樣到了第 5 個目標，你才看得懂整個系統，而不是只拿到一份會動但看不懂的程式。

### 讀程式時看這幾個地方

| 看什麼 | 在程式的哪裡 | 要問自己的問題 |
|-------|------------|-------------|
| 程式庫 | 最上面的 `#include` | 用了哪些程式庫？各負責什麼？ |
| 變數與設定 | `#include` 下面、`setup()` 之前 | 腳位、WiFi 名稱、螢幕物件定義在哪？ |
| `setup()` | 開機只跑一次的地方 | 開機時先準備了哪些東西？ |
| `loop()` | 一直重複執行的地方 | 每一輪做了哪些事？順序是什麼？ |
| 自訂函式 | Agent 另外寫的 `void xxx()` | 這個函式做什麼？在哪裡被呼叫？ |
| 流程控制 | `if`、`for`、`while` | 什麼條件下會做不同的事？ |

### 請 Agent 幫你做對照說明

自己讀不懂的地方，可以請 Agent 做一份對照說明。在 `agy` 輸入：

```text
說明並解釋程式碼的功能，包括程式庫、函式、變數、流程控制等。將原始碼與說明設計成左右對照，點選程式碼的行號可以跳到對應的說明。存成 html 檔案，並在瀏覽器中開啟，方便學習與理解。
```

想讓說明對準這一輪的知識項目，可以再加一句：

```text
說明時請特別解釋這幾個觀念，並標出它們用在哪幾行：I2C 通訊、OLED 解析度與座標。
```

（把最後的觀念換成你這一輪的知識項目。）

**為什麼要做成左右對照的網頁**：一邊是程式、一邊是說明，你不用在兩個檔案之間來回切換。點行號就跳到說明，讀到哪裡、查到哪裡。

**做完會看到**：專案資料夾多了一個 `.html` 檔，瀏覽器打開後，左邊是程式碼，右邊是說明。

> 💡 **說明也要驗證**：Agent 的說明也可能寫錯。讀說明時，回頭對照程式碼。覺得怪怪的，就追問它，例如「第 35 行的 `delay(2000)` 拿掉會怎樣？」

### 用知識項目複習：每一項你應該能回答

每完成一個目標，拿這張表對照這一輪的知識項目。每一題都能在程式裡找到答案、用自己的話說出來，就在「重點二：知識項目說明」那一輪最後的清單打勾。答不出來時，先回頭看那一項的說明。

| 目標 | 知識項目 | 在程式裡找找看，試著回答 |
|-----|---------|---------------------|
| 1 | Arduino 程式結構 | 哪些事寫在 `setup()`、哪些寫在 `loop()`？為什麼這樣分？ |
| 1 | 程式庫與 `#include` | 用了哪個程式庫？把那行 `#include` 拿掉會發生什麼事？ |
| 1 | I2C 通訊 | 哪一行告訴程式螢幕是 SSD1306、用 I2C？SDA、SCL 接在哪兩支腳？ |
| 1 | OLED 解析度與座標 | hello 畫在哪個座標？把數字改大或改小，字會跑到哪裡？ |
| 2 | GPIO | 程式在哪裡指定 DHT22 接 GPIO 16？ |
| 2 | 數位感測器 | 程式用哪個函式讀溫度、哪個函式讀溼度？ |
| 2 | 讀取間隔 | 程式多久讀一次感測器？為什麼不能讀太快？ |
| 2 | 浮點數 | 溫度用什麼型別的變數存？為什麼不用整數？ |
| 2 | `if` 條件判斷 | 符號在什麼條件下會改變？條件寫在哪一行？ |
| 3 | WiFi 連線 | WiFi 名稱和密碼寫在哪裡？連 WiFi 寫在 `setup()` 還是 `loop()`？為什麼？ |
| 3 | DHCP 自動取得 IP | 程式有沒有自己設定 IP？那 IP 是誰給的？ |
| 3 | IP 位址 | 哪一行取得 IP？又是哪一行把它顯示到螢幕上？ |
| 4 | 區域網路 | 為什麼手機要連同一個 WiFi，才打得開板子的網頁？ |
| 4 | HTTP 的請求與回應 | 瀏覽器打開網址時，板子用哪個函式回應？ |
| 4 | HTML | 網頁的內容寫在程式的哪裡？ |
| 4 | 系統資訊 | 記憶體、運行時間是用哪些函式取得的？ |
| 5 | 重新整理網頁和 WebSocket 的差別 | 沒有 WebSocket 時，網頁要怎麼做才看得到新數值？ |
| 5 | 雙向即時通訊 | 新的數值是誰主動送出的？多久送一次？ |

答不出來的題目，就是你下一個要問 Agent、或要自己追程式的地方。

---

## 重點二：知識項目說明

這一章用白話說明 5 個目標背後的 18 個知識項目。每一項都先講它是什麼意思，再說它在這個專題的程式裡**通常**長什麼樣子。

Agent 每次寫的程式可能不太一樣，變數名稱、寫法不一定跟這裡相同。讀程式時，找的是**同一個觀念**，不是一模一樣的字。

### 目標 1：OLED 顯示 hello

**Arduino 程式結構（`setup` / `loop`）**

Arduino 程式一定有兩個部分。`setup()` 在開機或按重置鍵時只跑一次，用來做準備。`loop()` 在 `setup()` 跑完之後一直重複，跑到最後一行，又從第一行開始。

在程式裡：啟動螢幕的 `u8g2.begin()` 通常寫在 `setup()`，更新畫面內容的程式寫在 `loop()`。

**程式庫與 `#include`**

程式庫是別人寫好、打包好的功能。有了 U8g2 程式庫，你不用自己去控制螢幕上的每一個點，只要呼叫它提供的函式。`#include` 這一行，是告訴電腦「把這個程式庫帶進來用」。

在程式裡：最上面的 `#include <U8g2lib.h>`。電腦上沒裝這個程式庫，編譯就會失敗。

**I2C 通訊**

I2C 是讓板子跟元件「用兩條線講話」的方法：SDA 負責傳資料，SCL 負責打拍子，讓雙方同步。一組 I2C 線上可以接好幾個元件，每個元件有自己的位址，就像門牌號碼。SSD1306 常見的位址是 `0x3C`。

在程式裡：建立螢幕物件的那一行，名稱很長，例如 `U8G2_SSD1306_128X64_NONAME_F_HW_I2C`。裡面的 `SSD1306` 是型號，`128X64` 是解析度，`HW_I2C` 代表用板子內建的 I2C。

**OLED 解析度與座標**

128×64 的意思是：橫的有 128 個點，直的有 64 個點。每一個點用座標 (x, y) 表示。左上角是 (0, 0)，x 往右變大，**y 往下變大**，跟數學課的座標方向相反。

在程式裡：`u8g2.drawStr(x, y, "hello")` 的 x、y 就是座標。要注意，y 是文字**底部**的位置，不是頂端，所以 y 寫 0，字會跑到畫面外面。常見的寫法是先 `clearBuffer()` 清空，再畫字，最後 `sendBuffer()` 把畫面送到螢幕。

**這一輪學會了嗎？**

- [ ] Arduino 程式結構（`setup` / `loop`）
- [ ] 程式庫與 `#include`
- [ ] I2C 通訊
- [ ] OLED 解析度與座標

### 目標 2：顯示溫溼度與符號

**GPIO**

GPIO 是板子上可以用程式控制的腳位。它可以當輸入（讀進訊號），也可以當輸出（送出訊號）。每支腳都有編號，GPIO 16 就是 16 號腳。板子上印的名稱不一定直接寫 16，接線前要對照板子的腳位圖確認。

在程式裡：常見寫法是 `#define DHTPIN 16`，再用 `DHT dht(DHTPIN, DHT22);` 告訴程式庫感測器接在哪支腳、是哪一種型號。

**數位感測器**

有些感測器用電壓高低代表數值。DHT22 不一樣，它自己量好溫溼度，再變成一串 0 和 1，從 DATA 線送給板子。這種送出 0 和 1 的感測器，就叫數位感測器。解讀這串 0 和 1 的工作，由程式庫幫你做。

在程式裡：`setup()` 裡有 `dht.begin()`，讀數值用 `dht.readTemperature()`（溫度）和 `dht.readHumidity()`（溼度）。

**讀取間隔**

DHT22 量一次需要時間，大約每 2 秒才能讀到一次新數值。讀得太快，會讀到失敗的結果或上一次的舊數值。

在程式裡：簡單的寫法是 `delay(2000)`，讓程式停 2 秒。另一種寫法是用 `millis()` 計時，它會告訴你開機到現在過了幾毫秒。用 `millis()` 的好處是，等待的時候板子還能做別的事。到了第 4、5 輪要同時顧網頁，這一點就很重要。

**浮點數**

浮點數就是有小數點的數字，例如 25.6。溫度和溼度都有小數，所以要用浮點數存。如果用整數存，25.6 會變成 25，小數就不見了。

在程式裡：變數宣告成 `float`，例如 `float t = dht.readTemperature();`。讀取失敗時，會得到一個特別的值 `nan`（不是數字），可以用 `isnan(t)` 檢查。

**`if` 條件判斷**

`if` 讓程式「看情況做事」。條件成立做這件事，不成立做另一件事。「符號跟著數值改變」就是靠 `if` 做到的。

在程式裡：類似 `if (t >= 30) { 畫高溫符號 } else { 畫一般符號 }`。範圍超過兩種時，會用 `else if` 再多分幾段。

**這一輪學會了嗎？**

- [ ] GPIO
- [ ] 數位感測器
- [ ] 讀取間隔
- [ ] 浮點數
- [ ] `if` 條件判斷

### 目標 3：連 WiFi、顯示 IP

**WiFi 連線（SSID、WPA2、2.4 GHz）**

SSID 就是 WiFi 的名字。WPA2 是常見的加密方式，要輸入正確密碼才連得上。ESP32 的 WiFi 只支援 2.4 GHz，看不到 5 GHz 的 WiFi。

在程式裡：`WiFi.begin(ssid, password);` 開始連線，再用迴圈一直等，直到 `WiFi.status() == WL_CONNECTED` 代表連上了。連 WiFi 只需要做一次，所以通常寫在 `setup()`。

**DHCP 自動取得 IP**

板子連上 WiFi 時，分享器會自動分配一個 IP 給它。這個自動分配的方法叫 DHCP，所以程式不用自己設定 IP。不過，每次分到的 IP 可能不一樣，這就是為什麼要把 IP 顯示在螢幕上。

在程式裡：你通常**找不到**設定 IP 的程式碼。沒寫，就代表交給 DHCP 自動分配。

**IP 位址**

IP 位址是裝置在網路上的地址，就像門牌，例如 `192.168.1.25`。`192.168.` 開頭的 IP，通常是家裡或學校內部網路用的地址，外面的網路連不進來。

在程式裡：`WiFi.localIP()` 取得板子的 IP，再用 `.toString()` 變成文字，才能用 `drawStr` 畫到螢幕上。

**這一輪學會了嗎？**

- [ ] WiFi 連線（SSID、WPA2、2.4 GHz）
- [ ] DHCP 自動取得 IP
- [ ] IP 位址

### 目標 4：Web Server

**區域網路**

連在同一台分享器（同一個 WiFi）上的裝置，組成一個區域網路。在區域網路裡，裝置可以直接用 IP 找到彼此。板子的 IP 是區域網路裡的地址，所以手機或電腦要連**同一個 WiFi**，才找得到它。

在程式裡：這一項不在程式碼裡，而是在你測試的方式裡。打不開網頁時，先確認是不是在同一個區域網路。

**HTTP 的請求與回應**

你在瀏覽器輸入網址，就是送出一個「請求」：我要這一頁。板子上的 Web Server 收到請求，送回一個「回應」：這是網頁內容。一問一答，答完這次就結束。

在程式裡：

- `WebServer server(80);`：建立 Web Server，80 是網頁預設使用的埠號（像大樓的入口編號）
- `server.on("/", handleRoot);`：有人要首頁時，執行 `handleRoot` 這個函式
- `server.handleClient();`：要寫在 `loop()` 裡一直執行，板子才會回應請求。如果 `loop()` 裡有很長的 `delay()`，網頁就會變得很慢

**HTML**

HTML 是網頁內容的格式。瀏覽器看懂 HTML，才知道標題、文字、表格要怎麼排。

在程式裡：程式通常把 HTML 寫成一大串文字，再把溫溼度的數值接進去，最後用 `server.send(200, "text/html", html);` 送出。`200` 代表「成功」，`"text/html"` 告訴瀏覽器送過去的是網頁。

**系統資訊（記憶體、運行時間）**

系統資訊是板子本身的狀態，例如還剩多少記憶體、開機多久、WiFi 訊號好不好。把這些顯示在網頁上，你就能遠端知道板子是不是正常。

在程式裡：常見的有 `ESP.getFreeHeap()`（剩下多少記憶體，單位是位元組）、`millis()`（開機到現在幾毫秒）、`WiFi.RSSI()`（WiFi 訊號強度，是負數，越接近 0 越強）。Agent 實際用了哪些，以你的程式為準。

**這一輪學會了嗎？**

- [ ] 區域網路
- [ ] HTTP 的請求與回應
- [ ] HTML
- [ ] 系統資訊（記憶體、運行時間）

### 目標 5：WebSocket 即時更新

**重新整理網頁和 WebSocket 的差別**

一般網頁是一問一答：瀏覽器問一次，板子答一次。想看到新的數值，就要再問一次，也就是按重新整理。WebSocket 不一樣，它先建立一條**一直開著**的連線。之後板子有新資料，就直接從這條線送過去，不用等瀏覽器來問。

在程式裡：網頁的 HTML 裡多了一段 JavaScript，用類似 `new WebSocket("ws://板子的IP:81/")` 的寫法連到板子。`ws://` 代表 WebSocket 連線，埠號依程式庫而定。

**雙向即時通訊**

「雙向」是指連線的兩邊都可以主動送資料。板子可以送數值給網頁，網頁也可以送指令給板子，例如按網頁上的按鈕開燈。「即時」是指資料一有變化就送出，不用等對方來問。

在程式裡：要看兩邊。板子這邊，C++ 程式定時把溫溼度送出去，例如 `webSocket.broadcastTXT(...)`，實際函式名稱依程式庫而定。網頁這邊，JavaScript 的 `onmessage` 收到資料，就更新畫面上的數字。

**這一輪學會了嗎？**

- [ ] 重新整理網頁和 WebSocket 的差別
- [ ] 雙向即時通訊

---

## 常見問題

| 現象 | 可能原因 | 怎麼處理 |
|-----|--------|--------|
| 輸入 `agy` 顯示找不到指令 | 還沒安裝 Antigravity CLI，或安裝後沒有重新開終端機 | 關掉終端機再開一個新的；還是不行就請老師協助安裝 |
| Agent 把檔案存到別的地方 | VSCode 開錯資料夾，或終端機不在專案資料夾 | 確認終端機路徑結尾是專案資料夾名稱 |
| 連接埠清單是空的 | USB 線只能充電，或電腦缺少驅動程式 | 換一條能傳資料的線；安裝 USB 轉序列晶片的驅動程式（常見是 CP210x 或 CH340） |
| 編譯時出現 `No such file or directory` | 缺少程式庫 | 看錯誤訊息裡的 `.h` 檔名，到程式庫管理員安裝 |
| 上傳時出現 `Failed to connect to ESP32` | 板子沒有進入燒錄模式 | 按「上傳」後，看到 `Connecting....` 時，按住板子上的 `BOOT` 鍵，開始上傳後放開 |
| 上傳成功，OLED 全黑 | 接線錯誤，或螢幕 I2C 位址不同 | 檢查 SDA、SCL 有沒有接反；把現象告訴 Agent |
| 溫溼度顯示 `nan` 或沒有數字 | DHT22 接線錯誤、腳位跟程式不一致 | 確認 DATA 接在 GPIO16；感測器讀太快也會失敗，讀取間隔至少 2 秒 |
| 一直連不上 WiFi | 密碼錯誤，或 WiFi 是 5 GHz | 確認名稱、密碼大小寫；改連 2.4 GHz 的 WiFi |
| 瀏覽器打不開板子的 IP | 手機或電腦跟板子不在同一個 WiFi | 讓兩邊連同一個 WiFi 再試 |
| 序列埠監控視窗出現亂碼 | 速率設定跟程式不一致 | 右下角速率改成跟 `Serial.begin(...)` 相同 |

---

## 每一輪的檢核清單

每完成一個目標，照這張清單打勾，全部打勾再進下一個：

**重點一：工作流程**

- [ ] 我只交給 Agent **一個**目標，並請它做完先停下來
- [ ] 目標裡寫清楚了板子、元件、程式庫、腳位、要看到的結果、檔名
- [ ] 程式需要的程式庫都已經安裝
- [ ] 開發板選 NodeMCU-32S，連接埠選對
- [ ] 上傳成功，並且**親眼看到**目標要求的結果
- [ ] 成功的程式先備份一份，再進下一個目標

**重點二：內容**

- [ ] 我讀過這一輪新增的程式，知道它加在哪裡、做了什麼
- [ ] 這一輪的知識項目，我都能在程式裡指出來、用自己的話說明
- [ ] 會的知識項目已經在「重點二：知識項目說明」打勾；不會的已經回頭看過說明、問過 Agent

---

## Jev 合規檢查紀錄

- **2026-12-02 18:01:03** ｜ 版本 `b03` ｜ Jev 模型 `jev-latest` ｜ ❌ FAIL
  - 缺少模組：has_why
  - 缺少延伸問題子項：has_real_world、has_cross_domain、has_advanced
  - 過於理論：否

---

## Jev 圖表選型檢查紀錄

- **2026-12-02 18:01:03** ｜ 版本 `b03` ｜ Jev 模型 `jev-latest` ｜ ✅ PASS
  - 格式不符建議：無
  - CJK/ASCII 排版疑慮：無
  - 需人工確認（信心 < 0.70）：無
