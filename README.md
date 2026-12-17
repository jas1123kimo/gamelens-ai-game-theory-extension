# ◈ GameLens AI

**An interactive Chrome extension for turning a passage into a two-player game.**

![GameLens illustrated café price war with an equilibrium at Discount × Discount](docs/price-war.svg)

**Chrome MV3** · **Vanilla JavaScript** · **Optional on-device AI** · **Zero build steps**

[Install](#installation) · [Try the experiment](#experiment) · [Understand the math](#math) · [中文導讀](#guide)

Two cafés on the same street both cut prices. Each earns less than before. Why doesn't one of them simply put prices back up?

GameLens lets you ask that question directly on a webpage. Highlight a paragraph, open the lab, and give each player two choices. Edit the rewards and see which choices survive a unilateral deviation. The green cells show where neither player has an incentive to switch alone.

> **What counts as evidence?** The excerpt provides context. The choices and numbers in the matrix are modeling assumptions. An equilibrium describes the incentives in that particular model. It cannot establish what a real firm will do.

<a id="installation"></a>
## 🚀 Installation

1. Click **Code → Download ZIP** on GitHub and extract the archive.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the folder containing `manifest.json`.
4. Pin **GameLens** in the Extensions menu. Click its icon to open a practice game.

You can also clone the repository with Git. The project root is the extension folder.

```bash
git clone https://github.com/jas1123kimo/gamelens-ai-game-theory-extension.git
```

No API key, server, npm install or build command is required. After changing code, reload the extension in Chrome and open a fresh lab tab.

## 📰 From an article to a model

Try selecting this sentence on a normal webpage, or paste it into the source box.

> Two rival cafés face a choice between holding their prices and offering a discount to attract more customers.

Right-click **Analyze with GameLens**. The keyword matcher suggests a price-war example. For pasted text, click **Suggest preset**. An unknown topic leaves the current model intact. You can always edit player names, actions and payoffs directly.

```mermaid
flowchart TD
  A["Select text or paste an excerpt"] --> B{"Choose a starting point"}
  B --> C["Keyword preset"]
  B --> D["Optional local AI draft"]
  B --> E["Manual edits"]
  D --> F["Validate labels and utilities"]
  F --> G["Editable 2 × 2 matrix"]
  C --> G
  E --> G
  G --> H["Compute unilateral gains"]
  H --> I["Show best responses and equilibria"]
  I -->|"Change a payoff"| G
```

### ✦ How local AI works

**Draft with local AI** explicitly requests a draft from the browser's built-in `LanguageModel` API when an on-device model is already available. Support varies by browser, device, language and configuration. This extension does not install a model or call a cloud fallback. For the most predictable results, start with short English passages that describe two clearly identified actors.

The model proposes two players, two actions each, and four hypothetical payoff pairs. The extension checks the structure before replacing the game. Invalid output leaves the previous model intact. Changes made while the model is running take priority over a late draft. Review even a structurally valid answer for invented assumptions.

<a id="experiment"></a>
## ☕ Experiment · Can a second equilibrium appear?

Start with **Café price war**. Blue is A, the row player. Purple is B, the column player. Each pair reads **(A, B)**. A dot means that player cannot improve by switching alone. A green outline means both players meet that condition.

| A ↓ / B → | Hold price | Discount |
| --- | ---: | ---: |
| **Hold price** | (3, 3) | (0, 5) |
| **Discount** | (5, 0) | **(1, 1) 🟢** |

If B holds, A prefers 5 to 3. If B discounts, A prefers 1 to 0. B faces the same incentives. Both discount even though both would prefer the payoff pair (3, 3).

1. **Change the top-left pair to (6, 3).** A now wants to hold when B holds. B can still gain 2 by discounting. The top-left cell is still unstable.
2. **Change it to (6, 6).** Neither player wants to deviate from holding. The lower-right cell also remains stable. The lab now shows **two pure equilibria**.
3. **Click Reset this model** to undo your experiment. Change a single number again and try predicting the result before typing.

### 🧪 Four built-in examples

- **Café price war** explores the tension between individual incentives and mutual benefit.
- **Tariff dilemma** uses hypothetical countries and stylized utility scores. Try changing the benefit of a unilateral tariff.
- **Shared standards** models coordination with different preferred formats. Both diagonal cells are stable.
- **Matching pennies** rewards A for matching and B for differing. No pure outcome is stable. Each player randomizes 50/50.

<a id="math"></a>
## 🧠 How the solver works

### Best responses and pure Nash equilibria

The internal array stores four cells in reading order. Think of moving vertically as changing A's action and horizontally as changing B's action.

```mermaid
flowchart LR
  TL["0 · Hold / Hold"] <-->|"B switches"| TR["1 · Hold / Discount"]
  TL <-->|"A switches"| BL["2 · Discount / Hold"]
  TR <-->|"A switches"| BR["3 · Discount / Discount"]
  BL <-->|"B switches"| BR
```

For each player, compute **gain = payoff after switching − current payoff**. A cell is a pure Nash equilibrium when both gains are at most zero. A tie is a best response. Strict dominance requires a strict win against every opposing action.

### Fully mixed equilibrium

Let **p** be the probability A plays the top row and **q** the probability B plays the left column. A randomizes willingly only when the two rows have the same expected payoff. This equation determines **q**, the probability chosen by B.

If A's top-minus-bottom differences are **d₀** in the left column and **d₁** in the right column, solve

```math
q d_0 + (1-q)d_1 = 0
\qquad\Rightarrow\qquad
q = \frac{d_1}{d_1-d_0}
```

Repeat with B's left-minus-right differences to find **p**. In **Shared standards**, A's differences are 4 and −3, so B plays left with probability 3/7. B's differences are 3 and −4, so A plays top with probability 4/7.

**Scope.** One simultaneous round, two players, two actions each, integer utilities from −999 to 999. Fully mixed probabilities must lie strictly between zero and one. When both differences vanish, any interior probability works for that equation. The solver does not enumerate boundary families where only one player mixes. Sequential moves, repeated interactions and incomplete information require different models.

## 🔒 Privacy and permissions

- **contextMenus** adds the selection action. The extension receives the text you select through that action. It does not scrape the entire page.
- **storage** temporarily holds up to 4,000 selected characters in session memory. The new lab tab retrieves and removes that entry. If a tab never reads it, it can remain until the browser session ends.
- The lab keeps edits in the open tab only. Reloading loses them. No host permissions, analytics, server or embedded credentials are used.

## 🛠 Development and testing

Use Node.js 22+ to run the tests from the repository root.

```bash
node --test
```

The suite checks known games, ties, malformed AI responses and simulated UI events. It also compares the solver with direct row/column comparisons for all **3⁸ = 6,561** games whose eight payoffs each belong to {−1, 0, 1}. The simulated DOM and model tests do not exercise a real Chrome installation.

**Manual checks in Chrome**

- [ ] Click the extension icon and verify the lower-right cell is green.
- [ ] Select “matching pennies” on a webpage and use the right-click action. Check for zero pure equilibria and two 50% probabilities.
- [ ] Open two excerpts in succession and confirm each tab displays its own selection.
- [ ] Try an empty payoff and then reset. Verify stale equilibrium markers disappear.
- [ ] Try an AI draft. Confirm the current game remains editable if the model is unavailable.

<a id="guide"></a>
## 📚 中文導讀｜建議從這裡開始看程式

先打開 **Café price war**，把自己想成左邊的 A 店。先固定 B 店的決定，只看同一欄的藍色數字。上下兩格選哪個比較好？換成 B 店時，固定 A 店的決定，只比較同一列的紫色數字。兩人都沒有理由單獨改變決定的格子，就是純策略納許均衡。

### 讀程式的順序

1. [game.mjs](game.mjs) — 先看 examples。把四格想成由左上讀到右下的一維陣列。接著看 solve，試著在紙上算一次每個人的換策略收益。
2. [tests/game.test.mjs](tests/game.test.mjs) — 對照預期答案。想挑戰自己，可以新增一組兩人都偏好第一個策略的測試。
3. [lab.html](lab.html) 和 [lab.css](lab.css) — 看懂輸入區、矩陣和結果區如何排列。兩個玩家的顏色集中在 CSS 開頭。
4. [lab.mjs](lab.mjs) — load 建立輸入框，render 讀取數值並重算。修改某個數字時，瀏覽器就會觸發 oninput。
5. [worker.js](worker.js) 和 [manifest.json](manifest.json) — 了解為什麼反白文字後能開啟新分頁。JSON 格式不允許註解，權限說明寫在上方 Privacy 一節。
6. [ai.mjs](ai.mjs) — 看模型如何產生草稿，以及為什麼要先驗證資料再交給計算器。
7. [tests/ui.test.mjs](tests/ui.test.mjs) — 看如何用模擬元件測試輸入、重設和錯誤處理。

### 💡 一個值得研究的問題

同一段新聞，請三位同學各自設定四組報酬。比較三人的均衡是否相同，再指出哪個假設最容易改變結論。這個實驗能把「如何建模」與「如何求解」分開討論，也適合寫成專案的研究紀錄。
