# 三連音輸入與標記慣例

狀態：官方文件研究完成；未修改產品，未操作三套軟體 GUI。

## 結論

譜面標記與輸入設定不同。一般三連音可顯示數字 3，完整比例 3:2 也是合法的外觀選項。括號可依符槓情況省略。[1][3]

| 軟體 | 八分三連音輸入方式 | 所選音值的意義 |
| --- | --- | --- |
| MuseScore Studio | 選四分音符時長，再執行三連音 | 整組總時長 |
| Dorico Pro 6.2 | 選八分音符，開啟連音 popover，輸入 3 或 3:2 | 連音單位音值 |
| Sibelius 2025.2 | 輸入或選第一個八分音符，再執行三連音 | 第一個音符的連音單位音值 |

不能將三套軟體概括為相同的音值選擇流程。

## 本產品建議

- 常用入口顯示「三連音」，不單獨用 3:2 作為名稱。
- 明示目前音值代表單個連音音符，不代表整組。
- 顯示預覽：「3 個八分音符，共占 1 個四分音符的時間」。
- 其他比例保留於進階工具。這是建議，尚未授權修改。

本產品目前的 base 語意是單個連音音符的名義音值，接近 Dorico／Sibelius，不是 MuseScore 的整組時長。
來源：`src/score-model.js:15-17` 建立 actual 個 note(base)，`:11` 以 normal/actual 縮放。

## 官方來源與摘錄

[1] MuseScore Studio Handbook, Tuplets
https://handbook.musescore.org/notation/rhythm-meter-and-measures/tuplets

已取得全文：

> Specify the duration of the entire tuplet group

> Number type: Whether to show just the number of divisions (e.g. '3'), the explicit ratio (e.g. '3:2'), or no number.

[2] Steinberg, Dorico Pro 6.2, Tuplets popover
https://www.steinberg.help/r/dorico-pro/6.2/en/dorico/topics/write_mode/write_mode_note_input/write_mode_tuplets_popover_r.html

官方搜尋索引內容；直接 fetch 僅回傳 JavaScript 載入頁：

> Tuplets use the currently selected note duration, unless you specify the beat unit in your popover entry.

Triplet 項列出 3、3:2、3/2、3 2。

[3] Avid, Sibelius Reference Guide 2025.2, 印刷頁 289-291
https://resources.avid.com/SupportFiles/Sibelius/2025.2/Sibelius_Reference.pdf

官方 PDF 搜尋摘錄；直接 fetch 超過 20 MB 上限，未逐頁核對全文：

> Input or select the first note (only) of the tuplet, which must be of the unit length of the tuplet

> You can use this to make simple tuplets more explicit—for example, writing 3:2 for a triplet

## 查核限制

MuseScore 為持續更新 Handbook。Dorico 與 Sibelius 採上述版本。未實機驗證快捷鍵或預設外觀。完整調查紀錄位於 `.pi/crew/research-tuplet-ui/result.md`。
