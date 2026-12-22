import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Blob } from 'node:buffer'
import vm from 'node:vm'

const solar = new URL('../solar/', import.meta.url)

function load(files, expose) {
  const context = vm.createContext({ structuredClone, URL, Blob, console })
  for (const file of files)
    vm.runInContext(readFileSync(new URL(file, solar), 'utf8'), context, {
      filename: file,
    })
  vm.runInContext(expose, context)
  return context
}

const close = (actual, expected, epsilon = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} != ${expected}`)

test('选址评估模板生成十五页，数值、口径与备注可核对', () => {
  const context = load(
    ['layouts.js', 'site.js'],
    'globalThis.template = siteTemplate; globalThis.layoutCheck = (v) => { const errors = []; v.pages.forEach((p, i) => p.v.forEach((s, k) => { if ([...String(s)].length > fieldMax(p.kind, k) || (numeric(p.kind, k) && !validNumber(s))) errors.push([i + 1, p.kind, k]); })); return errors; }',
  )
  const template = context.template
  const demo = template.demoData()
  const view = template.snapshot({ template: 'site', data: demo })
  assert.equal(view.pages.length, 15)
  assert.deepEqual(
    Array.from(view.pages, (page) => page.kind),
    [
      'cover',
      'metrics',
      'chart',
      'cards',
      'cards',
      'metrics',
      'chart',
      'metrics',
      'metrics',
      'cards',
      'compare',
      'metrics',
      'compare',
      'steps',
      'closing',
    ],
  )
  assert.deepEqual(Array.from(context.layoutCheck(view)), [])
  close(view.calculations.overall, 7.315)
  close(view.calculations.evShare, 27.419354838709676)
  close(view.calculations.utilization, 14.322916666666666)
  assert.equal(view.calculations.gap, 195)
  close(view.calculations.driverPrice, 1.05)
  close(view.calculations.annualNet, 123.75)
  close(view.calculations.payback, 650 / 123.75)
  close(view.calculations.requiredKwh, 25342.465753424658)
  close(view.calculations.requiredTrips, 126.71232876712328)
  assert.match(view.pages[1].v[2], /^7\.3 \/ 10$/)
  assert.match(view.pages[5].v[6], /\+195/)
  assert.match(view.pages[11].v[6], /^5\.3 年$/)
  assert.match(view.pages[11].notes, /未计税费、融资、折旧、残值、爬坡/)
  assert.ok(view.pages.every((page) => page.notes && page.footerLabel))
  assert.match(view.pages[0].footerLabel, /演示数据/)
})

test('空白模板不虚构数值；有数据时才计算缺口和回收期', () => {
  const context = load(['layouts.js', 'site.js'], 'globalThis.template = siteTemplate')
  const template = context.template
  const blank = template.snapshot({ template: 'site', data: template.blankData() })
  assert.equal(blank.pages.length, 15)
  assert.equal(blank.calculations.overall, null)
  assert.equal(blank.calculations.payback, null)
  assert.equal(blank.pages[5].v[6], '待填')
  assert.equal(blank.pages[11].v[6], '待测算')
  assert.deepEqual(Array.from(blank.pages[2].v).slice(1, 9), [
    '区位与交通', '0', '市场需求', '0', '竞争环境', '0', '配套条件', '0',
  ])
  assert.ok(blank.pages.every((page) => page.v.every((v) => !/NaN|undefined|Infinity/.test(v))))
  const loss = template.snapshot({
    template: 'site',
    data: { ...template.demoData(), dailyKwh: 10000, fixedAnnual: 200 },
  })
  assert.ok(loss.calculations.annualNet < 0)
  assert.equal(loss.pages[11].v[6], '无法回收')
  assert.match(loss.pages[11].v[7], /静态无法回收/)
  assert.throws(
    () => template.snapshot({ template: 'site', data: { ...template.demoData(), locScore: 11 } }),
    /区位与交通评分应在 0–10 分之间/,
  )
  assert.throws(
    () => template.snapshot({ template: 'site', data: { ...template.demoData(), days: 3.5 } }),
    /年运营天数.*整数/,
  )
})

test('选址参数更新保持原稿不变，只重算绑定页面', () => {
  const context = load(
    ['layouts.js', 'finance-model.js', 'finance.js', 'site.js', 'actions.js'],
    'globalThis.api = { template: siteTemplate, actions: solarActions }',
  )
  const { template, actions } = context.api
  const data = template.demoData()
  const source = template.snapshot({ template: 'site', data })
  const deck = {
    theme: 6,
    modelInputs: { template: 'site', data: structuredClone(data) },
    pages: source.pages.map((page, index) => ({ ...page, link: { group: 'main', index } })),
  }
  deck.pages.push({ kind: 'list', v: ['手填页面', '保留原样', '100 辆次', ''] })
  const described = actions.describe(deck, 0)
  assert.equal(described.models[0].template, 'site')
  assert.equal(described.siteFields.find(([key]) => key === 'midDemand')[1], '中性情景需求')
  const plan = actions.propose(deck, 0, [
    { op: 'site', group: 'main', params: { midDemand: 600, elecPrice: 0.8 } },
  ])
  assert.equal(plan.deck.modelInputs.data.midDemand, 600)
  assert.equal(plan.deck.pages[5].v[6], '+275 辆次/日')
  assert.match(plan.deck.pages[8].v[6], /^1\.13 元\/度$/)
  assert.equal(plan.deck.pages.at(-1).v[1], '保留原样')
  assert.equal(deck.modelInputs.data.midDemand, 520)
  assert.equal(deck.pages[5].v[6], '+195 辆次/日')
  assert.ok(plan.warnings.includes('修改选址评估参数'))
  assert.ok(plan.changes.length >= 4)
  assert.throws(
    () => actions.propose(deck, 0, [{ op: 'site', group: 'main', params: { title: '无效字段' } }]),
    /参数无效 title/,
  )
})
