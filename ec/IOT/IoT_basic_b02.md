<!-- Path: NodeMcu32s | Timestamp: 2026-11-14 18:23:30 | Version: b02 | Model: Fable-5.2 -->

# 用 NodeMCU-32S 學 IoT 網路基礎：從連上 Wi-Fi 到即時控制

> [!info] 這份教材在學什麼
> 你會讓 NodeMCU-32S 連上教室的 Wi-Fi，再讓它變成一台小小的網頁伺服器，用手機就能看到溫濕度，最後還能在網頁上按按鈕控制板子上的 LED。
>
> 每做完一步，我們就停下來看：**剛剛那幾行程式，在網路上到底發生了什麼事？** 網路的觀念就是這樣一步一步學起來的。
>
> 開始前你需要會：用 Arduino IDE 把程式上傳到 NodeMCU-32S、打開序列埠監控視窗、讓 OLED 顯示文字、讀取 DHT 溫濕度感測器。

---

## 1. 為什麼要讓板子連上網路？（Why）

沒有連網的板子，量到的溫濕度只能顯示在自己的 OLED 上。你要走到它旁邊才看得到。

連上網路之後，事情就不一樣了：

- 你坐在位子上，用手機就能看到教室另一頭的溫濕度。
- 好幾個人可以同時看同一塊板子的資料。
- 之後還能把資料傳到別的地方存起來、畫成圖表。

像這樣「把東西接上網路、讓它能交換資料」的作法，就叫做 **IoT（Internet of Things，物聯網）**。

不過，板子要連上網路，中間其實經過很多關卡。這份教材分成五個階段，每個階段先動手、再解釋：

```mermaid
flowchart LR
    A["階段一<br/>連上 Wi-Fi"] --> B["階段二<br/>看懂教室的網路"]
    B --> C["階段三<br/>開一個網頁"]
    C --> D["階段四<br/>網頁顯示溫濕度"]
    D --> E["階段五<br/>即時更新與控制"]
```

| 階段 | 你會做的事 | 你會學到的觀念 |
| :--- | :--- | :--- |
| 一 | 讓板子連上 Wi-Fi，印出它拿到的位址 | Wi-Fi 怎麼運作、頻段、加密、DHCP、IP 位址 |
| 二 | 把印出來的數字填進教室網路圖 | 分享器、NAT、閘道、DNS、防火牆 |
| 三 | 用瀏覽器打開板子上的網頁 | Web Server、HTTP 的一問一答、瀏覽器做了什麼 |
| 四 | 讓網頁和 OLED 一起顯示溫濕度 | 把前面學的全部組合起來 |
| 五 | 數字即時更新，按按鈕控制 LED | WebSocket、雙向通訊、JSON |

### 學完之後，你會

- 說出板子連上 Wi-Fi 的過程中，發生了哪幾件事。
- 看懂 IP 位址、子網路遮罩、閘道、DNS 各是做什麼的。
- 畫出教室的網路圖，說明資料怎麼從板子走到你的手機。
- 解釋瀏覽器打開一個網頁時，和伺服器之間說了什麼。
- 寫出一個能用瀏覽器查看溫濕度的 IoT 作品。
- 說明 WebSocket 和 HTTP 的差別，並用它即時顯示資料、控制板子上的 GPIO。

### 要準備的東西

| 項目 | 說明 |
| :--- | :--- |
| NodeMCU-32S | 1 塊，加上可以傳資料的 USB 線 |
| SSD1306 OLED（128×64，I²C） | 1 個 |
| DHT22 溫濕度感測器模組 | 1 個 |
| LED 與 220 Ω 電阻 | 各 1 個（階段五用） |
| 麵包板與杜邦線 | 適量 |
| 教室 Wi-Fi 的名稱和密碼 | 向老師確認 |
| 手機或電腦 | 要和板子連**同一個** Wi-Fi |

接線（階段四才會用到 OLED 和 DHT22，可以先接好）：

| 模組的腳 | 接到 NodeMCU-32S |
| :--- | :--- |
| OLED VCC | 3V3 |
| OLED GND | GND |
| OLED SDA | GPIO21（板上標示 IO21） |
| OLED SCL | GPIO22（板上標示 IO22） |
| DHT22 VCC（+） | 3V3 |
| DHT22 DATA（OUT） | GPIO16（板上標示 RX2／IO16） |
| DHT22 GND（−） | GND |

要安裝的程式庫（Arduino IDE 的程式庫管理員）：**U8g2**、**DHT sensor library**（Adafruit，安裝時連同 Adafruit Unified Sensor 一起裝）、**WebSockets**（Markus Sattler，階段五用）。`WiFi.h` 和 `WebServer.h` 是 ESP32 開發板套件內建的，不用另外安裝。

> [!warning] 注意事項
> - 接線、改線之前，先把 USB 線拔掉。
> - OLED 和 DHT22 都接 **3V3**，不要接 5V。NodeMCU-32S 的腳位只能承受 3.3V。
> - Wi-Fi 密碼會直接寫在程式裡。把程式傳給別人、貼到網路上之前，記得先把密碼刪掉。
> - 只連老師指定的 Wi-Fi，也只連自己那一塊板子的網頁。

---

## 2. 階段一：連上 Wi-Fi（How）

### 2.1 先動手：讓板子連上去

把下面的程式上傳到板子。記得把 `WIFI_SSID` 和 `WIFI_PASS` 改成教室 Wi-Fi 的名稱和密碼。

```cpp
#include <WiFi.h>

const char* WIFI_SSID = "教室WiFi名稱";
const char* WIFI_PASS = "教室WiFi密碼";

void setup() {
  Serial.begin(115200);
  delay(1000);

  WiFi.mode(WIFI_STA);                  // 把板子設成「連別人」的角色
  WiFi.begin(WIFI_SSID, WIFI_PASS);     // 開始連線

  Serial.print("Connecting");
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 40) {
    delay(500);
    Serial.print(".");
    tries++;
  }
  Serial.println();

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("Connect failed. Check SSID / password / 2.4 GHz.");
    return;
  }

  Serial.println("Connected!");
  Serial.print("SSID    : "); Serial.println(WiFi.SSID());
  Serial.print("Channel : "); Serial.println(WiFi.channel());
  Serial.print("RSSI    : "); Serial.println(WiFi.RSSI());
  Serial.print("MAC     : "); Serial.println(WiFi.macAddress());
  Serial.print("IP      : "); Serial.println(WiFi.localIP());
  Serial.print("Netmask : "); Serial.println(WiFi.subnetMask());
  Serial.print("Gateway : "); Serial.println(WiFi.gatewayIP());
  Serial.print("DNS     : "); Serial.println(WiFi.dnsIP());
}

void loop() {
}
```

打開序列埠監控視窗（鮑率選 115200）。順利的話會看到類似這樣的內容。**你的數字會和這裡不一樣**，這很正常：

```text
Connecting....
Connected!
SSID    : Classroom-AP
Channel : 6
RSSI    : -52
MAC     : A4:CF:12:34:56:78
IP      : 192.168.1.37
Netmask : 255.255.255.0
Gateway : 192.168.1.1
DNS     : 192.168.1.1
```

把你看到的數字抄下來，後面每一項都會用到：

| 項目 | 我的板子印出來的 |
| :--- | :--- |
| SSID | |
| Channel | |
| RSSI | |
| MAC | |
| IP | |
| Netmask | |
| Gateway | |
| DNS | |

### 2.2 剛剛發生了什麼？

從 `WiFi.begin()` 到印出 `Connected!`，只花了幾秒，但板子其實做了四件事：

```mermaid
sequenceDiagram
    participant B as NodeMCU-32S
    participant A as 教室的 Wi-Fi AP
    B->>A: 1. 我想連「教室WiFi名稱」，你在嗎？
    A-->>B: 我在，我用的是第 6 頻道
    B->>A: 2. 這是密碼（加密過的確認）
    A-->>B: 密碼正確，讓你加入
    B->>A: 3. 我剛加入，可以給我一個位址嗎？
    A-->>B: 4. 給你 192.168.1.37，另外告訴你閘道和 DNS
```

