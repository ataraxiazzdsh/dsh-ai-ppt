import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const solar = new URL('../solar/', import.meta.url)

function loadWorkbench(integration = false) {
  const context = vm.createContext({
    structuredClone,
    URL,
    Blob,
    console,
    crypto: globalThis.crypto,
  })
  if (integration) {
    vm.runInContext(
      "globalThis.page = (...args) => ({ kind: args[0], v: args.slice(1) }); globalThis.SOLAR_LAYOUT_VERSION = 'test'; globalThis.esc = (value) => String(value ?? '')",
      context,
    )
    vm.runInContext(
      readFileSync(new URL('truck.js', solar), 'utf8'),
      context,
      { filename: 'truck.js' },
    )
  }
  vm.runInContext(
    readFileSync(new URL('workbench.js', solar), 'utf8'),
    context,
    { filename: 'workbench.js' },
  )
  vm.runInContext(
    integration
      ? 'globalThis.api = { C: workbenchCore, pitch, calcStation, periodLabel, stationPreview }'
      : 'globalThis.api = { C: workbenchCore }',
    context,
  )
  return context.api
}

const { C } = loadWorkbench()

function manualInvestment() {
  return {
    ...C.investBlank().data,
    name: '松江车亭重卡充电站',
    place: '上海松江车亭公路旁',
    owner: '重卡补能项目组',
    area: 2667,
    power: 1800,
    bays: 6,
    guns: 6,
    kw: 400,
    pool: 1800,
    trips: 150,
    unit: 300,
    fee: 0.3,
    years: 1,
    variable: 0.05,
    equipment: 90,
    grid: 90,
    line: 10,
    ground: 50,
    roof: 0,
    other: 0,
    design: 20,
    basic: 0,
    rent: 5,
    service: 5,
    pay: 10,
  }
}

test('两条固定工作流按由浅入深的顺序编排', () => {
  assert.deepEqual(
    Array.from(C.PITCH_STEPS, (step) => step.label),
    ['对象', '来意', '需求', '方案', '资料', '预览'],
  )
  assert.deepEqual(
    Array.from(C.INVEST_STEPS, (step) => step.label),
    ['项目', '场地', '配置', '车流', '投资', '费用', '依据', '测算'],
  )
  assert.equal(C.pitchIssue(C.pitchBlank().data, 0), '请先选择这次宣讲的听众角色。')
  assert.match(C.investIssue(C.investBlank().data, 0), /项目或站点名称/)
})

test('宣讲先问车流与单次补能，再换算需求并推荐起步配置', () => {
  assert.equal(C.pitchDaily({ fleetTrips: 60, charge: 300 }), 18000)
  assert.equal(C.pitchDaily({ fleetTrips: '', charge: '' }), 0)
  assert.equal(C.recommendPitchConfig({ fleetTrips: 40, charge: 200 }), 'pilot')
  assert.equal(C.recommendPitchConfig({ fleetTrips: 60, charge: 300 }), 'standard')
  assert.equal(C.recommendPitchConfig({ fleetTrips: 101, charge: 300 }), 'fast')

  const sample = C.pitchSample()
  assert.equal(
    C.PITCH_STEPS.map((_, index) => C.pitchIssue(sample.data, index)).join(''),
    '',
  )
  const custom = {
    ...sample.data,
    configKey: 'custom',
    guns: 8,
    kw: 240,
    pool: 1921,
  }
  assert.match(C.pitchIssue(custom, 3), /不能超过全部充电枪额定功率之和/)
  assert.match(
    C.pitchIssue({ ...custom, guns: 1, kw: 10, pool: 10 }, 3),
    /接不住这个日需求/,
  )
  assert.match(
    C.pitchIssue({ ...sample.data, fleetTrips: 1.5 }, 2),
    /大于 0 的整数/,
  )
})

