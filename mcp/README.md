# Studio Editorial Slides — AI / MCP 整合原型

這個資料夾提供零額外依賴的 MCP stdio server 原型（[slides-server.mjs](./slides-server.mjs)），與 [presentation.schema.json](../schema/presentation.schema.json) 完全相容於編輯器右上角的 **「匯出 / 匯入 JSON 備份」**。

## 可用工具（11 個）
- `get_presentation`：讀取目前簡報結構與畫布尺寸（`960×540`）
- `set_theme`：切換主題（`paper` / `vinyl` / `cobalt` / `gallery` / `matcha` / `terracotta`）
- `create_slide` / `delete_slide`：新增或刪除投影片
- `add_text` / `add_card` / `add_svg`：新增文字、卡片或 SVG 元素
- `update_element` / `delete_element`：修改或刪除指定元素
- `save_to_firebase`：將目前簡報直接上傳至 Firebase Firestore（`presentations/{docId}`，預設 `deck-mcp`）
- `load_from_firebase`：從 Firebase Firestore 下載指定 `docId` 簡報至本機 JSON

## 啟動與設定範例
```json
{
  "mcpServers": {
    "canva-studio-slides": {
      "command": "node",
      "args": ["/path/to/canva/mcp/slides-server.mjs"],
      "env": {
        "SLIDES_FILE": "/path/to/presentation.json",
        "FIREBASE_PROJECT_ID": "personalcount-5c0ca",
        "FIREBASE_DOC_ID": "deck-mcp"
      }
    }
  }
}
```

AI 排完版後呼叫 `save_to_firebase`，即可直接在網頁編輯器右上角 `...` → **「從雲端載入」** 輸入 `deck-mcp` 載入並微調。
