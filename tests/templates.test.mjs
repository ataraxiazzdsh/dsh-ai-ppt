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
  })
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
