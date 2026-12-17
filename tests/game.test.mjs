// 執行 node --test 即可，不需安裝第三方套件。
import test from 'node:test'
import assert from 'node:assert/strict'
import {solve, examples, suggest, validate} from '../game.mjs'
import {draft} from '../ai.mjs'

test('Discount is strictly dominant for both cafés', () => {
  const answer = solve(examples.prices.cells)
  assert.deepEqual(answer.dominant,[1,1])
  assert.deepEqual(answer.pure,[3])
  assert.equal(answer.mixed,null)
})
test('Changing both incentives creates another equilibrium', () => {
  // 把 A 在左上角的報酬提高到 6，但 B 仍然想改變，故還要再改 B。
  const cells = structuredClone(examples.prices.cells)
  cells[0][0] = 6
  assert.deepEqual(solve(cells).pure,[3])
  cells[0][1] = 6
  assert.deepEqual(solve(cells).pure,[0,3])
})
test('Coordination has two pure equilibria and asymmetric mixing', () => {
  const answer = solve(examples.standard.cells)
  assert.deepEqual(answer.pure,[0,3])
  assert.deepEqual(answer.mixed,[4/7,3/7])
})
test('Matching pennies has only a mixed equilibrium', () => {
  const answer = solve(examples.pennies.cells)
  assert.deepEqual(answer.pure,[])
  assert.deepEqual(answer.mixed,[0.5,0.5])
})
test('Ties allow multiple best responses', () => {
  const answer = solve(Array(4).fill([0,0]))
  assert.deepEqual(answer.pure,[0,1,2,3])
  assert.deepEqual(answer.mixed,['any','any'])
  assert.deepEqual(answer.dominant,[undefined,undefined])
})
test('All 6561 games with utilities −1, 0, 1 agree with direct comparisons', () => {
  // 用獨立的列欄索引逐格驗算，包含負數和平手。
  for (let n=0;n<3**8;n++) {
    const digits = n.toString(3).padStart(8,'0').split('').map(x => Number(x)-1)
    const cells = [0,2,4,6].map(i => digits.slice(i,i+2))
    const answer = solve(cells)
    const expected = []
    for (const r of [0,1]) for (const c of [0,1]) {
      const i = 2*r+c
      if (cells[i][0] >= cells[2*(1-r)+c][0] && cells[i][1] >= cells[2*r+1-c][1]) expected.push(i)
    }
    assert.deepEqual(answer.pure,expected)
    if (!expected.length) assert.ok(answer.mixed)
  }
})
test('Keyword fallback respects unknown topics', () => {
  assert.equal(suggest('提高關稅'),'trade')
  assert.equal(suggest('No relevant example'),null)
  for (const game of Object.values(examples)) validate(game)
})
test('Reject malformed AI data and release the session', async () => {
  // 假模型可驗證整合邏輯，不需要從網路下載模型。
  let closed = 0
  let reply = '{}'
  globalThis.LanguageModel = {availability:async () => 'available',
    create:async () => ({prompt:async () => reply,destroy:() => closed++})}
  try {
    await assert.rejects(draft('test'))
    reply = JSON.stringify(examples.trade)
    assert.deepEqual(await draft('test'),examples.trade)
    assert.equal(closed,2)
  } finally { delete globalThis.LanguageModel }
})
