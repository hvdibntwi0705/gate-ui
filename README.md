# gate-ui

關卡頁版面引擎。這個 repo 只放版面程式，不放題目。

## 用法

```html
<div id="g"></div>
<script src="https://cdn.jsdelivr.net/gh/hvdibntwi0705/gate-ui@v1/gate.js"></script>
<script>
window.Gate ? Gate.render("g", { /* 題目資料 */ })
            : document.getElementById("g").textContent = "版面載入失敗";
</script>
```

一律鎖版本（`@v1`），不要用 `@main`：jsDelivr 有快取，`@main` 可能好幾天都還是舊版。改版就打新標籤 `v2`。

## 題目資料

| 欄位 | 說明 |
|---|---|
| `mode` | `demo` 示範（逐格揭開）／`try` 換你做（挖空＋面板）／`panel` 只有作答面板／`boss` 魔王（黑白、不給面板） |
| `id` | 交卷時一起送回，例如 `MS3-關1` |
| `sr` | 給螢幕閱讀器的一句摘要 |
| `board` | `[{n:"關1", s:"done｜now｜todo"}]` |
| `roles` | `{鍵:{name, color, def}}`，color 可用 teal／purple／coral／pink／amber／blue／green／red |
| `src` | 題目來源標籤（選填） |
| `q` | 題目 |
| `steps` | `[{t:"讀題訊號", b:"內容"}]`；在 try 模式寫 `{t:"…", blank:1}` 表示挖空，並指到面板的第幾格 |
| `ans` `trap` `motto` `formula` | demo 最後兩格：答案＋考官陷阱，以及口訣＋核心公式 |
| `panel` | `[{type:"num｜choice｜step｜text", p:"題幹", o:[選項]}]`；choice 和 step 至少要 4 個選項，step 會再多問一句白話理由 |
| `okMsg` | demo 按「這段 OK」時送出的字（預設「示範 OK，出換你做」） |

文字標記：`[[鍵|文字]]` 會套上角色配色；`$…$` 和 `$$…$$` 用 KaTeX 排版；換行照原樣保留。角色文字裡面不要出現 `]]`。

面板交卷時，所有格都要填完；接著隨機抽一格，要求用一句話講為什麼；最後把作答、抽查和自由欄一起用 `sendPrompt` 送回對話。
