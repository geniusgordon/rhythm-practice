# 節奏編輯器研究：打譜軟體如何表達混合節奏

狀態：官方文件研究完成；設計建議待確認，沒有修改產品程式碼或 PLAN.md。

## 1. 結論

MuseScore Studio 與 Dorico 的操作以輸入位置、音符時值、休止符與局部連音群組為核心。

它們不要求同一小節或同一隻手只能使用一種細分。普通八分音符、八分三連音與休止符可在同一小節依序輸入。[1][3][4][5][6]

產品建議：使用「有時值的事件＋有範圍的連音群組」作為節奏模型。格線是編輯工具，不是唯一的資料表示。

這是根據官方行為與格式規格提出的設計，不是對 MuseScore 或 Dorico 私有內部結構的描述。

## 2. 官方文件確認的設計

### 2.1 時值與游標

MuseScore 的一般輸入流程是選位置、進入輸入模式、選時值、輸入音高；輸入會依時值推進。[1]

MuseScore 另有 Rhythm only 模式，可直接以時值鍵輸入節奏，不必逐音輸入音高，適合本產品參考。[2]

Dorico 同樣提供時值選擇與輸入游標，也允許不同的音高／時值輸入順序。[4][6]

兩套軟體的快捷鍵不同，不應將其中一套的數字鍵慣例稱為共同標準。

### 2.2 休止符是有時值的內容

MuseScore 選時值後，按 `0` 輸入對應時值的休止符。[1]

Dorico 區分自動補出的 implicit rests 與明確輸入的 explicit rests；可用 Force Duration 保留指定的記譜時值。[5]

因此「這段時間沒有新敲擊」與「這裡明確寫一個休止符」不必是相同的記譜資訊。

對本產品：休止符消耗時間，但不產生敲擊目標；長音消耗時間，且只在起點產生目標。兩者不可在編輯資料中混為一談。

### 2.3 連音是局部時間縮放，不只是三個點

MuseScore 建立連音時，先選整組佔用的總時值，再建立連音並填入音符或休止符；也提供自訂與巢狀連音。[3]

Dorico 的 `3:2e` 表示三個八分單位佔兩個普通八分單位的時間；`3:2q` 則佔兩個四分拍。[6][7]

Dorico 將連音描述為 container；群組內可以包含不同時值，不必剛好是三個等長的實際音符。[7]

LilyPond 也提供以下官方範例：[9]

- `\tuplet 3/2 { c8 r c }`：連音群組內包含休止符。
- `\tuplet 3/2 { d4 a8 }`：同一三連音群組內混合四分與八分時值。

連音可以跨拍；LilyPond 也記載巢狀連音。[10] 因此「每拍只能一種細分」不能完整替代連音模型。

### 2.4 獨立 voice 不等於左右手

MuseScore 與 Dorico 都支援獨立 voice；同一譜表可有不同的節奏線。[8]

一隻手也可能演奏多個 voice，不能把 hand 與 voice 當成音樂上的同義詞。

本產品可先保留左右手兩軌，不需要因此實作完整的鋼琴複音打譜。

## 3. 時間資料與記譜資料分離

MusicXML 將實際時長、音符顯示時值與連音標記分開處理。[11][12]

其 `divisions` 定義每四分音符有多少時間單位。例如每拍 24 單位時：

| 內容 | 實際時長 |
|---|---:|
| 四分音符 | 24 |
| 普通八分音符 | 12 |
| 八分三連音中的八分單位 | 8 |
| 十六分音符 | 6 |

這是格式的時間精度，不代表使用者必須編輯 24 格。

`time-modification` 保存實際與正常單位數；`tuplet` 記譜元素另處理群組邊界等顯示資訊。[12]

LilyPond 明確記載以有理數計算經縮放的音樂位置。[10]

產品建議：以四分音符為 1 拍，保存精確分數的時間與時長；播放時才換成秒。不保存逐格累加的浮點毫秒作為樂譜真值。

此建議不是要求採用 MusicXML 檔案格式，也不是要求第一版匯入樂譜。

## 4. 適合本產品的編輯方式

### 使用流程

1. 選左手或右手，再點時間軸上的輸入位置。
2. 選音符時值或休止符，插入內容；游標依實際時長前進。
3. 要連音時，選取一段時間，指定「總長＋分成幾份」，再編輯群組內容。
4. 播放前檢查兩手對齊與休止位置；開始後循環練習。

### 介面分層

- 常用工具：四分、八分、十六分、附點、休止符、復原。
- 快速分割：選一拍分成 2、3、4 份；選兩拍分成 3 份。
- 連音進階設定：選範圍與比例；明確顯示總時長。
- 預設：三對二、四對三，以及左右交換。