| 步驟 | 白話說 | 專有名詞 |
| :--- | :--- | :--- |
| 1 | 用名稱找到要連的那一台 | SSID、頻道（Channel） |
| 2 | 用密碼證明你可以加入 | 加密方式（WPA2／WPA3） |
| 3、4 | 加入之後，領一個位址 | DHCP、IP 位址 |

下面一項一項說。

### 2.3 無線網路是怎麼運作的？

Wi-Fi 是用**無線電波**傳資料，就像廣播電台，只是它傳的不是聲音，而是資料。

教室裡那台發出 Wi-Fi 訊號的機器叫做 **AP（Access Point，無線基地台）**。你可以把它想成教室的「總機」：所有想上網的裝置，都要先跟它連上。

| 名詞 | 白話說 | 在你的輸出裡 |
| :--- | :--- | :--- |
| AP | 發出 Wi-Fi 訊號的機器 | （教室裡那一台） |
| SSID | Wi-Fi 的名稱，就是你在手機上看到的那一串字 | `SSID` |
| STA（Station） | 連到 AP 的裝置，例如手機、筆電、你的板子 | 程式裡的 `WIFI_STA` |
| MAC 位址 | 每個網路裝置出廠時就有的編號，像身分證字號 | `MAC` |
| RSSI | 收到的訊號強度。數字是負的，越接近 0 訊號越強 | `RSSI` |

RSSI 大概可以這樣看：

| RSSI | 訊號狀況 |
| :--- | :--- |
| −30 到 −60 | 很好 |
| −60 到 −70 | 還可以 |
| −70 到 −80 | 偏弱，可能斷斷續續 |
| 比 −80 更小 | 很弱，容易連不上 |

### 2.4 頻段與頻道

無線電波有不同的頻率。Wi-Fi 主要用兩個**頻段**：

| 頻段 | 特性 | NodeMCU-32S 能用嗎 |
| :--- | :--- | :--- |
| 2.4 GHz | 傳得遠、容易穿牆，但速度較慢，也比較擠 | **可以** |
| 5 GHz | 速度快、干擾少，但傳不遠、不容易穿牆 | **不行** |

> [!important] NodeMCU-32S 只能連 2.4 GHz
> 這是板子連不上 Wi-Fi 最常見的原因。如果教室的 Wi-Fi 有兩個名稱（例如 `Classroom` 和 `Classroom-5G`），要選沒有 5G 的那一個。

每個頻段又切成好幾個**頻道（Channel）**，就像同一條馬路分成好幾個車道。兩台靠得很近的 AP 如果用同一個頻道，就會互相干擾，大家都變慢。

2.4 GHz 的頻道彼此會重疊，所以實際上常用的是 **1、6、11** 這三個互不重疊的頻道。看看你抄下來的 `Channel` 是不是其中一個。

### 2.5 Wi-Fi 的標準

Wi-Fi 的規格一直在更新，每一代都有編號：

| 名稱 | 技術代號 | 使用頻段 | NodeMCU-32S |
| :--- | :--- | :--- | :--- |
| （早期） | 802.11b／g | 2.4 GHz | 支援 |
| Wi-Fi 4 | 802.11n | 2.4 GHz、5 GHz | 支援（只有 2.4 GHz 的部分） |
| Wi-Fi 5 | 802.11ac | 5 GHz | 不支援 |
| Wi-Fi 6 | 802.11ax | 2.4 GHz、5 GHz | 不支援 |

新的 AP 通常也會同時支援舊的標準，所以板子用 802.11n 還是連得上。IoT 裝置傳的資料量很小（一筆溫度只有幾個字），用不到很快的速度，夠穩、夠省電比較重要。

### 2.6 Wi-Fi 的安全與加密

無線電波是往四面八方傳的，附近的人都收得到。如果資料沒有加密，就像在教室裡大聲講話，誰都聽得見。

所以 Wi-Fi 要用**密碼**做兩件事：決定誰可以加入，並且把傳送的資料加密。

| 加密方式 | 現在的狀況 | 說明 |
| :--- | :--- | :--- |
| 沒有加密（開放網路） | 不安全 | 任何人都能連，傳的資料可能被看到 |
| WEP | **已被破解，不要用** | 很早期的作法，幾分鐘就能破解 |
| WPA | 過時 | 用來取代 WEP 的過渡作法 |
| WPA2 | 目前最常見 | 家裡和學校大多用這個 |
| WPA3 | 最新、最安全 | 新的 AP 才有；較新的 ESP32 開發板套件也支援 |

程式裡的 `WiFi.begin(名稱, 密碼)` 適用於 WPA2 和 WPA3 的「個人版」，也就是大家共用一組密碼的那種。

> [!note] 有兩種 Wi-Fi，這支程式連不上
> - **要輸入個人帳號密碼的**（例如學校的教職員、學生帳號登入）：這是「企業版」，需要另外的寫法。
> - **連上後會跳出網頁要你登入或按同意的**（例如有些公共 Wi-Fi）：板子沒有瀏覽器，沒辦法按。
>
> 所以 IoT 作品通常會連一台專門給裝置用的 AP，用一組固定的密碼。

### 2.7 連上之後：領一個 IP 位址

密碼對了、加入網路之後，板子還不能傳資料，因為它還沒有「地址」。

網路上每個裝置都要有一個 **IP 位址**，別人才知道資料要送到哪裡。就像寄信要寫地址一樣。

板子的 IP 位址是誰給的？是 AP 裡面一個叫 **DHCP** 的功能。它的工作就是「發位址」：

1. 板子剛加入網路，喊一聲：「有人可以給我一個位址嗎？」
2. DHCP 回答：「這個給你用。」
3. 板子說：「好，我就用這個。」
4. DHCP 確認：「登記好了。」

DHCP 不只給 IP 位址，還會順便告訴板子另外三件事。這就是你印出來的那四行：

| 項目 | 白話說 | 像什麼 |
| :--- | :--- | :--- |
| IP 位址 | 這塊板子在網路上的地址 | 你家的門牌號碼 |
| 子網路遮罩（Netmask） | 用來判斷「誰和我在同一個網路裡」 | 哪些門牌算同一條巷子 |
| 閘道（Gateway） | 要去外面的網路時，資料要先交給誰 | 巷子口，出去都要經過這裡 |
| DNS | 把網站名稱查成 IP 位址的服務 | 查號台 |

#### 怎麼看 IP 位址和子網路遮罩？

IP 位址是四個數字，用點隔開，每個數字在 0 到 255 之間，例如 `192.168.1.37`。

遮罩 `255.255.255.0` 的意思是：**前三個數字一樣的，就是同一個網路。**

| 位址 | 和 `192.168.1.37` 同一個網路嗎？ | 為什麼 |
| :--- | :--- | :--- |
| `192.168.1.52` | 是 | 前三個數字都是 `192.168.1` |
| `192.168.1.1` | 是 | 前三個數字一樣（這通常是 AP 自己） |
| `192.168.2.37` | 不是 | 第三個數字不一樣 |
| `8.8.8.8` | 不是 | 完全不同 |

同一個網路裡的裝置，可以直接互相傳資料。不同網路的，就要透過閘道轉送。

> [!check] 想一想
> 看看你抄下來的 IP 和 Gateway。它們前三個數字一樣嗎？隔壁同學的板子，IP 和你的差在哪裡？

---

## 3. 階段二：看懂教室的網路（What）

### 3.1 教室的 AP 其實身兼好幾個角色

教室那台 AP 通常是一台「無線分享器」。它不只是發 Wi-Fi 訊號而已，一台機器裡面同時做了好幾件事：

| 角色 | 做什麼 |
| :--- | :--- |
| AP（無線基地台） | 發出 Wi-Fi 訊號，讓裝置連上來 |
| DHCP 伺服器 | 發 IP 位址給連上來的裝置 |
| Router（路由器） | 決定資料要往哪裡送，也就是你看到的 Gateway |
| NAT | 讓很多台裝置共用一個對外的位址 |
| DNS 轉送 | 幫裝置把網站名稱查成 IP 位址 |

