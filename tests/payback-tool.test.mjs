import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const html = readFileSync(
  new URL('../solar/payback-calculator.html', import.meta.url),
  'utf8',
)

function loadCore() {
  const source = html.match(
    /<script id="payback-core">([\s\S]*?)<\/script>/,
  )?.[1]
  assert.ok(source, '单文件 HTML 应包含内联计算核心')
  const context = vm.createContext({ console, Intl })
  vm.runInContext(source, context, { filename: 'payback-calculator.html' })
  return vm.runInContext('paybackCore', context)
}

const E = loadCore()
const fresh = () => E.defaults()
const closeTo = (actual, expected, tolerance) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} 与 ${expected} 的偏差超过 ${tolerance}`,
  )

test('交付物为无外部依赖的单文件 HTML', () => {
  assert.match(html, /<style>[\s\S]*<\/style>/)
  assert.equal(/<link[^>]+stylesheet/i.test(html), false)
  assert.equal(/<script[^>]+src=/i.test(html), false)
  assert.match(html, /<script id="payback-core">/)
  assert.match(html, /<script id="payback-ui">/)
  assert.ok(html.length > 50000)
})

test('默认值就是验收样例，参数通过校验', () => {
  const data = fresh()
  assert.equal(E.validate(data).valid, true)
  assert.equal(data.equipment + data.civil + data.highVoltage + data.externalLine + data.otherStartup, 600)
  assert.equal(data.landRent + data.labor + data.maintenance, 40)
  assert.equal(data.targetYears, 6)
  assert.equal(data.serviceFee, 0.3)
  assert.equal(data.dailyKwh, 400)
  assert.equal(data.operatingDays, 330)
  assert.equal(data.variableCost, 0)
  assert.equal(data.transformerKva, 800)
  assert.equal(data.powerFactor, 0.9)
  assert.equal(data.highVoltageKva, '')
  assert.equal(data.pilePowerKw, 720)
  assert.equal(data.singlePowerKw, 60)
  assert.equal(data.efficiency, 0.92)
  assert.equal(data.windowHours, 12)
  assert.equal(data.loadFactor, 0.8)
})

test('验收样例的算法 A 数值、取整方向和回收期正确', () => {
  const r = E.analyze(fresh())
  const a = r.a
  assert.equal(a.investment, 600)
  assert.equal(a.annualCost, 40)
  assert.equal(a.annualizedFixedCost, 140)
  assert.equal(a.perVehicleAnnualRevenue, 3.96)
  assert.equal(a.perVehicleAnnualNet, 3.96)
  assert.equal(a.perVehicleAnnualKwh, 132000)
  closeTo(a.requiredVehiclesExact, 35.353535, 1e-6)
  assert.equal(a.requiredVehicles, 36)
  assert.equal(a.dailyTotalKwh, 14400)
  assert.equal(a.annualTotalKwh, 4752000)
  closeTo(a.singleChargeHours, 7.246377, 1e-6)
  closeTo(a.stationFullLoadHours, 21.73913, 1e-6)
  assert.equal(a.annualNetCashFlow, 102.56)
  closeTo(a.actualPaybackYears, 5.850234, 1e-6)
})

test('验收样例的算法 B、容量限制和增容底线正确', () => {
  const r = E.analyze(fresh())
  const b = r.b
  assert.equal(b.power.transformerLimitKw, 720)
  assert.equal(b.power.highVoltageLimitKw, 720)
  assert.equal(b.power.pileLimitKw, 720)
  assert.equal(b.power.availablePowerKw, 720)
  closeTo(b.breakEvenAnnualKwh, 4666666.666667, 1e-6)
  closeTo(b.breakEvenDailyKwh, 14141.414141, 1e-6)
  closeTo(b.fixedCostAtBreakEven, 0.3, 1e-9)
  closeTo(b.maxDailyKwh, 6359.04, 1e-9)
  closeTo(b.maxAnnualKwh, 2098483.2, 1e-6)
  closeTo(b.capacityVehiclesExact, 15.8976, 1e-6)
  assert.equal(b.capacityVehicles, 15)
  assert.equal(b.requiredVehicles, 36)
  assert.equal(b.capacityEnough, false)
  closeTo(b.fixedCostAtMax, 0.667149, 1e-6)
  closeTo(b.requiredAvailablePowerKw, 1601.156492, 1e-6)
  assert.equal(b.capacityVehicles, 15)
  assert.equal(b.netCashAtCapacity, 19.4)
  closeTo(b.paybackAtCapacity, 30.927835, 1e-6)
})

test('顶部结论给出可行车数、瓶颈、实际回收期和两种时间口径', () => {
  const r = E.analyze(fresh())
  assert.equal(r.feasible, false)
  assert.equal(r.feasibleVehicles, 15)
  assert.equal(r.bottleneckText, '电力容量 / 运营窗口')
  assert.equal(r.capacityGapKw, 881.156492)
  assert.equal(r.dailyKwh, 6000)
  assert.equal(r.annualKwh, 1980000)
  closeTo(r.singleChargeHours, 7.246377, 1e-6)
  closeTo(r.stationFullLoadHours, 9.057971, 1e-6)
  closeTo(r.actualPaybackYears, 30.927835, 1e-6)
  assert.equal(r.consistencyOk, true)
  assert.equal(r.a.requiredVehicles, r.b.requiredVehicles)
})

test('提高可用功率后按目标回收期可行', () => {
  const expanded = {
    ...fresh(),
    transformerKva: 2000,
    highVoltageKva: 2000,
    pilePowerKw: 1800,
  }
  const r = E.analyze(expanded)
  assert.equal(r.power.availablePowerKw, 1800)
  assert.equal(r.b.capacityEnough, true)
  assert.equal(r.feasible, true)
  assert.equal(r.feasibleVehicles, 36)
  assert.equal(r.bottleneckText, '无')
  closeTo(r.actualPaybackYears, 5.850234, 1e-6)
  assert.equal(r.dailyKwh, 14400)
})

test('单车充电功率不足时识别运营窗口瓶颈', () => {
  const r = E.analyze({
    ...fresh(),
    transformerKva: 2000,
    highVoltageKva: 2000,
    pilePowerKw: 1800,
    singlePowerKw: 20,
  })
  closeTo(r.singleChargeHours, 21.73913, 1e-6)
  assert.equal(r.capacityOk, true)
  assert.equal(r.singleWindowOk, false)
  assert.equal(r.feasible, false)
  assert.match(r.bottleneckText, /运营窗口/)
})

test('车位按接替使用换算日周转能力，不直接等于可绑定车辆数', () => {
  const r = E.analyze({
    ...fresh(),
    transformerKva: 2000,
    highVoltageKva: 2000,
    pilePowerKw: 1800,
    parkingLimit: 20,
  })
  assert.equal(r.stalls.limited, true)
  assert.equal(r.stalls.count, 20)
  closeTo(r.stalls.dailyVehiclesExact, 26.496, 1e-6)
  assert.equal(r.stalls.dailyVehicles, 26)
  assert.equal(r.stalls.ok, false)
  assert.equal(r.feasible, false)
  assert.equal(r.feasibleVehicles, 26)
  assert.match(r.bottleneckText, /车位\/桩数周转/)
  closeTo(r.actualPaybackYears, 600 / (26 * 3.96 - 40), 1e-6)
})

test('6 个车位可通过高频周转服务超过 6 辆车', () => {
  const r = E.analyze({
    ...fresh(),
    transformerKva: 2000,
    highVoltageKva: 2000,
    pilePowerKw: 1800,
    dailyKwh: 120,
    singlePowerKw: 120,
    windowHours: 24,
    loadFactor: 1,
    parkingLimit: 6,
  })
  closeTo(r.singleChargeHours, 1.086957, 1e-6)
  closeTo(r.stalls.dailyVehiclesExact, 132.479942, 1e-6)
  assert.equal(r.stalls.dailyVehicles, 132)
  assert.equal(r.stalls.ok, true)
  assert.equal(r.b.capacityEnough, true)
  assert.equal(r.feasible, true)
  assert.equal(r.a.requiredVehicles, 118)
  assert.equal(r.feasibleVehicles, 118)
})

test('q 小于 400 时按实际补电量计算收入和电量', () => {
  const r = E.analyze({ ...fresh(), dailyKwh: 300 })
  assert.equal(r.a.perVehicleAnnualKwh, 99000)
  assert.equal(r.a.perVehicleAnnualRevenue, 2.97)
  closeTo(r.a.requiredVehiclesExact, 140 / 2.97, 1e-6)
  assert.equal(r.a.requiredVehicles, Math.ceil(140 / 2.97 - 1e-9))
  assert.equal(r.a.dailyTotalKwh, r.a.requiredVehicles * 300)
})

test('变动成本同时影响每车净收入、需求车数和盈亏平衡电量', () => {
  const r = E.analyze({ ...fresh(), variableCost: 0.1 })
  assert.equal(r.a.netUnitMargin, 0.2)
  assert.equal(r.a.perVehicleAnnualRevenue, 3.96)
  assert.equal(r.a.perVehicleAnnualNet, 2.64)
  closeTo(r.a.requiredVehiclesExact, 140 / 2.64, 1e-6)
  assert.equal(r.a.requiredVehicles, Math.ceil(140 / 2.64 - 1e-9))
  closeTo(r.b.breakEvenAnnualKwh, 7000000, 1e-6)
  assert.equal(r.b.fixedCostAtBreakEven, 0.2)
})

test('高电压接入容量未填时默认等于变压器容量，填写时参与最小值', () => {
  const equal = E.powerDetails(fresh())
  assert.equal(equal.highVoltageKva, 800)
  assert.equal(equal.highVoltageLimitKw, 720)
  const limited = E.powerDetails({ ...fresh(), highVoltageKva: 600 })
  assert.equal(limited.highVoltageLimitKw, 540)
  assert.equal(limited.availablePowerKw, 540)
})

test('非法缺口、零保护参数和取整参数返回对应校验错误', () => {
  const feeLow = E.validate({ ...fresh(), variableCost: 0.3 })
  assert.equal(feeLow.valid, false)
  assert.ok(feeLow.errors.some((error) => error.key === 'serviceFee'))
  assert.ok(feeLow.errors.some((error) => error.key === 'variableCost'))
  assert.match(E.validate({ ...fresh(), targetYears: 0 }).errors[0].message, /T/)
  assert.match(E.validate({ ...fresh(), windowHours: 0 }).errors[0].message, /H/)
  assert.match(E.validate({ ...fresh(), transformerKva: 0 }).errors[0].message, /S/)
  assert.match(E.validate({ ...fresh(), powerFactor: 0 }).errors[0].message, /cosφ/)
  assert.match(E.validate({ ...fresh(), operatingDays: 330.5 }).errors[0].message, /整数/)
  assert.match(E.validate({ ...fresh(), parkingLimit: 1.5 }).errors[0].message, /整数/)
  assert.match(
    E.validate({
      ...fresh(),
      equipment: 0,
      civil: 0,
      highVoltage: 0,
      externalLine: 0,
      otherStartup: 0,
    }).errors[0].message,
    /大于 0/,
  )
})

test('敏感性分析覆盖目标回收期和服务费固定档位', () => {
  const targetRows = E.sensitivity(fresh(), 'targetYears', [4, 5, 6, 8])
  assert.deepEqual(
    Array.from(targetRows, (row) => row.value),
    [4, 5, 6, 8],
  )
  assert.ok(targetRows.every((row) => row.valid))
  assert.ok(targetRows.every((row) => row.capacityVehicles === 15))
  assert.ok(targetRows.every((row) => row.requiredVehicles >= 25))
  const feeRows = E.sensitivity(fresh(), 'serviceFee', [0.2, 0.3, 0.4])
  assert.deepEqual(
    Array.from(feeRows, (row) => row.value),
    [0.2, 0.3, 0.4],
  )
  assert.ok(feeRows[0].requiredVehicles > feeRows[1].requiredVehicles)
  assert.ok(feeRows[1].requiredVehicles > feeRows[2].requiredVehicles)
})
