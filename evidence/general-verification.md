# 通用編輯器驗證狀態

狀態：自動化與獨立整合審查通過；實體音訊、Safari 與使用者驗收尚未完成。

## 已執行

- `npm test && npm run build`：56 項測試通過，Vite build 成功。
- 獨立複查：`.pi/crew/recheck-editor-integration/result.md:3` 回報無發現，先前 3 個整合問題已修正。
- `agent-browser --session general-editor eval --stdin < evidence/general-editor-regression.js`：6 個瀏覽器斷言通過，包含刪除連音子音符後直接輸入、右手在上及頁面高度 720。
- `python3 evidence/general-soak.py`：exit 0，連續觀察 600.02 秒；2 小節 6/8、200 BPM、左右手不同時值，抵達第 499 輪，未自行停止。

## 長時間測試觀察

原始結果：`evidence/general-soak-result.json`。結束畫面：`evidence/general-soak-final.png`。

- 11 次觀察皆顯示練習仍在執行，音樂時間持續增加。
- 編輯事件按鈕固定 6 個；回饋 DOM 節點從 18 增至 24 後維持。
- 每次觀察的頁面高度皆為 720，等於 viewport。
- 最後可停止並顯示摘要；瀏覽器錯誤輸出為空。
- 這些證據只證明 DOM 與播放狀態持續，不證明音訊無間隙或硬體延遲精度。

## 未完成

- 實體鍵盤、喇叭／耳機與 Safari 驗收。
- 使用者對輸入流程與視覺回饋的可用性確認。
- 舊版模組及歷史測試的遷移清理，尚未提交本次通用編輯器變更。

本文件不將舊版測試證據算作新版驗收。