所以你印出來的 `Gateway` 和 `DNS` 常常是同一個位址，因為都是這一台機器。

### 3.2 從教室到外面的網路

```mermaid
flowchart TD
    subgraph C["教室裡（同一個網路）"]
        N["你的 NodeMCU-32S<br/>192.168.1.37"]
        P["你的手機或電腦<br/>192.168.1.52"]
        O["同學的板子<br/>192.168.1.41"]
    end
    N --- A
    P --- A
    O --- A
    A["教室的無線分享器<br/>AP + DHCP + Router + NAT<br/>192.168.1.1"]
    A --> S["學校內部網路"]
    S --> F["學校防火牆"]
    F --> I["網際網路 Internet"]
```

圖上的位址只是例子。請把你自己的數字填進下面這張表：

| 位置 | 我的實際數字 | 從哪裡知道 |
| :--- | :--- | :--- |
| 我的板子 | | 階段一印出來的 `IP` |
| 教室分享器 | | 階段一印出來的 `Gateway` |
| 我的手機或電腦 | | 手機：Wi-Fi 設定裡點進目前連線的網路；電腦：網路設定 |
| 同學的板子 | | 問隔壁同學 |

### 3.3 私有位址與 NAT

你抄下來的 IP 大概是 `192.168` 開頭的。這種位址叫做**私有位址**，只在自己的網路裡面有效。全世界有無數個網路都在用 `192.168.1.x`，彼此不會衝突，因為它們不會直接出現在網際網路上。

私有位址有三個範圍：

| 範圍 | 常見在哪裡 |
| :--- | :--- |
| `192.168.x.x` | 家裡、教室的分享器 |
| `10.x.x.x` | 學校、公司的內部網路 |
| `172.16.x.x` 到 `172.31.x.x` | 學校、公司的內部網路 |

那教室裡的裝置要怎麼上網？靠的是 **NAT**。

可以這樣想：教室是一棟大樓，裡面每個人有自己的分機號碼（私有位址），但整棟樓對外只有一支代表號（分享器對外的位址）。

- **從裡面打出去**：總機幫你轉接，對方看到的是代表號。總機會記得這通是誰打的，對方回話時再轉給你。
- **從外面打進來**：對方只知道代表號，不知道要找哪一支分機，總機也不知道要轉給誰，所以接不通。

這就是 NAT 的效果：**裡面的可以連出去，外面的不能主動連進來。**

### 3.4 學校的防火牆

教室的分享器外面，還有學校的網路和**防火牆**。防火牆像校門口的警衛，會檢查進出的資料，把不該進來的擋在外面。

所以你的板子其實在好幾層保護的後面：

| 誰想連你的板子 | 連得到嗎 | 為什麼 |
| :--- | :--- | :--- |
| 同一個教室 Wi-Fi 的手機 | 可以 | 同一個網路，直接連 |
| 學校其他教室的電腦 | 通常不行 | 隔著教室分享器的 NAT |
| 你回家之後用家裡的網路 | 不行 | 隔著 NAT，再加上學校防火牆 |

這是好事：你的板子不會被網路上的陌生人亂連。但這也表示，**現在這個作品只能在教室裡用**。想在家裡看到教室的溫度，要用別的作法，例如讓板子主動把資料送到外面的伺服器（板子連出去是可以的）。

> [!check] 想一想
> 你的手機如果關掉 Wi-Fi、改用行動網路（4G／5G），還能連到教室裡的板子嗎？為什麼？

---

## 4. 階段三：開一個網頁（How）

### 4.1 先動手：讓板子變成網頁伺服器

把程式換成下面這一份，上傳到板子：

```cpp
#include <WiFi.h>
#include <WebServer.h>

const char* WIFI_SSID = "教室WiFi名稱";
const char* WIFI_PASS = "教室WiFi密碼";

WebServer server(80);          // 建立一個網頁伺服器，在 80 號埠等待

void handleRoot() {
  // 有人來要首頁時，印出是誰、要了什麼
  Serial.print("Request from ");
  Serial.print(server.client().remoteIP());
  Serial.print("  path: ");
  Serial.println(server.uri());

  String html = "<!DOCTYPE html><html><head><meta charset='utf-8'>";
  html += "<title>NodeMCU-32S</title></head><body>";
  html += "<h1>Hello from NodeMCU-32S</h1>";
  html += "<p>這個網頁是從一塊開發板送出來的。</p>";
  html += "</body></html>";

  server.send(200, "text/html; charset=utf-8", html);
}

void handleNotFound() {
  server.send(404, "text/plain; charset=utf-8", "404: 找不到這個頁面");
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Open this in your browser: http://");
  Serial.println(WiFi.localIP());

  server.on("/", handleRoot);            // 有人要「/」（首頁）就交給 handleRoot
  server.onNotFound(handleNotFound);     // 其他網址交給 handleNotFound
  server.begin();                        // 伺服器開始服務
}

void loop() {
  server.handleClient();                 // 一直檢查有沒有人來要網頁
}
```

接著這樣做：

1. 看序列埠監控視窗，找到 `http://` 後面那一串位址。
2. 確認你的手機或電腦連的是**同一個教室 Wi-Fi**。
3. 打開瀏覽器，在網址列輸入那一串位址（例如 `http://192.168.1.37`），按下 Enter。
4. 瀏覽器應該會出現「Hello from NodeMCU-32S」。
5. 回頭看序列埠監控視窗，多了什麼？

再試兩件事：

- 在網址後面加上 `/abc`（例如 `http://192.168.1.37/abc`），看看瀏覽器出現什麼。
- 請隔壁同學用他的手機連你的板子，看序列埠印出來的位址有什麼不同。

### 4.2 什麼是 Web Server？

**Web Server（網頁伺服器）**就是一支一直在等的程式：有人來要網頁，它就把網頁送過去。

這裡有兩個角色：

| 角色 | 誰 | 做什麼 |
| :--- | :--- | :--- |
| Client（用戶端） | 你手機上的瀏覽器 | 提出要求：「請給我這個網頁」 |
| Server（伺服器） | 你的 NodeMCU-32S | 回應要求：「好，這是網頁內容」 |

平常你上網，伺服器是遠方機房裡的大電腦。現在伺服器換成你桌上這塊板子，道理完全一樣。

像餐廳點餐：客人（Client）點菜，廚房（Server）出菜。廚房不會自己把菜端給沒點的人，一定是**客人先開口**。

### 4.3 埠號：同一個地址裡的不同窗口

`WebServer server(80)` 裡的 80 叫做**埠號（Port）**。

IP 位址像一棟大樓的地址，埠號像大樓裡的窗口編號。同一台機器可以同時提供好幾種服務，靠埠號分開。

| 埠號 | 通常是什麼服務 |
| :--- | :--- |
| 80 | 網頁（HTTP） |
| 443 | 加密的網頁（HTTPS） |

瀏覽器看到 `http://` 開頭的網址，會自動去找 80 號埠，所以你不用自己打 `:80`。

### 4.4 瀏覽器和板子說了什麼？

瀏覽器和伺服器之間溝通的規則叫做 **HTTP**。它很單純，就是**一問一答**。

```mermaid
sequenceDiagram
    participant U as 你
    participant B as 瀏覽器（Client）
    participant S as NodeMCU-32S（Server）
    U->>B: 輸入 http://192.168.1.37 按 Enter
    B->>S: 先建立連線（找到 80 號埠）
    B->>S: 請求：GET /
    Note over S: server.handleClient() 發現有人來<br/>交給 handleRoot() 處理
    S-->>B: 回應：200 OK ＋ 網頁內容
    B->>U: 把內容排版後顯示在畫面上
```

**瀏覽器送出的請求**大概長這樣（瀏覽器自動幫你寫好的）：

```text
GET / HTTP/1.1
Host: 192.168.1.37
```

| 這一段 | 意思 |
| :--- | :--- |
| `GET` | 我要「拿」資料 |
| `/` | 我要的是首頁。如果你打 `/abc`，這裡就是 `/abc` |
| `Host` | 我要找的是這一台 |

