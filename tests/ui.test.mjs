// 在 Node 中模擬本專案用到的 DOM 元件，檢查事件綁定和重算流程。
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

class Element {
  children = []
  value = ''
  textContent = ''
  classList = {remove(){},toggle(){}}
  setAttribute(key,value) { this[key] = value }
  get valueAsNumber() { return this.value === '' ? NaN : Number(this.value) }
  append(child) { child.parentElement = this; this.children.push(child) }
  replaceChildren() { this.children = [] }
}

test('Selection → preset → edit → reset → invalid AI response', async () => {
  // 從真的 HTML 讀 ID，避免測試與畫面的名稱脫節。
  const html = readFileSync(new URL('../lab.html',import.meta.url),'utf8')
  const ui = Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m => [m[1],new Element()]))
  globalThis.document = {getElementById:key => ui[key],createElement:() => new Element()}
  globalThis.location = {hash:'#sample'}
  globalThis.history = {replaceState(){}}
  let cleared
  globalThis.chrome = {storage:{session:{get:async () => ({sample:'matching pennies'}),remove:async key => {cleared=key}}}}
  await import('../lab.mjs')
  assert.equal(cleared,'sample')
  assert.equal(ui.results.children[0].textContent,'PURE NASH · 0')
  const first = ui.grid.children[4].children[0]
  first.value = ''
  first.oninput()
  assert.match(ui.results.children[0].textContent,/Expected/)
  ui.reset.onclick()
  assert.equal(ui.grid.children[4].children[0].value,1)
  globalThis.LanguageModel = {availability:async () => 'available',create:async () => ({prompt:async () => '{}',destroy(){}})}
  await ui.ai.onclick()
  assert.match(ui.status.textContent,/No AI draft/)
  assert.equal(ui.results.children[0].textContent,'PURE NASH · 0')
  ui.preset.onchange({target:{value:'standard'}})
  assert.equal(ui.results.children[0].textContent,'PURE NASH · 2')
})
