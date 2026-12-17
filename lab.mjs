// 畫面只負責讀取、顯示資料。演算法與模型分開，方便獨立測試。
import {examples, suggest, solve, validate} from './game.mjs'
import {draft} from './ai.mjs'

const el = id => document.getElementById(id)
const status = message => { el('status').textContent = message }
let baseline, players, actions, fields, revision = 0

// 用 textContent 和 value，避免把文章或 AI 回傳的標籤當作 HTML 執行。
function add(parent, tag, text = '', css = '') {
  const node = document.createElement(tag)
  node.textContent = text
  node.className = css
  parent.append(node)
  return node
}
function input(parent, value, name, css) {
  const node = add(parent,'input','',css)
  node.setAttribute('aria-label',name)
  if (typeof value === 'number') {
    node.type = 'number'
    node.min = -999
    node.max = 999
  } else node.maxLength = 32
  node.value = value
  node.oninput = () => { revision++; render() }
  return node
}

// 用同一套函式載入內建範例、AI 草稿和重設時的原始模型。
function load(game, message) {
  revision++
  baseline = game
  const names = el('players'), grid = el('grid')
  names.replaceChildren()
  grid.replaceChildren()
  players = game.players.map((name,i) => {
    const key = i ? 'B' : 'A'
    add(names,'b',key,key.toLowerCase())
    return input(names,name,'Player '+key,key.toLowerCase())
  })
  actions = [[],[]]
  fields = []
  add(grid,'small','A ↓ / B →')
  for (const col of [0,1]) {
    actions[1].push(input(grid,game.actions[1][col],'B action '+(col+1),'b'))
  }
  for (const row of [0,1]) {
    actions[0].push(input(grid,game.actions[0][row],'A action '+(row+1),'a'))
    for (const col of [0,1]) {
      const box = add(grid,'div','','cell')
      const pair = game.cells[row*2+col]
      fields.push(pair.map((v,i) => input(box,v,
        'Row '+(row+1)+' column '+(col+1)+' payoff '+(i ? 'B' : 'A'))))
    }
  }
  status(message)
  render()
}

// 每次輸入立即解新賽局。若欄位留白，先清掉舊結果，避免誤讀。
function render() {
  const panel = el('results')
  panel.replaceChildren()
  const labels = list => list.map(x => x.value.trim())
  const names = labels(players), choices = actions.map(labels)
  const cells = fields.map(pair => pair.map(x => {
    x.classList.remove('best')
    x.parentElement.classList.remove('nash')
    return x.valueAsNumber
  }))
  try {
    validate({players:names,actions:choices,cells})
  } catch (error) {
    add(panel,'p',error.message)
    return
  }
  const {pure,gains,dominant,mixed} = solve(cells)
  fields.forEach((pair,i) => pair.forEach((x,j) => {
    x.classList.toggle('best',gains[i][j] <= 0)
    x.parentElement.classList.toggle('nash',pure.includes(i))
  }))
  add(panel,'h3','PURE NASH · '+pure.length)
  if (!pure.length) add(panel,'p','No pure equilibrium. Each outcome gives someone an incentive to switch.')
  for (const i of pure) {
    add(panel,'b',choices[0][Math.floor(i/2)]+' × '+choices[1][i%2])
    add(panel,'p','Payoffs ('+cells[i].join(', ')+'). Switching alone changes A by '+gains[i][0]+' and B by '+gains[i][1]+'.')
  }
  add(panel,'h3','STRICTLY DOMINANT')
  dominant.forEach((d,j) => add(panel,'div',names[j]+' → '+(d === undefined ? 'None' : choices[j][d])))
  add(panel,'h3','FULLY MIXED NASH')
  if (mixed) mixed.forEach((x,j) => {
    const probability = x === 'any' ? 'any probability strictly between 0 and 1' : +(100*x).toFixed(3)+'%'
    add(panel,'div',names[j]+' plays '+choices[j][0]+' with '+probability+'.')
  })
  else add(panel,'div','None with both players randomizing.')
  add(panel,'h3','TRY A CHANGE')
  // 比較相同欄位的兩個數字，就能看見最佳回應的臨界點。
  add(panel,'p','When B chooses the left column, A earns '+cells[0][0]+' on top and '+cells[2][0]+' below. Set the top payoff to '+cells[2][0]+' for a tie, then change it by one.')
}

// 本機比對和 AI 是兩條不同路徑。命中關鍵字也不代表文章中的數字是真實報酬。
function match() {
  const key = suggest(el('excerpt').value)
  if (key) load(examples[key],'Keyword match · Illustrative preset only. Review players and utilities.')
  else status('No keyword match. Current model unchanged. Choose a preset or draft with local AI.')
}
el('match').onclick = match
el('reset').onclick = () => load(baseline,'Original model restored.')
el('preset').onchange = event => {
  const key = event.target.value
  if (key) load(examples[key],'Example loaded · Payoffs are hypothetical.')
  event.target.value = ''
}
el('excerpt').oninput = () => { revision++; status('Text changed. Existing game unchanged until you select a draft or preset.') }
el('ai').onclick = async () => {
  const text = el('excerpt').value.trim()
  if (!text) return status('Select or paste an excerpt first.')
  const start = revision
  el('ai').disabled = true
  status('Drafting locally…')
  try {
    const game = await draft(text)
    // 非同步回應可能比較晚到，不能覆蓋使用者剛修改的報酬。
    if (start === revision) load(game,'AI draft · Verify the actors and assumptions. Utilities are hypothetical.')
    else status('Draft discarded to preserve your newer edits.')
  } catch (error) {
    status('No AI draft applied. '+error.message+' You can edit the matrix manually.')
  } finally {
    el('ai').disabled = false
  }
}

// 點工具列直接開始練習。右鍵開啟時會多讀取一次暫存的原文。
load(examples.prices,el('status').textContent)
const key = location.hash.slice(1)
if (key) {
  const record = await chrome.storage.session.get(key)
  await chrome.storage.session.remove(key)
  history.replaceState(null,'','lab.html')
  if (record[key] && revision === 1) {
    el('excerpt').value = record[key]
    match()
  }
}