**板子送回的回應**大概長這樣：

```text
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8

<!DOCTYPE html><html>...（網頁內容）...</html>
```

| 這一段 | 意思 | 對應程式 |
| :--- | :--- | :--- |
| `200 OK` | 狀態碼：成功，東西在這裡 | `server.send(200, ...)` |
| `Content-Type` | 我給你的是哪一種資料（這裡是網頁） | `"text/html; charset=utf-8"` |
| 後面的內容 | 網頁本身（HTML） | `html` 這個字串 |

常見的狀態碼：

| 狀態碼 | 意思 | 你剛才什麼時候看到 |
| :--- | :--- | :--- |
| 200 | 成功 | 打開首頁 |
| 404 | 找不到這個頁面 | 網址後面加 `/abc` |
| 500 | 伺服器自己出錯了 | （這次沒有） |

### 4.5 程式和這段對話怎麼對起來？

| 程式 | 它在做什麼 |
| :--- | :--- |
| `WebServer server(80);` | 準備一個伺服器，在 80 號埠等 |
| `server.on("/", handleRoot);` | 登記：有人要 `/`，就叫 `handleRoot` 來處理 |
| `server.onNotFound(handleNotFound);` | 登記：要的東西沒有登記過，就回 404 |
| `server.begin();` | 開始營業 |
| `server.handleClient();` | 看一下門口有沒有客人。放在 `loop()` 裡，所以會一直看 |
| `server.send(200, 類型, 內容);` | 把回應送回去 |

> [!important] `loop()` 裡不要放很長的 `delay()`
> `server.handleClient()` 要一直被執行，板子才會發現有人來要網頁。如果 `loop()` 裡有 `delay(5000)`，這 5 秒內瀏覽器就只能一直等。

### 4.6 瀏覽器到底做了哪些事？

你只是打了一串網址、按下 Enter，瀏覽器其實做了五件事：

| 順序 | 瀏覽器做的事 | 這次的情況 |
| :--- | :--- | :--- |
| 1 | 看懂網址：用什麼規則、找誰、要什麼 | `http`、`192.168.1.37`、`/` |
| 2 | 如果網址是名稱，先問 DNS 查出 IP 位址 | 這次直接打 IP，所以跳過 |
| 3 | 和那個位址的 80 號埠建立連線 | 連到你的板子 |
| 4 | 送出請求，等待回應 | `GET /` → `200 OK` |
| 5 | 把收到的 HTML 排版，畫到螢幕上 | 你看到標題和文字 |

第 2 步的 DNS 就是階段一印出來的那一項。平常你打 `www.google.com`，瀏覽器不知道它在哪裡，要先問 DNS：「這個名字的 IP 位址是多少？」拿到位址之後才能連線。

### 4.7 HTTP 和 HTTPS 差在哪？

| | HTTP | HTTPS |
| :--- | :--- | :--- |
| 資料有加密嗎 | 沒有，內容是明碼 | 有，別人看到的是亂碼 |
| 能確認對方是誰嗎 | 不能 | 可以，靠憑證證明身分 |
| 埠號 | 80 | 443 |
| 網址列 | 可能顯示「不安全」 | 有鎖頭圖示 |

你的板子現在用的是 **HTTP**。也就是說，同一個 Wi-Fi 裡的人如果去攔截，是看得到網頁內容的。

這次傳的只是溫濕度，被看到沒關係。但如果網頁要輸入密碼，或是可以控制電器開關，只用 HTTP 就不夠安全了。

---

## 5. 階段四：第一個 IoT 作品——網頁和 OLED 一起顯示溫濕度（Practice）

### 5.1 這個作品怎麼運作

```mermaid
flowchart LR
    D["DHT22<br/>GPIO16"] -->|每 2 秒讀一次| N["NodeMCU-32S"]
    N -->|I²C：GPIO21、GPIO22| O["OLED<br/>顯示 IP 和溫濕度"]
    N <-->|Wi-Fi：HTTP 一問一答| P["手機瀏覽器<br/>顯示溫濕度網頁"]
```

板子同時做三件事：

1. 每 2 秒讀一次 DHT22，把最新的溫濕度記下來。
2. 把 IP 位址和溫濕度畫在 OLED 上。這樣不用開電腦，也知道網址要打什麼。
3. 一直等瀏覽器來要網頁，有人來就把最新的數字放進網頁送回去。

### 5.2 完整程式

```cpp
#include <WiFi.h>
#include <WebServer.h>
#include <Wire.h>
#include <U8g2lib.h>
#include <Adafruit_Sensor.h>
#include <DHT.h>
#include <DHT_U.h>

// ---------- 設定區 ----------
const char* WIFI_SSID = "教室WiFi名稱";
const char* WIFI_PASS = "教室WiFi密碼";

#define DHTPIN  16             // DHT22 的 DATA 接 GPIO16
#define DHTTYPE DHT22
const unsigned long READ_INTERVAL_MS = 2000;   // DHT22 至少隔 2 秒才能再讀

// ---------- 建立三個「幫手」 ----------
// OLED 使用 ESP32 預設的 I2C 腳位：SDA = GPIO21、SCL = GPIO22
U8G2_SSD1306_128X64_NONAME_1_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);
DHT_Unified dht(DHTPIN, DHTTYPE);
WebServer server(80);

// ---------- 最新的量測結果 ----------
float currentTemp = NAN;       // NAN 代表「還沒有可用的數字」
float currentHumi = NAN;
unsigned long lastSensorRead = 0;

// ---------- 讀一次 DHT22 ----------
void readDHTSensor() {
  sensors_event_t event;

  dht.temperature().getEvent(&event);
  currentTemp = event.temperature;          // 讀取失敗時會是 NAN

  dht.humidity().getEvent(&event);
  currentHumi = event.relative_humidity;    // 讀取失敗時會是 NAN
}

// ---------- 把畫面畫到 OLED ----------
void drawScreen() {
  u8g2.firstPage();
  do {
    u8g2.setFont(u8g2_font_6x10_tf);
    u8g2.setCursor(0, 12);
    u8g2.print(WiFi.localIP());

    if (isnan(currentTemp) || isnan(currentHumi)) {
      u8g2.drawStr(0, 34, "DHT ERROR");
    } else {
      u8g2.setCursor(0, 34);
      u8g2.print("Temp: ");
      u8g2.print(currentTemp, 1);
      u8g2.print(" C");
      u8g2.setCursor(0, 52);
      u8g2.print("Humi: ");
      u8g2.print(currentHumi, 1);
      u8g2.print(" %");
    }
  } while (u8g2.nextPage());
}

// ---------- 有人要首頁時，回一張網頁 ----------
void handleRoot() {
  String html = "<!DOCTYPE html><html><head><meta charset='utf-8'>";
  html += "<meta http-equiv='refresh' content='5'>";     // 每 5 秒自動重新整理
  html += "<title>教室溫濕度</title></head><body>";
  html += "<h1>教室溫濕度</h1>";

  if (isnan(currentTemp) || isnan(currentHumi)) {
    html += "<p>感測器讀取失敗，請檢查接線。</p>";
  } else {
    html += "<p>溫度：" + String(currentTemp, 1) + " °C</p>";
    html += "<p>濕度：" + String(currentHumi, 1) + " %</p>";
  }

  html += "</body></html>";
  server.send(200, "text/html; charset=utf-8", html);
}

void handleNotFound() {
  server.send(404, "text/plain; charset=utf-8", "404: 找不到這個頁面");
}

void setup() {
  Serial.begin(115200);
  dht.begin();
  u8g2.begin();

  // 1. 連上 Wi-Fi（階段一）
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Open: http://");
  Serial.println(WiFi.localIP());

  // 2. 啟動網頁伺服器（階段三）
  server.on("/", handleRoot);
  server.onNotFound(handleNotFound);
  server.begin();

  drawScreen();
}

void loop() {
  server.handleClient();                       // 一直看有沒有人來要網頁

  if (millis() - lastSensorRead >= READ_INTERVAL_MS) {
    lastSensorRead = millis();
    readDHTSensor();
    drawScreen();
  }
}
```

