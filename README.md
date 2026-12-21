# YHCH 敬拜網站（前端）

永和禮拜堂敬拜團樂手用網站的畫面。資料存在 Google 試算表，透過 Apps Script 後端（`app.js` 的 `API_URL`）存取。

- `index.html` 主頁、`setlist.html` 曲序、`pick.html` 選歌（查唱過的歌、曲序草稿）、`charts.html` 找譜區
- 每位同工用自己的個人連結（`?k=代碼`）打開；代碼由試算表「同工」分頁管理，**不要把代碼寫進這個 repo**。
