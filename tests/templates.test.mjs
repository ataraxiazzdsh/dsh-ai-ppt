import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const solar = new URL('../solar/', import.meta.url)

function load() {
  const context = vm.createContext({
    structuredClone,
    URL,
    Blob,
    console,
    truckPics: { huaweiLogo: { ratio: 309 / 68 } },
    esc: (value) =>
      String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('"', '&quot;'),
  })
  vm.runInContext(
    readFileSync(new URL('user-fixed-templates.js', solar), 'utf8'),
    context,
    { filename: 'user-fixed-templates.js' },
  )
  vm.runInContext(
    readFileSync(new URL('layouts.js', solar), 'utf8'),
    context,
    { filename: 'layouts.js' },
  )
  vm.runInContext(
    `globalThis.api = {
      themes,
      reportExample,
      styleTemplates,
      fixedTemplates,
      normalizeLayout,
      isReportPage,
      scene,
      slide,
      page,
    }`,
    context,
  )
  return context.api
}

function loadFinanceEntry() {
  const context = vm.createContext({
    structuredClone,
    URL,
    Blob,
    console,
    truckPics: { huaweiLogo: { ratio: 309 / 68 } },
  })
  for (const file of ['layouts.js', 'finance-model.js', 'finance.js'])
    vm.runInContext(
      readFileSync(new URL(file, solar), 'utf8'),
      context,
      { filename: file },
    )
  vm.runInContext('globalThis.api = finance.templateEntry()', context)
  return context.api
}

const geometry = (parts) =>
  parts
    .filter((part) => part.type !== 'photo')
    .map((part) => ({
      type: part.type,
      x: part.x,
      y: part.y,
      w: part.w,
      h: part.h,
      size: part.size ?? null,
      bold: part.bold ?? null,
      key: part.key ?? null,
    }))

test('模板中心只把纯视觉主题放入风格模板', () => {
  const { themes, styleTemplates, fixedTemplates } = load()
  assert.equal(themes[6], '能源红白')
  assert.ok(!themes.includes('数字能源汇报'))
  const styles = styleTemplates()
  assert.equal(styles.length, themes.length)
  for (const item of styles) {
    assert.equal(item.layoutFamily, 'standard')
    assert.equal(item.pages.length, 1)
    assert.equal(item.template, undefined)
    assert.match(item.info, /配色/)
  }
  const fixed = fixedTemplates()
  const report = fixed.find((item) => item.template === 'energy-report')
  assert.equal(report.name, '数字能源汇报')
  assert.equal(report.pages.length, 9)
  assert.equal(report.layoutFamily, 'report')
  assert.deepEqual(
    Array.from(report.pages, (page) => page.kind),
    ['cover', 'section', 'list', 'metrics', 'chart', 'compare', 'cards', 'steps', 'closing'],
  )
  assert.ok(report.pages.every((page) => page.scene === 'report'))
  const site = fixed.find((item) => item.template === 'site')
  assert.equal(site.name, '重卡充电场站 · 选址评估')
  assert.equal(site.pages.length, 15)
  assert.ok(site.pages.every((page) => page.scene === 'report'))
})