### 5.3 程式解說

**開頭：引入程式庫**

| 程式庫 | 負責什麼 |
| :--- | :--- |
| `WiFi.h` | 連上 Wi-Fi |
| `WebServer.h` | 當網頁伺服器 |
| `Wire.h` | I²C 通訊（OLED 用的） |
| `U8g2lib.h` | 在 OLED 上畫字 |
| `Adafruit_Sensor.h`、`DHT.h`、`DHT_U.h` | 讀 DHT22 |

OLED 和 DHT22 的寫法，和你之前做溫濕度顯示器時用的一樣。這次新加的只有前兩個。

**設定區：把會改的東西集中放**

Wi-Fi 名稱、密碼、腳位都放在最上面。以後要換教室、換腳位，只要改這裡。

**最新的量測結果：用變數記住**

`currentTemp` 和 `currentHumi` 放在所有函式的外面，所以 `readDHTSensor()`、`drawScreen()`、`handleRoot()` 都讀得到同一份數字。

一開始設成 `NAN`，意思是「還沒有量到」。`isnan()` 用來檢查數字是不是 `NAN`。DHT22 讀取失敗時，程式庫給的也是 `NAN`，所以同一個檢查可以處理兩種狀況。

**`setup()`：開機時做一次**

依序做三件事：啟動感測器和 OLED、連上 Wi-Fi、啟動網頁伺服器。這和階段一、階段三的程式是一樣的，只是放在一起。

**`loop()`：一直重複**

| 程式 | 做什麼 |
| :--- | :--- |
| `server.handleClient();` | 每一圈都看一下有沒有人要網頁 |
| `if (millis() - lastSensorRead >= READ_INTERVAL_MS)` | 距離上次讀感測器，超過 2 秒了嗎？ |
| `readDHTSensor();`、`drawScreen();` | 超過了才讀，然後更新 OLED |

這裡**沒有用 `delay(2000)`**。`millis()` 會回傳開機到現在過了幾毫秒，用它來算「是不是該讀了」，沒到時間就直接跳過。這樣 `loop()` 可以跑得很快，瀏覽器一來要網頁，板子馬上就能回應。

**`handleRoot()`：把數字放進網頁**

網頁內容是一段一段接起來的字串。`String(currentTemp, 1)` 把數字轉成文字，保留一位小數。

`<meta http-equiv='refresh' content='5'>` 這一行是告訴瀏覽器：每 5 秒重新要一次網頁。所以你不用自己按重新整理，數字也會更新。每更新一次，就是一次完整的 HTTP 一問一答。

### 5.4 驗收

| 檢查項目 | 通過了嗎 |
| :--- | :--- |
| OLED 第一行顯示板子的 IP 位址 | |
| OLED 顯示溫度和濕度，而且每隔幾秒會更新 | |
| 手機瀏覽器輸入 OLED 上的位址，看得到溫濕度網頁 | |
| 對著 DHT22 哈氣，網頁上的濕度在幾秒內上升 | |
| 拔掉 DHT22 的 DATA 線，OLED 顯示 `DHT ERROR`，網頁顯示讀取失敗 | |
| 兩支手機同時打開網頁，都看得到 | |

### 5.5 練習

1. **改網頁內容**：在網頁上加一行你的座號和姓名。
2. **改更新速度**：把自動重新整理從 5 秒改成 2 秒。瀏覽器每分鐘會向板子要幾次網頁？
3. **加一個新頁面**：新增 `/about`，顯示板子的 IP 位址和 Wi-Fi 訊號強度。提示：仿照 `handleRoot` 再寫一個函式，並用 `server.on("/about", ...)` 登記；訊號強度用 `WiFi.RSSI()`。
4. **加上判斷**：溫度超過 28 °C 時，在網頁上多顯示一行「有點熱」。
5. **畫出資料的路徑**：畫一張圖，說明一筆溫度怎麼從 DHT22 走到你手機的螢幕上。圖上要標出：感測器、板子、教室 AP、手機，以及每一段用的是什麼方式（單線訊號、Wi-Fi、HTTP）。

---

## 6. 階段五：改用 WebSocket——即時更新，還能控制 GPIO（How & Practice）

### 6.1 HTTP 哪裡不夠用？

階段四的網頁可以用，但有兩個地方不太方便：

| 不方便的地方 | 原因 |
| :--- | :--- |
| 數字不是即時的 | 網頁每 5 秒才重新要一次。溫度變了，最慢要等 5 秒才看得到 |
| 每次都整頁重來 | 只是要更新兩個數字，卻要把整張網頁重新傳一遍 |

根本的原因是 HTTP 的規則：**一定是瀏覽器先問，伺服器才能答。** 板子就算量到新的溫度，也不能主動告訴瀏覽器，只能等瀏覽器下次來問。

現在我們還想多做一件事：在網頁上按按鈕，控制板子上的一顆 LED。按下去要馬上有反應，而且所有打開網頁的人都要同時看到燈的狀態。

這時候就需要另一種溝通方式：**WebSocket**。

### 6.2 WebSocket 是什麼？

用講電話來比喻：

| | HTTP | WebSocket |
| :--- | :--- | :--- |
| 像什麼 | 傳簡訊：你問一句，對方回一句，然後就結束 | 講電話：接通之後不掛斷，兩邊隨時都能開口 |
| 誰可以先說話 | 只有瀏覽器 | 瀏覽器和伺服器都可以 |
| 連線 | 問完答完就斷開 | 一直保持連著，直到其中一邊掛斷 |
| 每次傳多少 | 整個請求和整張網頁 | 只傳需要的那一小段訊息 |
| 網址開頭 | `http://` | `ws://` |
| 適合做什麼 | 拿網頁、拿圖片 | 即時數字、聊天室、遠端控制 |

WebSocket 並不是取代 HTTP。網頁本身（HTML）還是用 HTTP 拿的；網頁打開之後，裡面的程式再另外開一條 WebSocket 連線，用來傳即時的資料。

### 6.3 WebSocket 是怎麼連上的？

WebSocket 的連線分成三個階段：

```mermaid
sequenceDiagram
    participant B as 瀏覽器
    participant S as NodeMCU-32S
    Note over B,S: 階段 1：握手（借用 HTTP 的格式開口）
    B->>S: GET / ，並附上「Upgrade: websocket」
    S-->>B: 101 Switching Protocols（好，改用 WebSocket）
    Note over B,S: 階段 2：連線保持著，兩邊隨時可以傳訊息
    S-->>B: {"temp":25.3,"humi":60.1,"led":0}
    S-->>B: {"temp":25.4,"humi":60.0,"led":0}
    B->>S: ON
    S-->>B: {"temp":25.4,"humi":60.0,"led":1}
    Note over B,S: 階段 3：其中一邊關閉，連線結束
    B->>S: 關閉（例如把網頁關掉）
```

**階段 1：握手。** 瀏覽器先送出一個長得很像 HTTP 的請求，但多了兩行，意思是「我想把這條連線升級成 WebSocket」：

```text
GET / HTTP/1.1
Host: 192.168.1.37:81
Upgrade: websocket
Connection: Upgrade
```

伺服器如果同意，就回答：

```text
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
```

你在階段三看過狀態碼 `200`（成功）和 `404`（找不到）。這裡的 `101` 意思是「切換規則」：從這一刻起，這條連線不再用 HTTP 的一問一答了。

**階段 2：自由傳訊息。** 連線保持著，兩邊想說話就說話，不用等對方先問。每一則訊息都很短，只有內容本身。

**階段 3：關閉。** 瀏覽器關掉網頁，或板子斷電、斷網，連線就結束。

### 6.4 這次的作品怎麼設計

```mermaid
flowchart LR
    D["DHT22<br/>GPIO16"] --> N["NodeMCU-32S"]
    N --> O["OLED"]
    N --> L["LED<br/>GPIO32"]
    N -->|"80 號埠：HTTP<br/>送出網頁（只送一次）"| P["手機瀏覽器"]
    N <-->|"81 號埠：WebSocket<br/>溫濕度、LED 狀態、開關指令"| P
```