test('投资先填四项汇总，可按七项报价拆分，费用与情景分别校验', () => {
  const values = C.investValues({
    ...C.investBlank().data,
    trips: 150,
    unit: 300,
    fee: 0.3,
  })
  assert.equal(values.mid, 45000)
  assert.equal(values.low, 31500)
  assert.equal(values.high, 58500)
  assert.equal(values.lowFee, 0.3)
  assert.equal(values.highFee, 0.3)

  const advanced = C.investValues({
    ...C.investBlank().data,
    trips: 150,
    unit: 300,
    fee: 0.3,
    advanced: true,
    low: 30000,
    lowFee: 0.28,
    high: 50000,
    highFee: 0.32,
  })
  assert.deepEqual(
    Array.from(
      [advanced.low, advanced.lowFee, advanced.mid, advanced.midFee, advanced.high, advanced.highFee],
      Number,
    ),
    [30000, 0.28, 45000, 0.3, 50000, 0.32],
  )

  const costs = {
    equipment: 90,
    grid: 90,
    line: 10,
    ground: 50,
    roof: 0,
    other: 0,
    design: 20,
    basic: 0,
    rent: 5,
    service: 5,
    pay: 10,
  }
  const groups = C.investCapexGroups(costs)
  assert.equal(Number(groups.equipment), 90)
  assert.equal(Number(groups.power), 100)
  assert.equal(Number(groups.civil), 50)
  assert.equal(Number(groups.pre), 20)
  assert.equal(C.investCapexGroups({}).power, '')
  assert.equal(C.investCapexTotal(costs), 260)
  assert.equal(C.investOpexTotal(costs), 20)
})

test('测算逐项拦截尚不合理的边界，示例数据可完整通过', () => {
  const sample = C.investSample()
  assert.equal(
    C.INVEST_STEPS.map((_, index) => C.investIssue(sample.data, index)).join(''),
    '',
  )
  const manual = manualInvestment()
  assert.equal(
    C.INVEST_STEPS.map((_, index) => C.investIssue(manual, index)).join(''),
    '',
  )
  assert.match(
    C.investIssue({ ...manual, pool: 2000 }, 2),
    /超过了拟接入容量/,
  )
  assert.match(
    C.investIssue({ ...manual, advanced: true, low: 50000 }, 3),
    /保守 ≤ 基准 ≤ 乐观/,
  )
  assert.match(
    C.investIssue({ ...manual, advanced: true, lowFee: 0.31, highFee: 0.32 }, 3),
    /三档服务费/,
  )
  assert.match(
    C.investIssue({ ...manual, equipment: 0, grid: 0, line: 0, ground: 0, roof: 0, other: 0, design: 0 }, 4),
    /总投资必须大于 0/,
  )
  assert.match(
    C.investIssue({ ...manual, capexDetail: true, roof: '' }, 4),
    /雨棚排水/,
  )
  assert.match(
    C.investIssue({ ...manual, rent: '' }, 5),
    /场地租金/,
  )
  assert.match(
    C.investIssue({ ...manual, contract: -1 }, 6),
    /保底电量/,
  )
})

test('宣讲示例生成九页稿，主推配置随车流变化', () => {
  const { pitch } = loadWorkbench(true)
  const deck = pitch(C.pitchValues(C.pitchSample().data), 6)
  assert.equal(deck.theme, 6)
  assert.equal(deck.pages.length, 9)
  assert.deepEqual(
    Array.from(deck.pages, (page) => page.kind),
    ['cover', 'list', 'metrics', 'list', 'list', 'cards', 'list', 'steps', 'list'],
  )
  assert.match(deck.pages[2].v.join('|'), /60 次\/日.*200 度.*12,000 度/)
  assert.ok(deck.pages.every((page) => page.notes))
})

test('投资结果联动回收期、达标车次与每车每日两次的绑定车辆数', () => {
  const { calcStation, periodLabel, stationPreview } = loadWorkbench(true)
  const sampleModel = calcStation(C.investValues(C.investSample().data))
  assert.equal(sampleModel.cap, 350)
  assert.equal(sampleModel.fixed, 107)
  assert.equal(sampleModel.limit, 24480)
  assert.equal(sampleModel.trips, 81)
  assert.equal(sampleModel.verdict, '保底待核实')
  assert.equal(periodLabel(sampleModel.base.period), '2.2 年')
  assert.ok(Math.abs(sampleModel.base.earn - 161.056) < 1e-9)
  assert.match(
    stationPreview(C.investValues(C.investSample().data), sampleModel),
    /161\.1 万/,
  )

  const manual = manualInvestment()
  const model = calcStation(C.investValues(manual))
  assert.equal(model.cap, 260)
  assert.equal(model.fixed, 20)
  assert.equal(model.limit, 30600)
  assert.equal(model.margin, 0.25)
  assert.ok(Math.abs(model.base.earn - 232.45) < 1e-9)
  assert.ok(Math.abs(model.base.period - 260 / 232.45) < 1e-12)
  assert.ok(Math.abs(model.target - 33939.393939393936) < 1e-8)
  assert.equal(model.trips, 114)
  assert.equal(Math.ceil(model.trips / 2 - 1e-9), 57)
  assert.equal(model.verdict, '产能不足')
  assert.equal(periodLabel(model.base.period), '1.1 年')
  assert.match(stationPreview(C.investValues(manual), model), /232\.5 万/)
})
