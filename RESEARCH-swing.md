# Swing 記譜與播放研究

狀態：官方文件研究完成，尚未修改產品或執行 Swing 測試。

## 結論

常見 triplet swing 標記以兩個普通八分音符，對應三連音內的四分音符加八分音符；右側需標示三連音 3。譜面保留普通八分，演奏長短比為 2:1。此比例是明確近似，不代表所有 Swing feel。

## 官方來源

1. MuseScore Studio Handbook, Swing playback
   https://handbook.musescore.org/sound-and-playback/swing-playback
   > Rather than notate swung music exactly as performed, it is accepted convention to write it in straight time
   > The default swing ratio is 60% (3:2) but you can vary this to suit the feel of the piece if required.
   樂譜與演奏時間分開；Swing 比例不固定為 2:1。

2. MusicXML 4.0, swing
   https://www.w3.org/2021/06/musicxml40/musicxml-reference/elements/swing/
   > a quarter note / eighth note tuplet playback, where the first note is twice as long as the second note.
   元素也排除實際 duration 與名義 type 不同的音符，不能直接對所有音符重複變形。

3. LilyPond v2.27.6, The swing script
   https://lilypond.org/doc/v2.27/Documentation/notation/enhancing-midi-output#the-swing-script
   > Smoother swung eighths may be obtained with a weight list of `#'(3 2)`, or other values depending on taste.
   > Grace notes are ignored and simply left unaffected; so are tuplets.
   局部連音保持原比例有官方先例，但這不是所有產品的共同規範。此來源為開發版文件。

## 本產品建議，待確認

- 全曲左右手共用 Straight / Swing 2:1，預設 Straight，不增加比例滑桿。
- 上方顯示演奏指示；普通八分音符的輸入與譜面保持不變。
- BPM、小節長與整拍位置保持不變。四分音符 120 BPM 時，一拍 500 ms，後半拍起點由 250 ms 延到約 333.33 ms。
- 左右手提示音、目標判定與回饋共用演奏時間轉換；保留譜面位置供畫面定位。
- 已輸入的局部連音不再套 Swing。複拍子、較細音值與固定細分提示的政策，須於實作前確定並測試，不可默默變形。
- 持久化需保存演奏模式，並讓既有儲存資料預設 Straight。

完整調查：`.pi/crew/research-swing/result.md`。只查閱官方公開文件，未操作打譜軟體 GUI。