板子上同時開兩個服務，用埠號分開：

| 埠號 | 規則 | 負責什麼 |
| :--- | :--- | :--- |
| 80 | HTTP | 瀏覽器第一次來的時候，把網頁送過去 |
| 81 | WebSocket | 網頁打開之後，持續傳即時的資料和指令 |

兩邊傳的訊息格式，我們自己訂：

| 方向 | 訊息內容 | 例子 |
| :--- | :--- | :--- |
| 板子 → 瀏覽器 | 目前的溫度、濕度、LED 狀態 | `{"temp":25.3,"humi":60.1,"led":1}` |
| 瀏覽器 → 板子 | 開燈或關燈的指令 | `ON` 或 `OFF` |

板子送出的格式叫做 **JSON**，是網路上很常見的資料寫法：用大括號包起來，裡面是一組一組的「名稱：值」。瀏覽器裡的程式可以很容易地把它拆開來用。

### 6.5 多接一顆 LED

在原本的接線上，多加一顆 LED 和一個電阻：

| 元件 | 接法 |
| :--- | :--- |
| LED 長腳（正極） | 接 GPIO32 |
| LED 短腳（負極） | 接 220 Ω 電阻的一端 |
| 220 Ω 電阻的另一端 | 接 GND |

另外要多安裝一個程式庫：在程式庫管理員搜尋 **WebSockets**，安裝作者是 Markus Sattler 的那一個。

### 6.6 完整程式

和階段四相比，新增或改動的地方都用 `// ★` 標出來了。

```cpp
#include <WiFi.h>
#include <WebServer.h>
#include <WebSocketsServer.h>      // ★ 新增：WebSocket 伺服器
#include <Wire.h>
#include <U8g2lib.h>
#include <Adafruit_Sensor.h>
#include <DHT.h>
#include <DHT_U.h>

// ---------- 設定區 ----------
const char* WIFI_SSID = "教室WiFi名稱";
const char* WIFI_PASS = "教室WiFi密碼";

#define DHTPIN  16
#define DHTTYPE DHT22
#define LED_PIN 32                 // ★ 新增：要控制的 LED
const unsigned long READ_INTERVAL_MS = 2000;

// ---------- 建立「幫手」 ----------
U8G2_SSD1306_128X64_NONAME_1_HW_I2C u8g2(U8G2_R0, /* reset=*/ U8X8_PIN_NONE);
DHT_Unified dht(DHTPIN, DHTTYPE);
WebServer server(80);              // HTTP：負責送出網頁
WebSocketsServer webSocket(81);    // ★ 新增：WebSocket，負責即時訊息

// ---------- 目前的狀態 ----------
float currentTemp = NAN;
float currentHumi = NAN;
bool  ledOn = false;               // ★ 新增：LED 現在是亮還是滅
unsigned long lastSensorRead = 0;

// ---------- ★ 網頁內容（HTML ＋ 瀏覽器裡執行的 JavaScript） ----------
const char INDEX_HTML[] = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>教室溫濕度</title>
</head>
<body>
  <h1>教室溫濕度</h1>
  <p>連線狀態：<span id="status">連線中</span></p>
  <p>溫度：<span id="temp">--</span> °C</p>
  <p>濕度：<span id="humi">--</span> %</p>
  <p>LED：<span id="led">--</span></p>
  <button onclick="sendCmd('ON')">開燈</button>
  <button onclick="sendCmd('OFF')">關燈</button>

  <script>
    // 1. 開一條 WebSocket 連線，連到同一塊板子的 81 號埠
    var ws = new WebSocket('ws://' + location.hostname + ':81/');

    // 2. 連上、斷線時，更新畫面上的狀態文字
    ws.onopen  = function () { document.getElementById('status').textContent = '已連線'; };
    ws.onclose = function () { document.getElementById('status').textContent = '已中斷'; };

    // 3. 板子傳訊息來的時候，把數字填到畫面上
    ws.onmessage = function (event) {
      var data = JSON.parse(event.data);
      document.getElementById('temp').textContent = (data.temp === null) ? '--' : data.temp.toFixed(1);
      document.getElementById('humi').textContent = (data.humi === null) ? '--' : data.humi.toFixed(1);
      document.getElementById('led').textContent  = data.led ? '亮' : '滅';
    };

    // 4. 按下按鈕時，把指令傳給板子
    function sendCmd(cmd) {
      if (ws.readyState === 1) { ws.send(cmd); }
    }
  </script>
</body>
</html>
)rawliteral";

// ---------- 讀一次 DHT22 ----------
void readDHTSensor() {
  sensors_event_t event;
  dht.temperature().getEvent(&event);
  currentTemp = event.temperature;
  dht.humidity().getEvent(&event);
  currentHumi = event.relative_humidity;
}

// ---------- 把畫面畫到 OLED ----------
void drawScreen() {
  u8g2.firstPage();
  do {
    u8g2.setFont(u8g2_font_6x10_tf);
    u8g2.setCursor(0, 12);
    u8g2.print(WiFi.localIP());

    if (isnan(currentTemp) || isnan(currentHumi)) {
      u8g2.drawStr(0, 28, "DHT ERROR");
    } else {
      u8g2.setCursor(0, 28);
      u8g2.print("Temp: ");
      u8g2.print(currentTemp, 1);
      u8g2.print(" C");
      u8g2.setCursor(0, 44);
      u8g2.print("Humi: ");
      u8g2.print(currentHumi, 1);
      u8g2.print(" %");
    }
    u8g2.drawStr(0, 60, ledOn ? "LED : ON" : "LED : OFF");   // ★ 新增
  } while (u8g2.nextPage());
}

// ---------- ★ 把目前的狀態組成一則訊息 ----------
String makeMessage() {
  String msg = "{\"temp\":";
  msg += isnan(currentTemp) ? String("null") : String(currentTemp, 1);
  msg += ",\"humi\":";
  msg += isnan(currentHumi) ? String("null") : String(currentHumi, 1);
  msg += ",\"led\":";
  msg += ledOn ? "1" : "0";
  msg += "}";
  return msg;
}

// ---------- ★ 把目前的狀態傳給「所有」連線中的瀏覽器 ----------
void broadcastState() {
  String msg = makeMessage();
  webSocket.broadcastTXT(msg);
}

// ---------- ★ 開燈或關燈 ----------
void setLed(bool on) {
  ledOn = on;
  digitalWrite(LED_PIN, on ? HIGH : LOW);
}

// ---------- ★ WebSocket 有事情發生時，程式庫會呼叫這個函式 ----------
void onWebSocketEvent(uint8_t num, WStype_t type, uint8_t* payload, size_t length) {
  switch (type) {
    case WStype_CONNECTED: {              // 有瀏覽器連上來
      Serial.printf("[%u] connected\n", num);
      String msg = makeMessage();
      webSocket.sendTXT(num, msg);        // 馬上把目前的狀態告訴它
      break;
    }
    case WStype_DISCONNECTED:             // 有瀏覽器離開
      Serial.printf("[%u] disconnected\n", num);
      break;

    case WStype_TEXT: {                   // 收到瀏覽器傳來的文字
      String cmd = "";
      for (size_t i = 0; i < length; i++) {
        cmd += (char)payload[i];
      }
      Serial.printf("[%u] command: %s\n", num, cmd.c_str());

      if (cmd == "ON") {
        setLed(true);
      } else if (cmd == "OFF") {
        setLed(false);
      } else {
        break;                            // 看不懂的指令，不做任何事
      }
      drawScreen();
      broadcastState();                   // 告訴所有人：LED 的狀態變了
      break;
    }
    default:
      break;
  }
}

// ---------- HTTP：有人要首頁時，把網頁送過去 ----------
void handleRoot() {
  server.send(200, "text/html; charset=utf-8", INDEX_HTML);
}

void handleNotFound() {
  server.send(404, "text/plain; charset=utf-8", "404: 找不到這個頁面");
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_PIN, OUTPUT);               // ★ 新增
  setLed(false);                          // ★ 新增：開機時先關燈
  dht.begin();
  u8g2.begin();

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Open: http://");
  Serial.println(WiFi.localIP());

  server.on("/", handleRoot);
  server.onNotFound(handleNotFound);
  server.begin();

  webSocket.begin();                      // ★ 新增：WebSocket 開始服務
  webSocket.onEvent(onWebSocketEvent);    // ★ 新增：登記「有事情時叫誰處理」

  drawScreen();
}

void loop() {
  server.handleClient();                  // 看有沒有人要網頁（HTTP）
  webSocket.loop();                       // ★ 新增：處理 WebSocket 的連線和訊息

  if (millis() - lastSensorRead >= READ_INTERVAL_MS) {
    lastSensorRead = millis();
    readDHTSensor();
    drawScreen();
    broadcastState();                     // ★ 新增：量到新數字就主動送出去
  }
}
```

