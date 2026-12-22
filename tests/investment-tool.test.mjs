import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function loadTool() {
  const context = vm.createContext({
    console,
    structuredClone,
    Number,
    Math,
    JSON,
    Object,
    Array,
    String,
    Set,
    Date,
    Intl,
  })
  for (const file of ['finance-model.js', 'investment-tool.js'])
    vm.runInContext(
      readFileSync(new URL('../solar/' + file, import.meta.url), 'utf8'),
      context,
      { filename: file },
    )
  return {
    DEFAULT: vm.runInContext('financeModel.DEFAULT', context),
    tool: vm.runInContext('investmentTool', context),
  }
}

const { DEFAULT, tool } = loadTool()
const fresh = () => structuredClone(DEFAULT)
const closeTo = (actual, expected, tolerance) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} 与 ${expected} 的偏差超过 ${tolerance}`,
  )

test('单站投资测算默认值与财务模型口径一致', () => {
  const { result, error } = tool.calculate(fresh())
  assert.equal(error, undefined)
  closeTo(result.m.capex, 264.0801, 0.001)
  closeTo(result.m.irr, 0.100339, 0.00001)
  closeTo(result.m.npv, 31.2181, 0.001)
  closeTo(result.m.payback, 6.5251, 0.001)
  assert.equal(result.m.checks.every((check) => check.ok), true)
  assert.equal(tool.matchPreset(DEFAULT.levels), 'P4')
})

test('精度预设识别与四档重算', () => {
  for (const id of ['P1', 'P2', 'P3', 'P4']) {
    const params = fresh()
    params.levels = { ...tool.presets[id].levels }
    assert.equal(tool.matchPreset(params.levels), id)
    const { result, error } = tool.calculate(params)
    assert.equal(error, undefined, id)
    assert.ok(Number.isFinite(result.m.irr), id)
    assert.ok(Number.isFinite(result.m.payback), id)
  }
  const custom = fresh()
  custom.levels.capex = 2
  assert.equal(tool.matchPreset(custom.levels), 'custom')
})

test('参数校验拦截占比、运营天数、整数与零车次', () => {
  const tariffs = fresh()
  tariffs.rev.peak = 0.3
  assert.match(tool.calculate(tariffs).error, /峰、平、谷/)

  const days = fresh()
  days.rev.days = 400
  assert.match(tool.calculate(days).error, /年运营天数/)

  const years = fresh()
  years.years = 10.5
  assert.match(tool.calculate(years).error, /整数/)

  const noTrips = fresh()
  noTrips.rev.gSigned = 0
  noTrips.rev.gIntent = 0
  noTrips.rev.gCold = 0
  assert.match(tool.calculate(noTrips).error, /有效日车次/)

  const noName = fresh()
  noName.name = '   '
  assert.match(tool.calculate(noName).error, /项目名称/)
})

test('L3 三情景展示有效日车次并随服务费调整', () => {
  const rows = tool.scenarioRows(fresh())
  assert.deepEqual(
    Array.from(rows, (row) => row.name),
    ['悲观', '中性', '乐观'],
  )
  assert.deepEqual(
    Array.from(rows, (row) => row.volume),
    [20, 32, 38.4],
  )
  closeTo(rows[0].fee, 0.442, 1e-9)
  closeTo(rows[2].fee, 0.572, 1e-9)
  assert.ok(rows[2].irr > rows[1].irr)
})

test('L3 高峰占用率按有效日车次计算，不读取失真的 rev.trips', () => {
  const params = fresh()
  params.rev.gSigned = 20
  params.rev.gSignedT = 1
  params.rev.gIntent = 0
  params.rev.gCold = 0
  params.rev.trips = 80
  const { result, error } = tool.calculate(params)
  assert.equal(error, undefined)
  closeTo(result.m.occupy, 20 * 0.6 * 1.125 / (8 * 6), 1e-12)
  closeTo(result.m.occupy, 0.28125, 1e-12)
})

test('敏感性、基本电费情景与结论摘要输出完整', () => {
  const params = fresh()
  const { result } = tool.calculate(params)
  const sensitivity = tool.sensitivityRows(params, result)
  assert.equal(sensitivity.length, 6)
  const capex = sensitivity.find((row) => row.name === 'CAPEX')
  assert.ok(capex.lowIrr > capex.base)
  assert.ok(capex.highIrr < capex.base)

  const tariffs = tool.tariffScenarios(params)
  assert.equal(tariffs.length, 4)
  assert.equal(tariffs[1].name, '2030起征')
  assert.equal(tariffs[0].irr, result.m.irr)

  const summary = tool.summaryFor(params, result)
  assert.equal(summary.tone, 'good')
  assert.equal(summary.failed.length, 0)
  const text = tool.summaryText(params, result)
  assert.match(text, /项目总投资：264\.08 万元/)
  assert.match(text, /项目 IRR：10\.0%/)
  assert.match(text, /静态回收期：6\.53 年/)
  assert.match(text, /结论：全部红线通过/)
  assert.match(text, /仅作内部初筛/)
})