這些是同一份節奏資料的操作方式，不是兩個互不相容的編輯模式。

不建議第一版直接採五線譜排版，也不建議用大量最小格子讓使用者數位置。

### 最小資料責任

- 事件：手別、敲擊或休止、名義時值、附點、群組歸屬。
- 連音群組：開始位置、實際範圍、實際／正常比例與內容。
- 編譯後練習目標：手別與起點；休止與延音部分不產生新目標。
- 時間軸與判定器共用編譯後起點，不各自推算節奏。

不要同時維護兩份可獨立修改的事件起點與群組計算結果。確定單一真值後，其他資料由它推導。

評分仍只看手別與起點。長音不要求持續按住；若未來要評分放鍵時間，需另定規格。

## 5. 必須驗證的案例與尚未決定的範圍

### 設計驗收案例

1. 同一手同一小節：兩個普通八分、三個八分三連音、四分休止、四分音符，共四拍。
2. 同一拍：右手四等分且第一份休止，左手三等分且全部敲擊；休止不移動後續目標。
3. 兩拍範圍：三個四分三連音，後面接普通節奏。
4. 三連音群組內：一個較長音加一個較短音，不限等長事件。
5. 循環邊界：上一輪延後敲擊與下一輪提早敲擊不互相污染；延音不新增起點。

### 尚未決定

- 第一版是否提供任意比例、巢狀連音或跨小節群組。完整模型可表達，不代表介面必須一次全部開放。
- 編輯是覆寫既有時間，還是插入並推移後續內容。建議第一版固定時間軸覆寫，禁止默默改變另一手或循環長度。
- 覆寫範圍若切到既有音符或連音群組，必須先定拆分／拒絕規則與復原操作。
- 原 PLAN.md 仍是每手整段固定細分，不符合目前新增需求；本研究沒有將新設計當作已批准規格。

## 6. 已做與未做的檢查

已搜尋及讀取 MuseScore、Dorico、LilyPond 官方文件與 W3C MusicXML 4.0 文件。

MuseScore／Dorico 研究由 crew `notation-researcher` 完成；原始報告位於 `.pi/crew/notation-researcher/result.md`。

主代理另擷取 LilyPond 2.26 連音與節奏文件、MusicXML 時間與記譜教學，核對範例與時間表示。

曾嘗試 MusicXML `/tutorial/polyphony/`，得到 HTTP 404；未將該網址作為證據，改讀有效教學中的 Multi-Part Music 章節。

未啟動 MuseScore 或 Dorico GUI；操作流程是文件證據，不是實機操作結果。部分 Steinberg 頁面由搜尋工具取得官方內文，直接擷取受 JavaScript 限制。

未核對《幻想即興曲》特定版本或小節。文中的四對三休止案例是使用者需求示例，不是作品校勘。

未安裝依賴、執行產品測試或修改 PLAN.md。下一步是依研究修訂計畫，先確定首版編輯範圍。

## 來源

[1] MuseScore：Entering notes and rests
https://handbook.musescore.org/basics/entering-notes-and-rests

[2] MuseScore：Alternative note input methods，Rhythm only
https://handbook.musescore.org/basics/alternative-note-input-methods

[3] MuseScore：Tuplets
https://handbook.musescore.org/notation/rhythm-meter-and-measures/tuplets

[4] Dorico Pro 6.2：Selecting note/rest durations
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_durations/write_mode_duration_selecting_t.html

[5] Dorico Pro 6.2：Inputting rests
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_note_input/write_mode_rests_inputting_t.html

[6] Dorico Pro 6.2：Inputting tuplets
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_note_input/write_mode_tuplets_inputting_t.html

[7] Dorico Pro 6.2：Tuplets；Tuplets popover
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/notation_reference/notation_reference_tuplets/notation_reference_tuplets_c.html
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_note_input/write_mode_tuplets_popover_r.html

[8] MuseScore／Dorico：Multiple voices
https://handbook.musescore.org/basics/working-with-multiple-voices
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_note_input/write_mode_voices_inputting_multiple_t.html

[9] LilyPond 2.26：Tuplets
https://lilypond.org/doc/v2.26/Documentation/learning/tuplets

[10] LilyPond 2.26：Writing rhythms
https://lilypond.org/doc/v2.26/Documentation/notation/writing-rhythms

[11] MusicXML 4.0：The MIDI-Compatible Part of MusicXML
https://www.w3.org/2021/06/musicxml40/tutorial/midi-compatible-part/

[12] MusicXML 4.0：Notation Basics in MusicXML
https://www.w3.org/2021/06/musicxml40/tutorial/notation-basics/