### 6.7 程式解說

**板子這一邊：多了五樣東西**

| 新增的程式 | 做什麼 |
| :--- | :--- |
| `WebSocketsServer webSocket(81);` | 準備一個 WebSocket 伺服器，在 81 號埠等 |
| `webSocket.begin();`、`webSocket.onEvent(...)` | 開始服務，並登記：有事情發生時，叫 `onWebSocketEvent` 處理 |
| `webSocket.loop();` | 放在 `loop()` 裡，一直處理連線和訊息。和 `server.handleClient()` 是同樣的道理 |
| `webSocket.broadcastTXT(msg);` | 把訊息傳給**所有**連線中的瀏覽器 |
| `webSocket.sendTXT(num, msg);` | 把訊息只傳給**某一個**瀏覽器。`num` 是那條連線的編號 |

**`onWebSocketEvent`：三種狀況**

| 狀況 | 什麼時候發生 | 程式怎麼處理 |
| :--- | :--- | :--- |
| `WStype_CONNECTED` | 有瀏覽器連上來 | 馬上把目前的狀態傳給它，不用等下一次量測 |
| `WStype_DISCONNECTED` | 有瀏覽器離開 | 在序列埠印出來 |
| `WStype_TEXT` | 收到文字訊息 | 檢查是不是 `ON` 或 `OFF`，是的話改變 LED，再通知所有人 |

注意程式只認得 `ON` 和 `OFF`。其他的內容一律不處理。**從網路上收到的東西，都要先檢查再使用**，這是寫連網程式的基本習慣。

**階段四和階段五，最大的差別在這一行**

```cpp
broadcastState();     // 量到新數字就主動送出去
```

階段四的板子只能等瀏覽器來問。現在板子每量到一次新數字，就**主動**傳給所有人。這就是 WebSocket 帶來的改變。

**瀏覽器這一邊：網頁裡的 JavaScript**

`INDEX_HTML` 裡 `<script>` 包起來的部分，不是在板子上執行的。它會跟著網頁一起送到手機，由**手機的瀏覽器**執行。

| 網頁裡的程式 | 做什麼 |
| :--- | :--- |
| `new WebSocket('ws://' + location.hostname + ':81/')` | 向同一塊板子的 81 號埠開一條 WebSocket 連線。`location.hostname` 就是網址列上的那個 IP |
| `ws.onopen`、`ws.onclose` | 連上、斷線時要做的事 |
| `ws.onmessage` | 收到板子的訊息時要做的事：拆開 JSON，把數字填到畫面上 |
| `ws.send(cmd)` | 把 `ON` 或 `OFF` 傳給板子 |

所以畫面上的數字會變，不是因為網頁重新載入，而是 JavaScript 只把那幾個數字換掉。

**按下「開燈」之後，發生了什麼？**

```mermaid
sequenceDiagram
    participant A as 手機 A
    participant S as NodeMCU-32S
    participant C as 手機 B
    A->>S: ON
    Note over S: onWebSocketEvent 收到文字<br/>setLed(true)，LED 亮起來
    S-->>A: {"temp":25.4,"humi":60.0,"led":1}
    S-->>C: {"temp":25.4,"humi":60.0,"led":1}
    Note over A,C: 兩支手機的畫面同時顯示「亮」
```

### 6.8 驗收

| 檢查項目 | 通過了嗎 |
| :--- | :--- |
| 網頁上的「連線狀態」顯示「已連線」 | |
| 溫濕度大約每 2 秒更新一次，而且網頁沒有整頁閃動 | |
| 按「開燈」，LED 馬上亮；按「關燈」，LED 馬上滅 | |
| OLED 上的 LED 狀態跟著改變 | |
| 兩支手機同時打開網頁，其中一支按按鈕，另一支的畫面也跟著變 | |
| 序列埠監控視窗會印出誰連上來、收到什麼指令 | |
| 把板子的 USB 線拔掉，網頁的「連線狀態」變成「已中斷」 | |

### 6.9 比一比：階段四和階段五

| | 階段四（只用 HTTP） | 階段五（HTTP ＋ WebSocket） |
| :--- | :--- | :--- |
| 數字怎麼更新 | 瀏覽器每 5 秒重新要整張網頁 | 板子量到新數字就主動送 |
| 更新時傳多少資料 | 整張網頁 | 一行 JSON |
| 能不能控制板子 | 這個版本不能 | 可以，按按鈕就傳指令 |
| 多人同時看 | 各看各的，不同步 | 所有人同時收到同樣的狀態 |
| 程式複雜度 | 簡單 | 多了事件處理和 JavaScript |

沒有哪一種一定比較好。只是偶爾看一下數字，HTTP 就夠了；要即時、要雙向，才需要 WebSocket。

### 6.10 練習

1. **加一個切換按鈕**：新增一個「切換」按鈕，送出 `TOGGLE`。板子收到後，燈亮就關、燈滅就開。
2. **改更新速度**：DHT22 最快 2 秒讀一次。如果希望 LED 狀態每 1 秒就廣播一次，但感測器仍然 2 秒讀一次，程式要怎麼改？
3. **試試看不懂的指令**：在 `sendCmd` 裡故意送出 `HELLO`。板子的序列埠印出什麼？LED 有變化嗎？為什麼要這樣設計？
4. **想一想安全**：現在任何連上教室 Wi-Fi 的人，只要知道板子的 IP，就能開關這顆燈。如果這顆燈換成教室的電扇或門鎖，會有什麼問題？你會想加上什麼保護？

---

## 7. 常見問題（Q&A / Troubleshooting）

**Q1：序列埠一直印點點，連不上 Wi-Fi。**
依序檢查：Wi-Fi 名稱有沒有打錯（大小寫、空格都要一樣）、密碼對不對、這個 Wi-Fi 是不是 2.4 GHz、板子離 AP 會不會太遠。

**Q2：編譯時出現找不到 `wifi.h` 或 `webserver.h`。**
檔名的大小寫要完全正確：`WiFi.h`、`WebServer.h`。另外確認開發板選的是 NodeMCU-32S，而不是 Arduino Uno。

**Q3：序列埠印出一堆亂碼。**
監控視窗右下角的鮑率要選 115200，和程式裡的 `Serial.begin(115200)` 一樣。

**Q4：板子連上了，但手機瀏覽器打不開網頁。**
這是最常遇到的問題，請照順序檢查：

| 檢查 | 怎麼確認 |
| :--- | :--- |
| 手機和板子是同一個 Wi-Fi 嗎 | 手機的 Wi-Fi 設定裡，名稱要和程式裡的一樣 |
| 手機是不是偷偷改用行動網路 | 先把行動數據關掉再試 |
| 網址有沒有打對 | 要打 `http://` 開頭，不是 `https://` |
| IP 位址是不是變了 | 重新看一次序列埠或 OLED 上的位址 |
| AP 有沒有開「用戶端隔離」 | 這個功能會讓同一個 Wi-Fi 的裝置互相連不到，請老師確認 |

**Q5：昨天的網址今天不能用了。**
IP 位址是 DHCP 發的，不保證每次都一樣。每次開機都要重新看一次位址。這也是為什麼要把 IP 顯示在 OLED 上。

