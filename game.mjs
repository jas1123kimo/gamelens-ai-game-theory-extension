// 每格是一組 [A 的報酬, B 的報酬]，順序為左上、右上、左下、右下。
// 全部數字只代表示範用的效用值，可以由使用者自行修改。
export const examples = {
  prices: {players:['Cafe North','Cafe South'], actions:[['Hold price','Discount'],['Hold price','Discount']],
    cells:[[3,3],[0,5],[5,0],[1,1]]},
  standard: {players:['Developer A','Developer B'], actions:[['Format X','Format Y'],['Format X','Format Y']],
    cells:[[4,3],[0,0],[0,0],[3,4]]},
  pennies: {players:['Matcher','Mismatcher'], actions:[['Heads','Tails'],['Heads','Tails']],
    cells:[[1,-1],[-1,1],[-1,1],[1,-1]]},
  trade: {players:['Country A','Country B'], actions:[['Open','Tariff'],['Open','Tariff']],
    cells:[[4,4],[0,6],[6,0],[2,2]]}
}

// 沒有模型時，用關鍵字「建議」範例。沒有命中時保留目前的賽局。
export function suggest(text) {
  if (/tariff|trade war|關稅|貿易戰/i.test(text)) return 'trade'
  if (/discount|price|降價|削價|價格/i.test(text)) return 'prices'
  if (/standard|format|compatib|標準|格式|相容/i.test(text)) return 'standard'
  if (/matching pennies|硬幣/i.test(text)) return 'pennies'
  return null
}

// 將 AI 輸出視為不可信輸入，先檢查維度、字串與數值，再交給畫面。
export function validate(game) {
  const pair = x => Array.isArray(x) && x.length === 2
  const labels = x => pair(x) && x.every(s => typeof s === 'string' && s.trim() && s.length <= 32)
    && x[0].trim() !== x[1].trim()
  if (!labels(game?.players) || !pair(game.actions) || !game.actions.every(labels)
    || !Array.isArray(game.cells) || game.cells.length !== 4
    || !game.cells.every(c => pair(c) && c.every(v => Number.isInteger(v) && Math.abs(v) <= 999))) {
    throw new Error('Expected two distinct players, two actions each and four payoff pairs (integers −999 to 999).')
  }
  return game
}

// 對手固定時，只准自己換策略。索引 i 的第 2 個位元代表列，第 1 個代表欄。
// 例如右上角 i=1，A 換列得到 3，B 換欄得到 0。
export function solve(cells) {
  const gains = cells.map(([a,b], i) => [cells[i ^ 2][0] - a, cells[i ^ 1][1] - b])
  // 任何一方都無法靠單獨改變策略獲得更高報酬，就是純策略納許均衡。平手也算。
  const pure = gains.flatMap(([a,b],i) => a <= 0 && b <= 0 ? [i] : [])
  // 嚴格優勢需要對兩種對手策略都嚴格勝出。
  const dominant = [
    [0,1].find(r => [0,1].every(c => gains[2*r+c][0] < 0)),
    [0,1].find(c => [0,1].every(r => gains[2*r+c][1] < 0))
  ]
  // d0 和 d1 是不同情境下，第一策略相對第二策略的報酬差。
  // 令期望差 x*d0 + (1-x)*d1 = 0，解出讓對手無差異的機率。
  function indifferent(d0,d1) {
    if (!d0 && !d1) return 'any'
    return d0*d1 < 0 ? d1/(d1-d0) : null
  }
  const p = indifferent(-gains[0][1],-gains[2][1]) // A 選上列的機率，讓 B 無差異
  const q = indifferent(-gains[0][0],-gains[1][0]) // B 選左欄的機率，讓 A 無差異
  return {gains,pure,dominant,mixed:p === null || q === null ? null : [p,q]}
}