test('用户保存的单站投资评估已内置为十二页固定模板', () => {
  const { fixedTemplates, slide } = load()
  const fixed = fixedTemplates()
  const investment = fixed.find(
    (item) => item.name === '重卡充电站 单站投资评估',
  )
  assert.ok(investment)
  assert.equal(investment.template, undefined)
  assert.equal(investment.layoutFamily, 'standard')
  assert.equal(investment.layoutVersion, 2)
  assert.equal(investment.theme, 6)
  assert.equal(investment.pages.length, 12)
  assert.ok(investment.pages.every((page) => page.kind === 'original'))
  assert.equal(investment.assets && Object.keys(investment.assets).length, 0)
  assert.match(investment.info, /原版式可编辑/)
  assert.deepEqual(
    Array.from(investment.pages, (page) => page.v[0]),
    [
      '重卡充电站  单站投资评估',
      '一页纸结论：静态回收 ___ 年，建议有条件投资',
      '站点概况：___ kW / ___ 把枪，___ 年 ___ 月投运',
      '货源：周边 ___ 台电动重卡，已锁定 ___ 台',
      '投资：总额 ___ 万元，单位投资 ___ 元/kW',
      '成本：加权电价 ___ 元/kWh，年固定成本 ___ 万元',
      '收益：中性情景回收 ___ 年、IRR ___%',
      '敏感性：日充电量每少 ___ kWh，回收期延长 ___ 年',
      '风险：最坏情况是车流只有预测的 ___%',
      '交易：股 ___ 债 ___，杠杆后 IRR ___%',
      '前置条件：租期、报装、保底电量，三条全过才可投',
      '决议：建议投 ___ 万元，按里程碑付款',
    ],
  )
  for (let i = 0; i < investment.pages.length; i++) {
    const html = slide(investment, i)
    assert.ok(html.includes('nativeSlide'))
    assert.ok(html.includes('nativeTextBox'))
    assert.ok(html.length > 1000, `第 ${i + 1} 页预览为空`)
  }
  assert.equal(
    investment.pages.reduce((sum, page) => sum + page.v.length, 0),
    503,
  )
})

test('财务测算三个版本合并为一个固定模板入口', () => {
  const entry = loadFinanceEntry()
  assert.equal(entry.template, 'finance')
  assert.equal(entry.name, '财务测算')
  assert.match(entry.meta, /粗略版 \/ 适中版 \/ 详细版/)
  assert.match(entry.meta, /3 \/ 5 \/ 11 页/)
  assert.equal(entry.pages.length, 1)
  assert.equal(entry.layoutFamily, 'report')
  assert.equal(entry.layoutVersion, 2)
})

test('固定模板切换视觉主题只换配色，不改变页面几何', () => {
  const { reportExample, scene } = load()
  const deck = reportExample()
  for (let i = 0; i < deck.pages.length; i++) {
    const base = geometry(scene(deck, i))
    for (let theme = 0; theme < 7; theme++) {
      assert.deepEqual(
        geometry(scene({ ...deck, theme }, i)),
        base,
        `第 ${i + 1} 页在主题 ${theme} 下改变了布局`,
      )
    }
    const red = scene(deck, i)
    const dark = scene({ ...deck, theme: 0 }, i)
    assert.notDeepEqual(red, dark, `第 ${i + 1} 页没有应用视觉主题颜色`)
  }
})

test('普通稿件选择能源红白时仍使用普通版式', () => {
  const { page, scene, isReportPage } = load()
  const deck = {
    theme: 6,
    layoutFamily: 'standard',
    layoutVersion: 2,
    pages: [
      page('cards', '普通三栏页', '左栏内容', '中栏内容', '右栏内容'),
    ],
  }
  assert.equal(isReportPage(deck, 0), false)
  const parts = scene(deck, 0)
  const title = parts.find((part) => part.type === 'text' && part.key === 0)
  assert.equal(title.y, 74)
  assert.equal(title.size, 43)
  assert.ok(!parts.some((part) => part.photo === 'huaweiLogo'))
  const other = scene({ ...deck, theme: 3 }, 0)
  assert.deepEqual(geometry(parts), geometry(other))
})

test('旧版主题 6 稿件迁移后保留数字能源汇报版式', () => {
  const { page, normalizeLayout, isReportPage, scene } = load()
  const legacy = {
    theme: 6,
    pages: [page('cards', '旧稿三栏页', '左栏内容', '中栏内容', '右栏内容')],
  }
  normalizeLayout(legacy)
  assert.equal(legacy.layoutFamily, 'report')
  assert.equal(legacy.layoutVersion, 2)
  assert.equal(isReportPage(legacy, 0), true)
  const title = scene(legacy, 0).find(
    (part) => part.type === 'text' && part.key === 0,
  )
  assert.equal(title.y, 35)

  const fresh = {
    theme: 6,
    layoutFamily: 'standard',
    layoutVersion: 2,
    pages: [page('cards', '新稿三栏页', '左栏内容', '中栏内容', '右栏内容')],
  }
  normalizeLayout(fresh)
  assert.equal(fresh.layoutFamily, 'standard')
  assert.equal(isReportPage(fresh, 0), false)
})