**Q6：網頁上的中文變成亂碼。**
檢查兩個地方有沒有寫 `utf-8`：HTML 裡的 `<meta charset='utf-8'>`，以及 `server.send()` 裡的 `charset=utf-8`。

**Q7：OLED 或網頁一直顯示讀取失敗。**
檢查 DHT22 的三條線：VCC 接 3V3、GND 接 GND、DATA 接 GPIO16。也確認程式裡的 `DHTTYPE` 是 `DHT22`，不是 `DHT11`。

**Q7-1：OLED 的畫面往旁邊偏，或邊緣有一條雜訊。**
1.3 吋的 OLED 模組，晶片可能是 SH1106 而不是 SSD1306。把建構式那一行開頭的 `U8G2_SSD1306_128X64_NONAME_1_HW_I2C` 改成 `U8G2_SH1106_128X64_NONAME_1_HW_I2C` 再試。

**Q8：網頁要等很久才出來。**
檢查 `loop()` 裡有沒有加了很長的 `delay()`。有的話改用 `millis()` 的寫法。

**Q9：階段五的網頁打得開，但「連線狀態」一直是「連線中」或「已中斷」。**
網頁是從 80 號埠拿的，WebSocket 走的是 81 號埠。檢查程式裡有沒有 `webSocket.begin()`，以及 `loop()` 裡有沒有 `webSocket.loop()`。少了後面那一行，板子就不會處理 WebSocket。

**Q10：編譯時出現找不到 `WebSocketsServer.h`。**
還沒安裝 WebSockets 程式庫。到程式庫管理員搜尋 WebSockets，安裝作者是 Markus Sattler 的那一個。

**Q11：按了按鈕，LED 沒有反應。**
先看序列埠有沒有印出 `command: ON`。有印出來，代表指令有收到，問題在接線：檢查 LED 的長腳是不是接 GPIO32、有沒有接電阻和 GND、LED 有沒有插反。沒印出來，代表指令沒送到，回頭檢查 Q9。

**Q12：我回家之後，可以用家裡的電腦連教室的板子嗎？**
不行。原因在第 3.3、3.4 節：板子在教室分享器的 NAT 和學校防火牆後面，外面的人沒辦法主動連進來。

---

## 8. 學習總結（Summary）

### 我知道了

- Wi-Fi 用無線電波傳資料。裝置要先用名稱（SSID）找到 AP，再用密碼加入。
- NodeMCU-32S 只能用 2.4 GHz。加密方式要用 WPA2 或 WPA3，WEP 已經不安全。
- 加入網路後，DHCP 會發給裝置 IP 位址，並告訴它子網路遮罩、閘道和 DNS。
- 教室的分享器同時是 AP、DHCP、路由器和 NAT。NAT 讓裡面的裝置可以連出去，外面的不能主動連進來。
- Web Server 是等別人來要資料的程式。瀏覽器是 Client，板子是 Server。
- HTTP 是一問一答：瀏覽器送出請求（例如 `GET /`），伺服器回應狀態碼（例如 `200`）和內容。
- HTTP 沒有加密，HTTPS 有加密而且能確認對方身分。
- WebSocket 先用 HTTP 的格式握手（`101`），之後連線保持著，瀏覽器和伺服器都能主動傳訊息。

### 我會做了

- 用 `WiFi.begin()` 讓板子連上 Wi-Fi，並印出它的網路設定。
- 看懂 IP 位址、遮罩、閘道，判斷兩個裝置是不是在同一個網路。
- 用 `WebServer` 讓板子回應瀏覽器的請求。
- 用 `millis()` 安排讀取感測器的時間，不讓網頁伺服器被卡住。
- 做出一個能在 OLED 和網頁上同時顯示溫濕度的作品。
- 用 WebSocket 讓網頁即時更新，並從網頁控制一顆 LED。

一張表把整個過程串起來：

| 你做的事 | 程式 | 網路上發生的事 |
| :--- | :--- | :--- |
| 板子開機 | `WiFi.begin()` | 找到 AP、驗證密碼、加入網路 |
| 板子拿到位址 | `WiFi.localIP()` | DHCP 發 IP、遮罩、閘道、DNS |
| 板子開始等待 | `server.begin()` | 在 80 號埠等別人連線 |
| 你在瀏覽器打網址 | `server.handleClient()` | 瀏覽器連線，送出 `GET /` |
| 網頁出現 | `server.send(200, ...)` | 板子回應 `200 OK` 和網頁內容 |
| 網頁上的數字自己更新 | `webSocket.broadcastTXT()` | 板子透過 WebSocket 主動送出一則訊息 |
| 你按下「開燈」 | `onWebSocketEvent()` | 瀏覽器透過 WebSocket 送出 `ON`，板子改變 GPIO32 |

---

## 9. 延伸問題與應用（Extension & Application）

**回頭想想（反思性問題）**

- 做這份教材之前，你覺得「連上 Wi-Fi」是一件事。現在你會把它分成哪幾個步驟？
- 你以前打開網頁時，有想過瀏覽器和伺服器之間在說什麼嗎？現在你會怎麼跟同學解釋？

**生活裡的例子（真實應用情境）**

- 家裡的網路攝影機、智慧插座，為什麼在外面用手機也看得到、控制得了？它們和你的板子（只能在教室裡連）差在哪裡？提示：想想是誰主動連誰。
- 學校想在每間教室放一塊板子量溫度，再用一個網頁看全校的資料。只靠今天學的作法夠嗎？還缺什麼？

**和其他議題的關係（跨領域連結）**

- 資訊安全：你的網頁沒有密碼，同一個 Wi-Fi 的人都能看，也都能按開關。如果 LED 換成教室的電燈或門鎖，你會加上哪些保護？
- 隱私：溫濕度看起來不敏感，但如果長期記錄一間教室的溫度和濕度變化，有可能看出什麼？（例如什麼時候有人在）
- 能源：板子一直開著 Wi-Fi 很耗電。如果要用電池供電放在戶外，可以怎麼省電？

**再挑戰（進階探索）**

- 查一查 **mDNS**：讓你可以用 `http://myboard.local` 這樣的名稱，取代會變來變去的 IP 位址。
- 新增一個 HTTP 的 `/data` 頁面，只回傳 JSON 資料（例如 `{"temp":25.3,"humi":60.1}`），不含網頁排版。這是讓其他程式讀取資料的常見作法。
- 查一查 **MQTT**：另一種 IoT 常用的通訊方式，板子主動把資料送到一台中間的伺服器，在校外也能收到。
- 讓板子自己當 AP（`WiFi.softAP()`）：沒有教室 Wi-Fi 的地方，手機也能直接連到板子。
- 參考資料：[Arduino-ESP32 Wi-Fi API](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/wifi.html)、[MDN：HTTP 概觀](https://developer.mozilla.org/zh-TW/docs/Web/HTTP/Overview)

---

## Jev 合規檢查紀錄

- **2026-11-14 18:20:30** ｜ 版本 `b01` ｜ Jev 模型 `jev-latest` ｜ ✅ PASS
  - 缺少模組：無
  - 缺少延伸問題子項：無
  - 過於理論：否

- **2026-11-14 18:27:14** ｜ 版本 `b02` ｜ Jev 模型 `jev-latest` ｜ ✅ PASS
  - 缺少模組：無
  - 缺少延伸問題子項：無
  - 過於理論：否
  - 分段檢查：全文超過 32,000 字，依章節分 2 段送出後合併

---

## Jev 圖表選型檢查紀錄

- **2026-11-14 18:20:31** ｜ 版本 `b01` ｜ Jev 模型 `jev-latest` ｜ ✅ PASS
  - 格式不符建議：無
  - CJK/ASCII 排版疑慮：無
  - 需人工確認（信心 < 0.70）：無

- **2026-11-14 18:27:16** ｜ 版本 `b02` ｜ Jev 模型 `jev-latest` ｜ ✅ PASS
  - 格式不符建議：無
  - CJK/ASCII 排版疑慮：無
  - 需人工確認（信心 < 0.70）：無
  - 分段檢查：區塊較多，依章節分 2 段送出後合併
