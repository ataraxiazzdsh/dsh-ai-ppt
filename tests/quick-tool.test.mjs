import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function loadEstimator() {
  const context = vm.createContext({ console, Intl })
  vm.runInContext(
    readFileSync(new URL('../solar/quick-tool.js', import.meta.url), 'utf8'),
    context,
    { filename: 'quick-tool.js' },
  )
  return vm.runInContext('quickEstimator', context)
}

const E = loadEstimator()
const day = new Date(2026, 11, 22)
const fresh = () => E.defaults(day)
const closeTo = (actual, expected, tolerance) =>
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${actual} 与 ${expected} 的偏差超过 ${tolerance}`,
  )

test('三个快速开场预设均通过校验且口径各不相同', () => {
  const presets = E.presets(day)
  assert.deepEqual(Object.keys(presets), ['fast', 'park', 'pilot'])
  for (const [id, preset] of Object.entries(presets)) {
    assert.equal(E.issue(preset), '', id)
    const result = E.calculate(preset)
    assert.ok(result.capex > 0, id)
    assert.ok(Number.isFinite(result.annualEbitda), id)
  }
  const fast = E.calculate(presets.fast)
  const park = E.calculate(presets.park)
  const pilot = E.calculate(presets.pilot)
  assert.deepEqual(
    [fast.capex, park.capex, pilot.capex],
    [260, 350, 125],
  )
  assert.ok(fast.dailyCapacity > park.dailyCapacity)
  assert.ok(park.dailyCapacity > pilot.dailyCapacity)
})

test('默认面谈案例得到投入、EBITDA、回收期与回本日期', () => {
  const data = fresh()
  assert.equal(data.opDate, '2027-01-01')
  assert.equal(E.issue(data), '')
  const r = E.calculate(data)
  assert.equal(r.capex, 260)
  assert.equal(r.dailyDemand, 45000)
  assert.equal(r.dailyCapacity, 30600)
  assert.equal(r.annualKwh, 10098000)
  assert.equal(r.annualServiceRevenue, 302.94)
  assert.equal(r.annualVariableCost, 50.49)
  assert.equal(r.annualEbitda, 232.45)
  closeTo(r.paybackYears, 1.11852, 1e-6)
  assert.equal(r.paybackDays, 409)
  assert.equal(r.paybackDate, '2028-02-14')
  closeTo(r.annualRoi, 89.4038, 0.0001)
})

test('计划需求超过产能时按日交付上限计算收益并提示缺口', () => {
  const r = E.calculate({
    ...fresh(),
    trips: 200,
    unit: 300,
  })
  assert.equal(r.dailyDemand, 60000)
  assert.equal(r.delivered, 30600)
  assert.equal(r.unmet, 29400)
  assert.equal(r.utilization, 100)
  assert.equal(r.annualEbitda, 232.45)
  assert.equal(r.maxDailyTrips, 102)
  assert.equal(r.maxVehicles, 51)
  assert.equal(r.unservedTrips, 98)

  const enough = E.calculate({ ...fresh(), powerKw: 2700 })
  assert.equal(enough.unmet, 0)
  assert.equal(enough.utilization, 98.0392)
  assert.equal(enough.annualEbitda, 351.25)
})

test('按一年目标反推车流、车辆和服务费，并识别产能不足', () => {
  const r = E.calculate(fresh())
  assert.equal(r.targetYears, 1)
  closeTo(r.requiredDailyKwh, 33939.393939, 1e-6)
  assert.equal(r.requiredTrips, 114)
  assert.equal(r.requiredVehicles, 57)
  assert.equal(r.targetFeasible, false)
  closeTo(r.requiredFee, 0.32728263, 1e-8)
  assert.equal(r.breakEvenTrips, 9)
  closeTo(r.breakEvenFee, 0.069805902, 1e-8)

  const expanded = E.calculate({ ...fresh(), powerKw: 2700 })
  assert.equal(expanded.targetFeasible, true)
})

test('服务费无法覆盖变动成本时不虚构回收期和目标车流', () => {
  const r = E.calculate({ ...fresh(), fee: 0.05 })
  assert.equal(r.margin, 0)
  assert.equal(r.paybackYears, null)
  assert.equal(r.paybackDate, '')
  assert.equal(r.requiredTrips, null)
  assert.equal(r.requiredVehicles, null)
  assert.equal(r.breakEvenTrips, null)
  assert.equal(r.targetFeasible, false)
})

test('车队视角给出综合价、单次与单车月均支出及降价收益', () => {
  const f = E.calculate(fresh()).fleet
  assert.equal(f.vehicles, 75)
  assert.equal(f.comprehensiveRate, 1)
  assert.equal(f.perTripTotal, 300)
  assert.equal(f.perTripService, 90)
  assert.equal(f.annualEnergySpend, 706.86)
  assert.equal(f.annualServiceSpend, 302.94)
  assert.equal(f.annualTotalSpend, 1009.8)
  assert.equal(f.perVehicleMonthlyTotal, 1.122)
  assert.equal(f.perVehicleAnnualKwh, 134640)
  assert.equal(f.savingPerCent, 10.098)
  assert.equal(f.savingPerCentPerVehicleMonth, 112.2)
})

test('业主视角换算流水分成、长期累计及对投资方回收期的影响', () => {
  const r = E.calculate(fresh())
  const o = r.owner
  closeTo(o.perOnePercent, 3.0294, 1e-8)
  closeTo(o.breakEvenSharePct, 1.6505, 1e-4)
  assert.equal(o.shareIncome, 15.147)
  assert.equal(o.difference, 10.147)
  assert.equal(o.leaseFixed, 50)
  assert.equal(o.leaseShare, 151.47)
  assert.equal(o.investorEbitda, 222.303)
  closeTo(o.investorPayback, 1.169575, 1e-6)
  assert.ok(o.investorPayback > r.paybackYears)

  const highShare = E.calculate({ ...fresh(), sharePct: 100 })
  assert.ok(highShare.owner.investorEbitda < 0)
  assert.equal(highShare.owner.investorPayback, null)
})

test('回本日期按投运日加回收天数，并正确处理闰年', () => {
  assert.equal(E.addDays('2024-02-28', 1), '2024-02-29')
  assert.equal(E.addDays('2024-02-28', 2), '2024-03-01')
  assert.equal(E.addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(E.addDays('bad-date', 1), '')
  assert.equal(E.dateText('2028-02-14'), '2028年2月14日')
  assert.equal(E.nextMonth(new Date(2026, 11, 22)), '2027-01-01')

  const r = E.calculate({ ...fresh(), opDate: '2026-12-30' })
  assert.equal(r.paybackDate, '2028-02-12')
})

test('参数校验拦截非法投入、车次、补能、天数、边界和日期', () => {
  assert.match(E.issue({ ...fresh(), equipment: -1 }), /充电设备/)
  assert.match(
    E.issue({ ...fresh(), equipment: 0, grid: 0, civil: 0, pre: 0 }),
    /总投资必须大于 0/,
  )
  assert.match(E.issue({ ...fresh(), trips: 1.5 }), /整数/)
  assert.match(E.issue({ ...fresh(), trips: 0 }), /整数/)
  assert.match(E.issue({ ...fresh(), unit: 0 }), /单次补能/)
  assert.match(E.issue({ ...fresh(), fee: 20.1 }), /服务费/)
  assert.match(E.issue({ ...fresh(), fee: -0.01 }), /服务费/)
  assert.match(E.issue({ ...fresh(), buyPrice: 0 }), /购电电价/)
  assert.match(E.issue({ ...fresh(), variable: 1 }), /度电变动成本/)
  assert.match(E.issue({ ...fresh(), days: 367 }), /年有效运营天数/)
  assert.match(E.issue({ ...fresh(), days: 330.5 }), /年有效运营天数/)
  assert.match(E.issue({ ...fresh(), rent: -1 }), /场地租金/)
  assert.match(E.issue({ ...fresh(), powerKw: 0 }), /整站可用功率/)
  assert.match(E.issue({ ...fresh(), hours: 24.1 }), /日等效满负荷小时/)
  assert.match(E.issue({ ...fresh(), targetYears: 0 }), /目标回收期/)
  assert.match(E.issue({ ...fresh(), opDate: '2027-02-31' }), /无效/)
  assert.match(E.issue({ ...fresh(), opDate: '2027/01/01' }), /计划投运日期/)
})
