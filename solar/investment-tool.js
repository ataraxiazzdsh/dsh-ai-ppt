/* 常用工具：重卡超充单站投资测算。计算口径复用 finance-model.js。 */
const investmentTool = (() => {
  const { DEFAULT, compute } = financeModel
  const STORAGE_KEY = 'investment-tool-v1'
  const STORAGE_VERSION = 1
  const GROWTH = new Set([
    'rev.pGrowth',
    'rev.feeG',
    'opex.gRent',
    'opex.gLabor',
    'opex.gOm',
    'opex.gOther',
    'cap.growth',
  ])
  const INTEGERS = new Set([
    'startYear',
    'years',
    'capex.hostQty',
    'capex.termQty',
    'capex.lifeHost',
    'capex.lifeTerm',
    'capex.lifeCable',
    'capex.lifeGrid',
    'capex.lifeCivil',
    'capex.lifeAux',
    'layout.spaces',
    'layout.loops',
    'rev.days',
    'rev.feeLock',
    'opex.head',
    'fin.term',
    'fin.grace',
    'cap.start',
  ])
  const PRESETS = {
    P4: {
      label: 'P4 投决 · 3/3/3/3',
      short: 'P4 投决 3/3/3/3',
      levels: { capex: 3, revenue: 3, opex: 3, finance: 3 },
    },
    P3: {
      label: 'P3 EPC 比价 · 3/2/2/3',
      short: 'P3 EPC 比价 3/2/2/3',
      levels: { capex: 3, revenue: 2, opex: 2, finance: 3 },
    },
    P2: {
      label: 'P2 可研 · 2/3/2/2',
      short: 'P2 可研 2/3/2/2',
      levels: { capex: 2, revenue: 3, opex: 2, finance: 2 },
    },
    P1: {
      label: 'P1 初筛 · 1/1/1/1',
      short: 'P1 初筛 1/1/1/1',
      levels: { capex: 1, revenue: 1, opex: 1, finance: 1 },
    },
    custom: { label: '自定义档位', short: '自定义档位', levels: null },
  }

  const SCHEMA = [
    {
      id: 'levels',
      g: '精度档位',
      open: true,
      items: [
        {
          p: 'levels.capex',
          l: '投资模块',
          t: 'select',
          parse: 'int',
          opts: [
            [3, '3 详细'],
            [2, '2 标准'],
            [1, '1 简化'],
          ],
        },
        {
          p: 'levels.revenue',
          l: '收益模块',
          t: 'select',
          parse: 'int',
          opts: [
            [3, '3 详细'],
            [2, '2 标准'],
            [1, '1 简化'],
          ],
        },
        {
          p: 'levels.opex',
          l: '成本模块',
          t: 'select',
          parse: 'int',
          opts: [
            [3, '3 详细'],
            [2, '2 标准'],
            [1, '1 简化'],
          ],
        },
        {
          p: 'levels.finance',
          l: '财务模块',
          t: 'select',
          parse: 'int',
          opts: [
            [3, '3 全口径'],
            [2, '2 含税无杠杆'],
            [1, '1 静态无税'],
          ],
        },
      ],
    },
    {
      id: 'project',
      g: '项目与边界',
      open: true,
      items: [
        { p: 'name', l: '项目名称', t: 'text' },
        { p: 'startYear', l: '投运年', u: '年' },
        { p: 'years', l: '测算期 N', u: '年', min: 5, max: 30 },
        { p: 'lease', l: '租期 L', u: '年' },
        { p: 'wacc', l: '折现率 WACC', u: '%', pct: true, s: 0.5 },
      ],
    },
    {
      id: 'revenue',
      g: '收益与负荷',
      open: true,
      items: [
        { p: 'rev.annualKwh', l: '年售电量（L1）', u: '万kWh', s: 5 },
        { p: 'rev.gSigned', l: '已签约台数（L3）', u: '台' },
        { p: 'rev.gSignedT', l: '已签约车次（L3）', u: '次/台·日', s: 0.1 },
        { p: 'rev.gIntent', l: '意向台数（L3）', u: '台' },
        { p: 'rev.gIntentT', l: '意向车次（L3）', u: '次/台·日', s: 0.1 },
        { p: 'rev.gCold', l: '未接触台数（L3）', u: '台' },
        { p: 'rev.gColdT', l: '未接触车次（L3）', u: '次/台·日', s: 0.1 },
        { p: 'rev.trips', l: '日进站车次', u: '次/日' },
        { p: 'rev.kwhTrip', l: '单次补能', u: 'kWh', s: 5 },
        { p: 'rev.days', l: '年运营天数', u: '天', s: 5 },
        { p: 'rev.season', l: '季节系数（L3）', s: 0.05 },
        { p: 'rev.signed', l: '签约折算（L3）', s: 0.05 },
        { p: 'rev.ramp1', l: '第一年爬坡', u: '%', pct: true, s: 5 },
        { p: 'rev.ramp2', l: '第二年爬坡', u: '%', pct: true, s: 5 },
        { p: 'rev.lossGrid', l: '变压器损耗', u: '%', pct: true, s: 0.5 },
        { p: 'rev.lossRect', l: '整流损耗', u: '%', pct: true, s: 0.5 },
        { p: 'rev.lossDc', l: '直流线路损耗', u: '%', pct: true, s: 0.5 },
        { p: 'rev.peak', l: '峰段电量占比', u: '%', pct: true, s: 1 },
        { p: 'rev.flat', l: '平段电量占比', u: '%', pct: true, s: 1 },
        { p: 'rev.valley', l: '谷段电量占比', u: '%', pct: true, s: 1 },
        { p: 'rev.pPeak', l: '峰段购电价', u: '元/kWh', s: 0.01 },
        { p: 'rev.pFlat', l: '平段购电价', u: '元/kWh', s: 0.01 },
        { p: 'rev.pValley', l: '谷段购电价', u: '元/kWh', s: 0.01 },
        { p: 'rev.pGrowth', l: '购电价年涨幅', u: '%', pct: true, s: 0.5 },
        { p: 'rev.fee', l: '服务费', u: '元/kWh', s: 0.01 },
        { p: 'rev.feeG', l: '服务费年增幅', u: '%', pct: true, s: 0.5 },
        { p: 'rev.feeLock', l: '服务费锁价年数', u: '年' },
        { p: 'rev.concurrent', l: '高峰同时充电系数', u: '%', pct: true, s: 5 },
      ],
    },
    {
      id: 'basic',
      g: '基本电费',
      open: true,
      items: [
        {
          p: 'cap.mode',
          l: '征收模式',
          t: 'select',
          parse: 'string',
          opts: [
            ['none', '免收'],
            ['from_year', '指定年起征'],
            ['full', '全额征收'],
          ],
        },
        { p: 'cap.start', l: '计划起征年', u: '年' },
        { p: 'cap.rate', l: '容量/需量费率', u: '元/kVA·月', s: 1 },
        { p: 'cap.billable', l: '计费容量/需量', u: 'kVA / kW', s: 50 },
        { p: 'cap.exempt', l: '减免比例', u: '%', pct: true, s: 5 },
        { p: 'cap.growth', l: '年递增', u: '%', pct: true, s: 5 },
      ],
    },
    {
      id: 'capex',
      g: '投资概览',
      open: true,
      items: [
        { p: 'capex.capacityKw', l: '装机容量', u: 'kW', s: 10 },
        { p: 'capex.unitCapex', l: '单位投资（L1）', u: '元/kW', s: 10 },
        { p: 'capex.host', l: '主机/整流柜（L2）', u: '万元', s: 1 },
        { p: 'capex.terminal', l: '终端/枪（L2）', u: '万元', s: 0.5 },
        { p: 'capex.grid', l: '配电与增容（L2）', u: '万元', s: 1 },
        { p: 'capex.civil', l: '土建工程（L2）', u: '万元', s: 1 },
        { p: 'capex.aux', l: '消防监控配套', u: '万元', s: 0.5 },
        { p: 'capex.design', l: '设计与报装（L2）', u: '万元', s: 0.5 },
        { p: 'capex.storage', l: '储能（可选）', u: '万元', s: 1 },
        { p: 'capex.contingency', l: '不可预见费', u: '%', pct: true, s: 0.5 },
        { p: 'capex.months', l: '建设期', u: '月', s: 0.5 },
        {
          p: 'capex.replaceOn',
          l: '设备重置',
          t: 'select',
          parse: 'int',
          opts: [
            [1, '开启'],
            [0, '关闭'],
          ],
        },
      ],
    },
    {
      id: 'equipment',
      g: '设备与配电明细（L3）',
      open: false,
      items: [
        { p: 'capex.hostQty', l: '主机台数', u: '台' },
        { p: 'capex.hostPrice', l: '主机单价', u: '万元/台', s: 1 },
        { p: 'capex.termQty', l: '终端枪数', u: '枪' },
        { p: 'capex.termPrice', l: '终端单价', u: '万元/枪', s: 0.1 },
        { p: 'capex.transKva', l: '变压器容量', u: 'kVA', s: 50 },
        { p: 'capex.transPrice', l: '变压器单价', u: '元/kVA', s: 5 },
        { p: 'capex.switchgear', l: '开关柜', u: '万元', s: 1 },
        { p: 'capex.lvCable', l: '低压电缆', u: '万元', s: 0.5 },
        { p: 'capex.gridApply', l: '电力报装费', u: '万元', s: 0.5 },
        { p: 'capex.hardenArea', l: '硬化面积', u: '㎡', s: 50 },
        { p: 'capex.hardenPrice', l: '硬化单价', u: '元/㎡', s: 10 },
        { p: 'capex.canopyArea', l: '雨棚面积', u: '㎡', s: 20 },
        { p: 'capex.canopyPrice', l: '雨棚单价', u: '元/㎡', s: 20 },
        { p: 'capex.drain', l: '排水照明', u: '万元', s: 0.5 },
        { p: 'capex.designFee', l: '设计费', u: '万元', s: 0.5 },
        { p: 'capex.supervision', l: '监理费', u: '万元', s: 0.5 },
        { p: 'capex.constInsurance', l: '建设期保险', u: '万元', s: 0.5 },
      ],
    },
    {
      id: 'layout',
      g: '总平布局与线缆',
      open: false,
      items: [
        { p: 'layout.spaces', l: '车位数', u: '个' },
        { p: 'layout.loops', l: '回路数/枪数', u: '回' },
        { p: 'layout.termDist', l: '终端到主机距离', u: 'm', s: 1 },
        { p: 'layout.reserve', l: '敷设余量', u: '%', pct: true, s: 1 },
        { p: 'layout.cablePrice', l: '电缆单价', u: '元/m', s: 5 },
        { p: 'layout.trenchRatio', l: '沟长/电缆长', u: '%', pct: true, s: 5 },
        { p: 'layout.trenchPrice', l: '电缆沟单价', u: '元/m', s: 10 },
      ],
    },
    {
      id: 'depreciation',
      g: '折旧与重置',
      open: false,
      items: [
        { p: 'capex.lifeHost', l: '主机折旧年限', u: '年' },
        { p: 'capex.lifeTerm', l: '终端折旧年限', u: '年' },
        { p: 'capex.lifeCable', l: '电缆折旧年限', u: '年' },
        { p: 'capex.lifeGrid', l: '配电折旧年限', u: '年' },
        { p: 'capex.lifeCivil', l: '土建折旧年限', u: '年' },
        { p: 'capex.lifeAux', l: '配套折旧年限', u: '年' },
        { p: 'capex.salvage', l: '残值率', u: '%', pct: true, s: 0.5 },
        { p: 'capex.repTerm', l: '终端重置比例', u: '%', pct: true, s: 5 },
        { p: 'capex.repHost', l: '主机重置比例', u: '%', pct: true, s: 5 },
      ],
    },
    {
      id: 'opex',
      g: '运营成本',
      open: false,
      items: [
        { p: 'opex.ratio', l: '成本占收入比（L1）', u: '%', pct: true, s: 1 },
        { p: 'opex.rent', l: '租金单价', u: '元/㎡·月', s: 1 },
        { p: 'opex.area', l: '计租面积', u: '㎡', s: 50 },
        { p: 'opex.head', l: '人工人数', u: '人' },
        { p: 'opex.salary', l: '人均年薪', u: '万元', s: 0.5 },
        { p: 'opex.om', l: '运维费率', u: '%', pct: true, s: 0.1 },
        { p: 'opex.ins', l: '保险费率', u: '%', pct: true, s: 0.1 },
        { p: 'opex.plat', l: '平台费率', u: '%', pct: true, s: 0.1 },
        { p: 'opex.mgmt', l: '管理费率', u: '%', pct: true, s: 0.5 },
        { p: 'opex.other', l: '其他固定成本', u: '万元/年', s: 0.5 },
        { p: 'opex.gRent', l: '租金年涨幅', u: '%', pct: true, s: 0.5 },
        { p: 'opex.gLabor', l: '人工年涨幅', u: '%', pct: true, s: 0.5 },
        { p: 'opex.gOm', l: '运维年涨幅', u: '%', pct: true, s: 0.5 },
        { p: 'opex.gOther', l: '其他年涨幅', u: '%', pct: true, s: 0.5 },
      ],
    },
    {
      id: 'finance',
      g: '融资与税务',
      open: false,
      items: [
        { p: 'fin.debt', l: '贷款比例', u: '%', pct: true, s: 5 },
        { p: 'fin.rate', l: '贷款利率', u: '%', pct: true, s: 0.1 },
        { p: 'fin.term', l: '贷款期限', u: '年' },
        { p: 'fin.grace', l: '宽限期', u: '年' },
        { p: 'fin.tax', l: '所得税率', u: '%', pct: true, s: 1 },
        { p: 'fin.sur', l: '增值税附加率', u: '%', pct: true, s: 0.5 },
        { p: 'rev.vatE', l: '电费增值税率', u: '%', pct: true, s: 0.5 },
        { p: 'rev.vatS', l: '服务费增值税率', u: '%', pct: true, s: 0.5 },
      ],
    },
  ]

  const META = {
    'capex.unitCapex': { mod: 'capex', exact: [1] },
    'capex.host': { mod: 'capex', exact: [2] },
    'capex.terminal': { mod: 'capex', exact: [2] },
    'capex.grid': { mod: 'capex', exact: [2] },
    'capex.civil': { mod: 'capex', exact: [2] },
    'capex.aux': { mod: 'capex', minlv: 2 },
    'capex.design': { mod: 'capex', exact: [2] },
    'capex.storage': { mod: 'capex', minlv: 2 },
    'capex.contingency': { mod: 'capex', minlv: 2 },
    'capex.months': { mod: 'finance', exact: [3] },
    'capex.replaceOn': { mod: 'capex', minlv: 2 },
    'capex.hostQty': { mod: 'capex', exact: [3] },
    'capex.hostPrice': { mod: 'capex', exact: [3] },
    'capex.termQty': { mod: 'capex', exact: [3] },
    'capex.termPrice': { mod: 'capex', exact: [3] },
    'capex.transKva': { mod: 'capex', exact: [3] },
    'capex.transPrice': { mod: 'capex', exact: [3] },
    'capex.switchgear': { mod: 'capex', exact: [3] },
    'capex.lvCable': { mod: 'capex', exact: [3] },
    'capex.gridApply': { mod: 'capex', exact: [3] },
    'capex.hardenArea': { mod: 'capex', exact: [3] },
    'capex.hardenPrice': { mod: 'capex', exact: [3] },
    'capex.canopyArea': { mod: 'capex', exact: [3] },
    'capex.canopyPrice': { mod: 'capex', exact: [3] },
    'capex.drain': { mod: 'capex', exact: [3] },
    'capex.designFee': { mod: 'capex', exact: [3] },
    'capex.supervision': { mod: 'capex', exact: [3] },
    'capex.constInsurance': { mod: 'capex', exact: [3] },
    'layout.termDist': { mod: 'capex', minlv: 2 },
    'layout.reserve': { mod: 'capex', minlv: 2 },
    'layout.cablePrice': { mod: 'capex', minlv: 2 },
    'layout.trenchRatio': { mod: 'capex', minlv: 2 },
    'layout.trenchPrice': { mod: 'capex', minlv: 2 },
    'rev.annualKwh': { mod: 'revenue', exact: [1] },
    'rev.gSigned': { mod: 'revenue', exact: [3] },
    'rev.gSignedT': { mod: 'revenue', exact: [3] },
    'rev.gIntent': { mod: 'revenue', exact: [3] },
    'rev.gIntentT': { mod: 'revenue', exact: [3] },
    'rev.gCold': { mod: 'revenue', exact: [3] },
    'rev.gColdT': { mod: 'revenue', exact: [3] },
    'rev.trips': { mod: 'revenue', exact: [2] },
    'rev.season': { mod: 'revenue', exact: [3] },
    'rev.signed': { mod: 'revenue', exact: [3] },
    'opex.ratio': { mod: 'opex', exact: [1] },
    'opex.rent': { mod: 'opex', minlv: 2 },
    'opex.area': { mod: 'opex', minlv: 2 },
    'opex.head': { mod: 'opex', minlv: 2 },
    'opex.salary': { mod: 'opex', minlv: 2 },
    'opex.om': { mod: 'opex', minlv: 2 },
    'opex.ins': { mod: 'opex', minlv: 2 },
    'opex.plat': { mod: 'opex', exact: [3] },
    'opex.mgmt': { mod: 'opex', exact: [3] },
    'opex.other': { mod: 'opex', minlv: 2 },
    'opex.gRent': { mod: 'opex', minlv: 2 },
    'opex.gLabor': { mod: 'opex', minlv: 2 },
    'opex.gOm': { mod: 'opex', minlv: 2 },
    'opex.gOther': { mod: 'opex', minlv: 2 },
    'fin.debt': { mod: 'finance', exact: [3] },
    'fin.rate': { mod: 'finance', exact: [3] },
    'fin.term': { mod: 'finance', exact: [3] },
    'fin.grace': { mod: 'finance', exact: [3] },
    'fin.tax': { mod: 'finance', minlv: 2 },
    'fin.sur': { mod: 'finance', minlv: 2 },
    'capex.lifeHost': { mod: 'capex', minlv: 2 },
    'capex.lifeTerm': { mod: 'capex', minlv: 2 },
    'capex.lifeCable': { mod: 'capex', minlv: 2 },
    'capex.lifeGrid': { mod: 'capex', minlv: 2 },
    'capex.lifeCivil': { mod: 'capex', minlv: 2 },
    'capex.lifeAux': { mod: 'capex', minlv: 2 },
    'capex.salvage': { mod: 'capex', minlv: 2 },
    'capex.repTerm': { mod: 'capex', minlv: 2 },
    'capex.repHost': { mod: 'capex', minlv: 2 },
    'cap.start': { when: (p) => p.cap.mode === 'from_year' },
    'cap.rate': { when: (p) => p.cap.mode !== 'none' },
    'cap.billable': { when: (p) => p.cap.mode !== 'none' },
    'cap.exempt': { when: (p) => p.cap.mode !== 'none' },
    'cap.growth': { when: (p) => p.cap.mode !== 'none' },
  }

  const ITEMS = SCHEMA.flatMap((section) => section.items)
  const clone = (value) => structuredClone(value)
  const get = (object, path) =>
    path.split('.').reduce((value, key) => value?.[key], object)
  const set = (object, path, value) => {
    const keys = path.split('.'),
      last = keys.pop()
    keys.reduce((branch, key) => branch[key], object)[last] = value
  }
  const esc = (value) =>
    String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
  const number = (value, digits = 2, missing = '—') =>
    Number.isFinite(value)
      ? value.toLocaleString('zh-CN', {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        })
      : missing
  const pct = (value, digits = 1) =>
    Number.isFinite(value) ? (value * 100).toFixed(digits) + '%' : '不成立'

  function mergeDefaults(base, saved) {
    const result = clone(base)
    if (!saved || typeof saved !== 'object' || Array.isArray(saved))
      return result
    for (const key of Object.keys(base)) {
      if (!Object.hasOwn(saved, key)) continue
      const a = base[key],
        b = saved[key]
      if (a && typeof a === 'object' && !Array.isArray(a))
        result[key] = mergeDefaults(a, b)
      else if (typeof a === typeof b) result[key] = b
    }
    return result
  }

  function matchPreset(levels) {
    return (
      Object.keys(PRESETS).find(
        (id) =>
          PRESETS[id].levels &&
          ['capex', 'revenue', 'opex', 'finance'].every(
            (key) => PRESETS[id].levels[key] === levels[key],
          ),
      ) || 'custom'
    )
  }

  function effectiveTrips(p) {
    return p.levels.revenue === 3
      ? p.rev.gSigned * p.rev.gSignedT +
          p.rev.gIntent * p.rev.gIntentT +
          p.rev.gCold * p.rev.gColdT
      : p.rev.trips
  }

  function validate(p) {
    if (!p || typeof p !== 'object') return '测算参数格式无效'
    for (const item of ITEMS) {
      const value = get(p, item.p)
      if (item.t === 'text') {
        if (typeof value !== 'string' || !value.trim())
          return '请填写' + item.l
        if (item.p === 'name' && value.length > 40)
          return '项目名称请控制在 40 字以内'
        continue
      }
      if (item.t === 'select') {
        if (item.p.startsWith('levels.')) {
          if (![1, 2, 3].includes(value))
            return item.l + '应为 1、2 或 3'
        } else if (item.p === 'cap.mode') {
          if (!['none', 'from_year', 'full'].includes(value))
            return '无法识别基本电费征收模式'
        } else if (item.p === 'capex.replaceOn') {
          if (![0, 1].includes(value)) return '设备重置选项无效'
        }
        continue
      }
      if (!Number.isFinite(value) || Math.abs(value) > 1e10)
        return '请核对' + item.l
      if (value < 0) {
        if (!GROWTH.has(item.p)) return item.l + '不能为负数'
        if (value <= -1) return item.l + '必须大于 -100%'
      }
      if (item.pct && value > 1) return item.l + '不能超过 100%'
      if (INTEGERS.has(item.p) && !Number.isInteger(value))
        return item.l + ' 应为整数'
    }
    const c = p.capex,
      r = p.rev,
      l = p.layout,
      f = p.fin,
      v = p.levels
    if (!Number.isInteger(p.startYear) || p.startYear < 1900 || p.startYear > 9999)
      return '请核对投运年'
    if (p.years < 5 || p.years > 30 || !Number.isInteger(p.years))
      return '测算期 N 应为 5 至 30 年的整数'
    if (p.lease <= 0) return '租期 L 应大于 0'
    if (!Number.isInteger(p.cap.start) || p.cap.start < 1900 || p.cap.start > 9999)
      return '请核对基本电费计划起征年'
    if (!Number.isFinite(p.wacc) || p.wacc < 0 || p.wacc > 1)
      return '折现率 WACC 应在 0% 至 100% 之间'
    if (!(c.capacityKw > 0) || !(l.loops > 0)) return '装机容量和回路数应大于 0'
    if (r.days < 1 || r.days > 366) return '年运营天数应在 1 至 366 天之间'
    if (!(r.kwhTrip > 0)) return '单次补能应大于 0'
    if (v.revenue === 1 && !(r.annualKwh > 0))
      return 'L1 年售电量应大于 0'
    if (v.revenue === 2 && !(r.trips > 0)) return 'L2 日进站车次应大于 0'
    if (v.revenue === 3 && !(effectiveTrips(p) > 0))
      return 'L3 有效日车次应大于 0，请检查台数与日均车次'
    if (Math.abs(r.peak + r.flat + r.valley - 1) > 1e-6)
      return '峰、平、谷用电占比之和应为 100%'
    if (Math.max(r.lossGrid, r.lossRect, r.lossDc) >= 1)
      return '各环节损耗必须小于 100%'
    if (
      ['lifeHost', 'lifeTerm', 'lifeCable', 'lifeGrid', 'lifeCivil', 'lifeAux'].some(
        (key) => !(c[key] > 0),
      )
    )
      return '折旧年限必须大于 0'
    if (v.finance === 3 && f.debt > 0) {
      if (!(f.term > 0) || !Number.isInteger(f.term))
        return '贷款期限应为正整数'
      if (f.grace + f.term > p.years)
        return '测算期需覆盖宽限期与全部还款年份'
    }
    if (r.concurrent > 1) return '高峰同时充电系数不能超过 100%'
    return ''
  }

  function calculate(p) {
    const error = validate(p)
    if (error) return { error }
    const result = compute(p)
    const m = result.m
    if (
      !(m.capex > 0) ||
      !result.cf.every(Number.isFinite) ||
      !result.cfe.every(Number.isFinite) ||
      ![m.npv, m.revSteady, m.ebitdaSteady, m.occupy, m.unitCapex].every(
        Number.isFinite,
      )
    )
      return { error: '测算结果异常，请核对投资和经营参数' }
    return { result }
  }

  function scaleCapex(q, k) {
    const c = q.capex,
      l = q.layout
    if (q.levels.capex === 1) {
      c.unitCapex *= k
      return
    }
    if (q.levels.capex === 2) {
      ;['host', 'terminal', 'grid', 'civil', 'aux', 'design', 'storage'].forEach(
        (key) => (c[key] *= k),
      )
    } else {
      ;[
        'hostPrice',
        'termPrice',
        'transPrice',
        'switchgear',
        'lvCable',
        'gridApply',
        'hardenPrice',
        'canopyPrice',
        'drain',
        'designFee',
        'supervision',
        'constInsurance',
        'aux',
        'storage',
      ].forEach((key) => (c[key] *= k))
    }
    if (c.dcCable != null) c.dcCable *= k
    else l.cablePrice *= k
    if (c.trench != null) c.trench *= k
    else l.trenchPrice *= k
  }

  function scaleVolume(q, k) {
    if (q.levels.revenue === 1) q.rev.annualKwh *= k
    else if (q.levels.revenue === 3) {
      q.rev.gSignedT *= k
      q.rev.gIntentT *= k
      q.rev.gColdT *= k
    } else q.rev.trips *= k
  }

  function sensitivityRows(p, result) {
    const vars = [
      ['车流量', (q) => scaleVolume(q, 1.2), (q) => scaleVolume(q, 0.8)],
      ['服务费', (q) => (q.rev.fee *= 1.2), (q) => (q.rev.fee *= 0.8)],
      ['CAPEX', (q) => scaleCapex(q, 1.2), (q) => scaleCapex(q, 0.8)],
      ['购电价', (q) => (q.rev.pPeak *= 1.2), (q) => (q.rev.pPeak *= 0.8)],
      ['租金', (q) => (q.opex.rent *= 1.2), (q) => (q.opex.rent *= 0.8)],
      ['运维费率', (q) => (q.opex.om *= 1.2), (q) => (q.opex.om *= 0.8)],
    ]
    const base = result.m.irr ?? -0.2
    return vars.map(([name, up, down]) => {
      const high = clone(p),
        low = clone(p)
      up(high)
      down(low)
      const highIrr = compute(high).m.irr,
        lowIrr = compute(low).m.irr
      return {
        name,
        base,
        highIrr,
        lowIrr,
        downDelta: (lowIrr ?? -0.2) - base,
        upDelta: (highIrr ?? -0.2) - base,
      }
    })
  }

  function tariffScenarios(p) {
    const modes = [
      ['免收', { mode: 'none' }],
      [p.startYear + 3 + '起征', { mode: 'from_year', start: p.startYear + 3 }],
      ['立即全额', { mode: 'full' }],
      ['减免 50%', { mode: 'full', exempt: 0.5 }],
    ]
    return modes.map(([name, change]) => {
      const q = clone(p)
      Object.assign(q.cap, change)
      return { name, irr: compute(q).m.irr }
    })
  }

  function scenarioRows(p) {
    return [
      ['悲观', 0.7, 0.85],
      ['中性', 1, 1],
      ['乐观', 1.2, 1.1],
    ].map(([name, volume, fee]) => {
      const q = clone(p)
      if (q.levels.revenue === 3) {
        if (name === '悲观') {
          q.rev.gIntent = 0
          q.rev.gCold = 0
        } else {
          q.rev.gSignedT *= volume
          q.rev.gIntentT *= volume
          q.rev.gColdT *= volume
        }
      } else scaleVolume(q, volume)
      q.rev.fee *= fee
      const m = compute(q).m
      return {
        name,
        volume:
          q.levels.revenue === 1 ? q.rev.annualKwh : effectiveTrips(q),
        fee: q.rev.fee,
        ebitda: m.ebitdaSteady,
        irr: m.irr,
        eqIrr: m.eqIrr,
      }
    })
  }

  function summaryFor(p, result) {
    const m = result.m,
      failed = m.checks.filter((check) => !check.ok),
      tone = failed.length === 0 ? 'good' : failed.length <= 2 ? 'warn' : 'bad'
    let title
    if (failed.length === 0) title = '模型初筛：全部红线通过'
    else if (failed.length <= 2) title = `模型初筛：${failed.length} 项需要重点核查`
    else title = `模型初筛：${failed.length} 项红线未通过`
    const parts = []
    if (Number.isFinite(m.irr)) {
      const spread = (m.irr - p.wacc) * 100
      parts.push(
        `项目 IRR ${pct(m.irr)}，${
          spread >= 0 ? '高于' : '低于'
        } ${pct(p.wacc)} 的 WACC ${number(Math.abs(spread), 1)} 个百分点`,
      )
    } else parts.push('项目 IRR 无有效解')
    parts.push(
      Number.isFinite(m.payback)
        ? `静态回收期 ${number(m.payback)} 年`
        : '测算期内未收回投资',
    )
    parts.push(
      Number.isFinite(m.dscrMin)
        ? `最低 DSCR ${number(m.dscrMin)} 倍`
        : '当前无有息负债偿付压力',
    )
    return {
      tone,
      title,
      text: parts.join('，') + '。',
      failed: failed.map((check) => check.k),
    }
  }

  function summaryText(p, result) {
    const m = result.m,
      failed = m.checks.filter((check) => !check.ok)
    return [
      `【${p.name} · 投资测算】`,
      `项目总投资：${number(m.capex)} 万元`,
      `项目 IRR：${pct(m.irr)}　权益 IRR：${pct(m.eqIrr)}　NPV @WACC：${number(m.npv, 1)} 万元`,
      `静态回收期：${Number.isFinite(m.payback) ? number(m.payback) + ' 年' : '期内未回收'}`,
      `稳态 EBITDA：${number(m.ebitdaSteady, 1)} 万元/年　最低 DSCR：${number(m.dscrMin)} 倍`,
      `保本服务费：${number(m.beFee, 3)} 元/kWh`,
      `结论：${failed.length ? failed.map((check) => check.k).join('、') + ' 未通过' : '全部红线通过'}`,
      `口径：${p.years} 年测算，服务费 ${p.rev.fee.toFixed(2)} 元/kWh，单次补能 ${p.rev.kwhTrip} kWh，年运营 ${p.rev.days} 天。结果仅作内部初筛。`,
    ].join('\n')
  }

  function showMessage(text, tone = 'info') {
    if (typeof notify === 'function') return notify(text)
    if (tone === 'error') console.error(text)
    else console.info(text)
  }

  function fallbackCopy(text) {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    if (!ok) throw Error('复制失败')
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
      else fallbackCopy(text)
    } catch {
      fallbackCopy(text)
    }
  }

  let viewportBound = false,
    resizeTimer

  function mount(container) {
    const storage =
      typeof solarStore !== 'undefined' && solarStore ? solarStore : null
    let P = clone(DEFAULT)
    let RESULT
    let preset = matchPreset(P.levels)
    let timer
    timer = null

    container.innerHTML = `<section class="calcShell">
  <header class="calcHero">
    <div>
      <small class="calcEyebrow">常用工具　/　单站投资决策</small>
      <h1>重卡超充单站 · 投资测算</h1>
      <p id="calcSubtitle"></p>
    </div>
    <div class="calcHeroStatus">
      <span id="calcLevelBadge" class="calcBadge levels"></span>
      <span id="calcVerdict" class="calcBadge verdict">—</span>
    </div>
  </header>
  <div class="calcActions">
    <label class="calcPreset">测算精度
      <select id="calcPreset" aria-label="测算精度预设">${Object.entries(PRESETS)
        .map(
          ([id, item]) =>
            `<option value="${id}">${esc(item.label)}</option>`,
        )
        .join('')}</select>
    </label>
    <span class="calcActionGap"></span>
    <button class="calcButton primary" id="calcCopy" type="button">复制结论</button>
    <button class="calcButton" id="calcExport" type="button">导出参数</button>
    <button class="calcButton" id="calcImport" type="button">导入参数</button>
    <input id="calcImportFile" type="file" accept=".json,application/json" hidden />
    <button class="calcButton" id="calcPrint" type="button">打印 / PDF</button>
    <button class="calcButton" id="calcReset" type="button">恢复默认</button>
    <span id="calcSaved" class="calcSaved">已自动保存到本机</span>
  </div>
  <div id="calcError" class="calcError" role="alert" hidden></div>
  <div class="calcLayout">
    <aside class="calcPanel" id="calcPanel">
      <div class="calcPanelHead"><div><b>测算参数</b><small>修改后右侧自动重算</small></div></div>
      <div id="calcSections"></div>
      <p class="calcPanelNote">带“L1 / L2 / L3”的项目会随精度档位显示。所有单价按含税输入，模型内部自动拆分不含税口径。</p>
    </aside>
    <section class="calcResults">
      <article id="calcInsight" class="calcInsight"></article>
      <div id="calcKpis" class="calcKpis"></div>
      <div class="calcCharts">
        <article class="calcCard">
          <div class="calcCardHead"><h3>现金流与累计回收</h3><span>万元</span></div>
          <div id="calcChartCf" class="calcChart"></div>
          <div class="calcLegend"><span><i style="background:#2365b4"></i>项目净现金流</span><span><i style="background:#0d9c9c"></i>累计现金流</span><span><i style="background:#ba8b19"></i>静态回收点</span></div>
        </article>
        <article class="calcCard">
          <div class="calcCardHead"><h3>投资构成</h3><span>万元</span></div>
          <div id="calcChartCapex" class="calcChart"></div>
          <p id="calcCapexNote" class="calcNote"></p>
        </article>
        <article class="calcCard">
          <div class="calcCardHead"><h3>敏感性：±20% 对项目 IRR 的影响</h3><span>低 / 高情景</span></div>
          <div id="calcChartTornado" class="calcChart"></div>
        </article>
        <article class="calcCard">
          <div class="calcCardHead"><h3>基本电费政策情景</h3><span>项目 IRR</span></div>
          <div id="calcChartTariff" class="calcChart"></div>
          <p class="calcNote">按当前计费容量和费率，对比免收、投运第三年起征、立即全额与减免一半。</p>
        </article>
      </div>
      <div class="calcCharts">
        <article class="calcCard">
          <div class="calcCardHead"><h3>三情景</h3><span>仅调整车次与服务费</span></div>
          <div id="calcScenario" class="calcTableWrap"></div>
        </article>
        <article class="calcCard">
          <div class="calcCardHead"><h3>红线判定</h3><span>自动</span></div>
          <div id="calcChecks" class="calcChecks"></div>
        </article>
      </div>
      <details class="calcDetails" id="calcAnnual">
        <summary>逐年现金流明细</summary>
        <div id="calcAnnualTable" class="calcTableWrap"></div>
      </details>
      <div id="calcMethod" class="calcMethod"></div>
    </section>
  </div>
</section>`

    const section = container.querySelector('.calcShell')
    const panel = section.querySelector('#calcPanel')
    const errorBox = section.querySelector('#calcError')
    const savedText = section.querySelector('#calcSaved')

    function valueForInput(item) {
      const value = get(P, item.p)
      if (item.t === 'text' || item.t === 'select') return String(value)
      return String(item.pct ? Number((value * 100).toFixed(8)) : value)
    }

    function rowHtml(item) {
      const value = get(P, item.p)
      if (item.t === 'select') {
        return `<div class="calcRow" data-row="${item.p}">
  <label for="calc-${item.p}">${esc(item.l)}</label>
  <select id="calc-${item.p}" data-path="${item.p}" data-parse="${item.parse || 'string'}">
    ${item.opts
      .map(
        ([option, label]) =>
          `<option value="${esc(option)}" ${
            String(option) === String(value) ? 'selected' : ''
          }>${esc(label)}</option>`,
      )
      .join('')}
  </select>
</div>`
      }
      if (item.t === 'text') {
        return `<div class="calcRow" data-row="${item.p}">
  <label for="calc-${item.p}">${esc(item.l)}</label>
  <input id="calc-${item.p}" type="text" data-path="${item.p}" data-parse="string" maxlength="40" value="${esc(value)}" />
</div>`
      }
      return `<div class="calcRow" data-row="${item.p}">
  <label for="calc-${item.p}">${esc(item.l)}</label>
  <input id="calc-${item.p}" type="number" inputmode="decimal" data-path="${item.p}" data-parse="${
        item.pct ? 'pct' : 'number'
      }" value="${esc(valueForInput(item))}" step="${item.s || 1}" ${
        item.min != null ? `min="${item.min}"` : ''
      } ${item.max != null ? `max="${item.max}"` : ''} />
  <span class="calcUnit">${esc(item.u || '')}</span>
</div>`
    }

    function applyVisibility() {
      section.querySelectorAll('[data-row]').forEach((row) => {
        const meta = META[row.dataset.row]
        if (!meta) return
        let visible = true
        if (meta.when) visible = !!meta.when(P)
        else {
          const level = P.levels[meta.mod]
          if (meta.exact) visible = meta.exact.includes(level)
          else {
            if (meta.minlv && level < meta.minlv) visible = false
            if (meta.maxlv && level > meta.maxlv) visible = false
          }
        }
        row.hidden = !visible
      })
    }

    function buildPanel() {
      section.querySelector('#calcSections').innerHTML = SCHEMA.map(
        (group) => `<details class="calcPanelSection" ${group.open ? 'open' : ''}>
  <summary>${esc(group.g)}</summary>
  <div class="calcPanelRows">${group.items.map(rowHtml).join('')}</div>
</details>`,
      ).join('')
      applyVisibility()
    }

    function syncControls() {
      section.querySelectorAll('[data-path]').forEach((input) => {
        if (input.type === 'file') return
        const item = ITEMS.find((entry) => entry.p === input.dataset.path)
        if (item) input.value = valueForInput(item)
        input.removeAttribute('aria-invalid')
      })
      section.querySelector('#calcPreset').value = preset
    }

    function syncPreset() {
      preset = matchPreset(P.levels)
      section.querySelector('#calcPreset').value = preset
    }

    function showError(message, pending = true) {
      errorBox.hidden = !message
      errorBox.textContent = message || ''
      if (message) {
        savedText.textContent = pending
          ? '参数待修正'
          : '操作未生效 · 当前参数仍有效'
        savedText.style.color = '#a14a3f'
      } else {
        savedText.textContent = '已自动保存到本机'
        savedText.style.color = ''
      }
    }

    function persist() {
      try {
        storage?.setItem(
          STORAGE_KEY,
          JSON.stringify({ version: STORAGE_VERSION, params: P }),
        )
      } catch {
        savedText.textContent = '本次修改未能持久保存'
      }
    }

    function initialiseSaved() {
      try {
        const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null')
        if (saved?.version !== STORAGE_VERSION || !saved.params) return
        const candidate = mergeDefaults(DEFAULT, saved.params)
        if (!calculate(candidate).error) P = candidate
      } catch {
        /* A corrupt browser draft falls back to the published defaults. */
      }
    }

    function schedule() {
      clearTimeout(timer)
      timer = setTimeout(recompute, 110)
    }

    function recompute() {
      const outcome = calculate(P)
      const invalid = !!outcome.error
      section.classList.toggle('hasError', invalid)
      for (const id of ['#calcCopy', '#calcExport', '#calcPrint'])
        section.querySelector(id).disabled = invalid
      if (invalid) {
        showError(outcome.error)
        return
      }
      RESULT = outcome.result
      showError('')
      persist()
      renderAll()
    }

    function renderAll() {
      const p = P,
        result = RESULT,
        m = result.m
      const failed = m.checks.filter((check) => !check.ok)
      section.querySelector('#calcSubtitle').textContent =
        `${number(p.capex.capacityKw, 0)} kW 装机 · ` +
        `${p.levels.capex === 3 ? p.capex.hostQty + ' 台主机 / ' + p.capex.termQty + ' 枪' : p.layout.loops + ' 回路'} · ` +
        `${p.years} 年测算 · 修改参数即时重算`
      section.querySelector('#calcLevelBadge').textContent =
        `${PRESETS[preset].short}`
      const verdict = section.querySelector('#calcVerdict')
      verdict.textContent = failed.length
        ? `${failed.length} 项红线未通过`
        : '全部红线通过'
      verdict.className =
        'calcBadge verdict ' + (failed.length ? (failed.length > 2 ? 'bad' : 'warn') : '')

      renderInsight()
      renderKpis()
      renderCashflow()
      renderCapex()
      renderTornado()
      renderTariff()
      renderScenarios()
      renderChecks()
      renderAnnual()
      section.querySelector('#calcMethod').innerHTML =
        `口径：金额万元、电量万 kWh；单价与收费按含税输入，损益与现金流不含税；增值税留抵不退税；亏损向后结转 5 年；折旧采用直线法。` +
        `测算期覆盖时，终端第 9 年按 ${pct(p.capex.repTerm, 0)} 重置、主机第 13 年按 ${pct(p.capex.repHost, 0)} 重置（可在投资概览关闭）。` +
        `<br />本工具用于单站初筛与方案沟通，不替代正式尽调、供应商报价、融资审批或税务意见。`
    }

    function renderInsight() {
      const summary = summaryFor(P, RESULT),
        box = section.querySelector('#calcInsight')
      box.className = 'calcInsight ' + summary.tone
      box.innerHTML = `<small>决策速读 · 模型自动生成</small><h2>${esc(summary.title)}</h2><p>${esc(summary.text)}</p>` +
        (summary.failed.length
          ? `<div class="calcFailed">${summary.failed.map((name) => `<span>${esc(name)}</span>`).join('')}</div>`
          : '')
    }

    function renderKpis() {
      const m = RESULT.m
      const kpis = [
        {
          k: '项目总投资',
          v: number(m.capex),
          u: '万元',
        },
        {
          k: '项目 IRR',
          v: pct(m.irr),
          u: '',
          neg: !Number.isFinite(m.irr) || m.irr < P.wacc,
        },
        {
          k: '静态回收期',
          v: Number.isFinite(m.payback) ? number(m.payback) : '未回收',
          u: Number.isFinite(m.payback) ? '年' : '',
          neg: !Number.isFinite(m.payback) || m.payback > 7,
        },
        {
          k: '稳态 EBITDA',
          v: number(m.ebitdaSteady, 1),
          u: '万元/年',
          neg: m.ebitdaSteady < 0,
        },
        {
          k: 'NPV @ WACC',
          v: number(m.npv, 1),
          u: '万元',
          neg: m.npv < 0,
          hi: true,
        },
        {
          k: '保本服务费',
          v: number(m.beFee, 3),
          u: '元/kWh',
        },
      ]
      section.querySelector('#calcKpis').innerHTML = kpis
        .map(
          (item) => `<article class="calcKpi ${item.neg ? 'neg' : ''} ${
            item.hi ? 'hi' : ''
          }"><div class="calcKpiLabel">${item.k}</div><div class="calcKpiValue">${item.v}<small>${
            item.u || ''
          }</small></div></article>`,
        )
        .join('')
    }

    function renderCashflow() {
      const { cf, cum, N, m } = RESULT
      const W = Math.max(
          300,
          Math.round(section.querySelector('#calcChartCf').clientWidth - 26),
        ),
        H = 244,
        pad = { l: 46, r: 16, t: 18, b: 24 }
      const iw = W - pad.l - pad.r,
        ih = H - pad.t - pad.b
      const all = [...cf, ...cum]
      const max = Math.max(...all, 0),
        min = Math.min(...all, 0)
      const y = (value) =>
        pad.t + (ih * (max - value)) / (max - min || 1)
      const x = (index) => pad.l + (iw * (index + 0.5)) / (N + 1)
      const barWidth = (iw / (N + 1)) * 0.62
      const grid = [max, max / 2, 0, min / 2, min]
        .map(
          (value) =>
            `<line x1="${pad.l}" y1="${y(value)}" x2="${W - pad.r}" y2="${y(
              value,
            )}" stroke="#e9eff5"/><text x="${pad.l - 6}" y="${
              y(value) + 3
            }" text-anchor="end" font-size="9" fill="#8c9aaa">${number(
              value,
              0,
            )}</text>`,
        )
        .join('')
      let bars = ''
      for (let t = 0; t <= N; t++) {
        const y0 = y(0),
          y1 = y(cf[t]),
          top = Math.min(y0, y1),
          height = Math.max(Math.abs(y1 - y0), 0.6)
        bars += `<rect x="${x(t) - barWidth / 2}" y="${top}" width="${barWidth}" height="${height}" fill="${
          cf[t] >= 0 ? '#2365b4' : '#b5423d'
        }" opacity="${t === 0 ? 0.95 : 0.82}" rx="1.2"><title>第 ${t} 年净现金流 ${number(
          cf[t],
          1,
        )} 万元</title></rect>`
      }
      const points = cum.map((value, t) => `${x(t)},${y(value)}`).join(' ')
      const dots = cum
        .map(
          (value, t) =>
            `<circle cx="${x(t)}" cy="${y(
              value,
            )}" r="1.8" fill="#0d9c9c"><title>第 ${t} 年累计现金流 ${number(
              value,
              1,
            )} 万元</title></circle>`,
        )
        .join('')
      let marker = ''
      if (m.payback != null) {
        marker = `<line x1="${x(m.payback)}" y1="${pad.t}" x2="${
          x(m.payback)
        }" y2="${pad.t + ih}" stroke="#ba8b19" stroke-dasharray="3 3"/><text x="${
          x(m.payback)
        }" y="${pad.t - 5}" text-anchor="middle" font-size="9.5" fill="#946b0c">${number(
          m.payback,
          1,
        )} 年</text>`
      }
      let labels = ''
      const step = Math.max(1, Math.ceil((N + 1) / 8))
      for (let t = 0; t <= N; t += step)
        labels += `<text x="${x(t)}" y="${
          H - 7
        }" text-anchor="middle" font-size="9" fill="#8c9aaa">${t}</text>`
      if (N % step)
        labels += `<text x="${x(N)}" y="${
          H - 7
        }" text-anchor="middle" font-size="9" fill="#8c9aaa">${N}</text>`
      section.querySelector('#calcChartCf').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="项目净现金流与累计回收">${grid}${bars}<polyline points="${points}" fill="none" stroke="#0d9c9c" stroke-width="1.8"/><line x1="${pad.l}" y1="${y(
        0,
      )}" x2="${W - pad.r}" y2="${y(
        0,
      )}" stroke="#c9d5e1"/>${dots}${marker}${labels}</svg>`
    }

    function renderCapex() {
      const items = Object.entries(RESULT.items)
        .filter(([, value]) => value > 0)
        .sort((a, b) => b[1] - a[1])
      const total = items.reduce((sum, [, value]) => sum + value, 0)
      const W = Math.max(
          300,
          Math.round(section.querySelector('#calcChartCapex').clientWidth - 26),
        ),
        rowHeight = 24,
        H = items.length * rowHeight + 16,
        left = 126,
        right = 68,
        inner = W - left - right
      const colors = [
        '#102b4b',
        '#2365b4',
        '#3b82c4',
        '#0d9c9c',
        '#48b7b3',
        '#ba8b19',
        '#d6ad3e',
        '#8898a8',
      ]
      const rows = items
        .map(([name, value], index) => {
          const width = Math.max((inner * value) / total, 2),
            cy = 8 + index * rowHeight + 10
          return `<text x="${left - 8}" y="${cy}" text-anchor="end" font-size="10.5" fill="#596b7f">${esc(
            name,
          )}</text><rect x="${left}" y="${
            cy - 6
          }" width="${width}" height="13" rx="2.5" fill="${
            colors[index % colors.length]
          }"><title>${esc(name)} ${number(
            value,
            2,
          )} 万元</title></rect><text x="${left + width + 6}" y="${cy}" font-size="10.5" fill="#243a52">${number(
            value,
            1,
          )}</text>`
        })
        .join('')
      section.querySelector('#calcChartCapex').innerHTML =
        `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="投资构成">${rows}</svg>`
      const m = RESULT.m
      section.querySelector('#calcCapexNote').textContent =
        `直接构成 ${number(total)} 万元，加不可预见费 ${number(
          m.contingency,
        )} 万元、建设期利息 ${number(m.idc)} 万元后，项目总投资 ${number(
          m.capex,
        )} 万元；单位投资 ${number(m.unitCapex, 0)} 元/kW。`
    }

    function renderTornado() {
      const rows = sensitivityRows(P, RESULT)
      const span = Math.max(
        ...rows.map((row) =>
          Math.max(Math.abs(row.downDelta), Math.abs(row.upDelta)),
        ),
        0.01,
      )
      const W = Math.max(
          300,
          Math.round(
            section.querySelector('#calcChartTornado').clientWidth - 26,
          ),
        ),
        rowHeight = 31,
        H = rows.length * rowHeight + 32,
        left = 78,
        right = 150,
        top = 17
      const center = left + (W - left - right) / 2
      const half = (W - left - right) / 2 - 6
      const body = rows
        .map((row, index) => {
          const y = top + index * rowHeight + 5,
            low = row.lowIrr == null ? '—' : pct(row.lowIrr),
            high = row.highIrr == null ? '—' : pct(row.highIrr)
          const bar = (delta, label) => {
            const width = Math.max((Math.abs(delta) / span) * half, 0.8)
            const favorable = delta >= 0
            return `<rect x="${
              favorable ? center : center - width
            }" y="${y}" width="${width}" height="14" rx="2.5" fill="${
              favorable ? '#0d9c9c' : '#b5423d'
            }" opacity=".86"><title>${esc(row.name)} ${label}：项目 IRR ${
              label.startsWith('−') ? low : high
            }（较基准 ${delta >= 0 ? '+' : '−'}${number(
              Math.abs(delta) * 100,
              1,
            )} 个百分点）</title></rect>`
          }
          return `<text x="${left - 8}" y="${
            y + 10
          }" text-anchor="end" font-size="10.5" fill="#596b7f">${esc(
            row.name,
          )}</text>${bar(row.downDelta, '−20% 参数')}${bar(
            row.upDelta,
            '+20% 参数',
          )}<text x="${
            W - right + 13
          }" y="${
            y + 11
          }" font-size="9.5" fill="#596b7f">${low}</text><text x="${
            W - right + 72
          }" y="${y + 11}" font-size="9.5" fill="#596b7f">${high}</text>`
        })
        .join('')
      section.querySelector('#calcChartTornado').innerHTML =
        `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="敏感性分析"><line x1="${center}" y1="${top}" x2="${center}" y2="${
          H - 15
        }" stroke="#c9d5e1"/><text x="${
          W - right + 13
        }" y="10" font-size="8.5" fill="#8c9aaa">参数 −20%</text><text x="${
          W - right + 72
        }" y="10" font-size="8.5" fill="#8c9aaa">参数 +20%</text><text x="${center}" y="${
          H - 4
        }" text-anchor="middle" font-size="9" fill="#8c9aaa">基准 IRR ${pct(
          RESULT.m.irr,
        )}</text>${body}</svg>`
    }

    function renderTariff() {
      const values = tariffScenarios(P)
      const W = Math.max(
          300,
          Math.round(
            section.querySelector('#calcChartTariff').clientWidth - 26,
          ),
        ),
        H = 184,
        pad = { l: 18, r: 18, t: 20, b: 36 }
      const iw = W - pad.l - pad.r,
        ih = H - pad.t - pad.b
      const positiveMax = Math.max(
        ...values.map((item) => (item.irr > 0 ? item.irr : 0)),
        0.05,
      )
      const negativeMax = Math.max(
        ...values.map((item) =>
          item.irr != null && item.irr < 0 ? -item.irr : 0,
        ),
        0,
      )
      const scale = ih / (positiveMax + negativeMax)
      const zeroY = pad.t + positiveMax * scale
      const barWidth = (iw / values.length) * 0.5
      const body = values
        .map((item, index) => {
          const x = pad.l + iw * ((index + 0.5) / values.length) - barWidth / 2
          if (item.irr == null) {
            return `<text x="${
              x + barWidth / 2
            }" y="${
              zeroY - 6
            }" text-anchor="middle" font-size="10" fill="#b5423d">不成立</text><text x="${
              x + barWidth / 2
            }" y="${
              H - 11
            }" text-anchor="middle" font-size="9.5" fill="#596b7f">${esc(
              item.name,
            )}</text>`
          }
          const negative = item.irr < 0
          const height = Math.max(Math.abs(item.irr) * scale, 1)
          const top = negative ? zeroY : zeroY - height
          return `<rect x="${x}" y="${
            top
          }" width="${barWidth}" height="${height}" rx="3" fill="${
            negative ? '#b5423d' : index === 0 ? '#0d9c9c' : '#2365b4'
          }"><title>${esc(item.name)}：项目 IRR ${pct(
            item.irr,
          )}</title></rect><text x="${
            x + barWidth / 2
          }" y="${
            negative ? top + height + 11 : top - 6
          }" text-anchor="middle" font-size="10" fill="${
            negative ? '#a8403c' : '#153858'
          }">${pct(item.irr)}</text><text x="${
            x + barWidth / 2
          }" y="${
            H - 11
          }" text-anchor="middle" font-size="9.5" fill="#596b7f">${esc(
            item.name,
          )}</text>`
        })
        .join('')
      section.querySelector('#calcChartTariff').innerHTML =
        `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="基本电费政策情景"><line x1="${pad.l}" y1="${
          zeroY
        }" x2="${W - pad.r}" y2="${
          zeroY
        }" stroke="#c9d5e1"/>${body}</svg>`
    }

    function renderScenarios() {
      const rows = scenarioRows(P)
      const detailed = P.levels.revenue === 3
      section.querySelector('#calcScenario').innerHTML =
        `<table class="calcTable"><thead><tr><th>情景</th><th class="num">${
          P.levels.revenue === 1
            ? '年电量（万kWh）'
            : detailed
              ? '有效日车次'
              : '日进站车次'
        }</th><th class="num">服务费</th><th class="num">EBITDA</th><th class="num">项目 IRR</th><th class="num">权益 IRR</th></tr></thead><tbody>` +
        rows
          .map(
            (row) =>
              `<tr><td><b>${row.name}</b></td><td class="num">${
                detailed
                  ? number(row.volume, 1)
                  : number(row.volume, P.levels.revenue === 1 ? 1 : 0)
              }</td><td class="num">${row.fee.toFixed(
                2,
              )}</td><td class="num">${number(
                row.ebitda,
                1,
              )}</td><td class="num">${pct(row.irr)}</td><td class="num">${pct(
                row.eqIrr,
              )}</td></tr>`,
          )
          .join('') +
        '</tbody></table>'
    }

    function renderChecks() {
      section.querySelector('#calcChecks').innerHTML = RESULT.m.checks
        .map((check) => {
          let value = '—'
          try {
            value = check.f(check.v)
          } catch {
            /* A missing metric is displayed as a dash. */
          }
          return `<div class="calcCheck ${check.ok ? '' : 'fail'}"><span>${esc(
            check.k,
          )}</span><span><b>${esc(value)}</b><i class="calcTag">${
            check.ok ? '通过' : '未过'
          }</i></span></div>`
        })
        .join('')
    }

    function renderAnnual() {
      const result = RESULT
      let body = ''
      for (let t = 0; t <= result.N; t++) {
        const revenue = result.rev[t],
          op = result.op[t]
        const label = t === 0 ? '建设期' : String(P.startYear + t - 1)
        const base = t === 0 ? 0 : revenue
        const ebitda = t === 0 ? 0 : revenue.gross - op.total
        body += `<tr><td>${label}</td><td>${
          t === 0 ? '—' : number(base.qy, 1)
        }</td><td>${
          t === 0 ? '—' : number(revenue.revEx, 1)
        }</td><td>${
          t === 0 ? '—' : number(ebitda, 1)
        }</td><td>${
          t === 0 ? '—' : number(result.dep[t], 1)
        }</td><td class="${result.cf[t] < 0 ? 'negative' : ''}">${number(
          result.cf[t],
          1,
        )}</td><td class="${
          result.cum[t] < 0 ? 'negative' : ''
        }">${number(result.cum[t], 1)}</td><td class="${
          result.cfe[t] < 0 ? 'negative' : ''
        }">${number(result.cfe[t], 1)}</td></tr>`
      }
      section.querySelector('#calcAnnualTable').innerHTML =
        `<table class="calcAnnualTable"><thead><tr><th>年份</th><th>售电量（万kWh）</th><th>收入（不含税）</th><th>EBITDA</th><th>折旧</th><th>项目净现金流</th><th>累计现金流</th><th>权益现金流</th></tr></thead><tbody>${body}</tbody></table>`
    }

    function reset(showToast = true) {
      P = clone(DEFAULT)
      preset = matchPreset(P.levels)
      buildPanel()
      syncControls()
      recompute()
      if (showToast) showMessage('已恢复默认示例参数')
    }

    function applyPreset(id) {
      if (!PRESETS[id]?.levels) return
      P.levels = { ...PRESETS[id].levels }
      preset = id
      syncControls()
      applyVisibility()
      schedule()
    }

    panel.addEventListener('input', (event) => {
      const input = event.target.closest?.('[data-path]')
      if (!input) return
      const path = input.dataset.path
      const item = ITEMS.find((entry) => entry.p === path)
      let value
      if (input.dataset.parse === 'string') value = input.value
      else {
        if (input.value.trim() === '' || !Number.isFinite(Number(input.value))) {
          input.setAttribute('aria-invalid', 'true')
          showError((item?.l || path) + '：请输入有效数字')
          return
        }
        value = Number(input.value)
        if (input.dataset.parse === 'pct') value /= 100
        if (input.dataset.parse === 'int') {
          if (!Number.isInteger(value)) {
            input.setAttribute('aria-invalid', 'true')
            showError((item?.l || path) + '：请输入整数')
            return
          }
        }
      }
      input.removeAttribute('aria-invalid')
      set(P, path, value)
      if (path.startsWith('levels.')) {
        applyVisibility()
        syncPreset()
      } else if (path === 'cap.mode') applyVisibility()
      schedule()
    })

    panel.addEventListener('focusout', (event) => {
      const input = event.target.closest?.('[data-invalid], input, select')
      if (!input?.dataset?.path || input.dataset.parse === 'string') return
      const item = ITEMS.find((entry) => entry.p === input.dataset.path)
      if (!item) return
      if (input.getAttribute('aria-invalid') === 'true') {
        input.value = valueForInput(item)
        input.removeAttribute('aria-invalid')
        schedule()
      }
    })

    section.querySelector('#calcPreset').onchange = (event) =>
      applyPreset(event.target.value)
    section.querySelector('#calcReset').onclick = () => reset()
    section.querySelector('#calcPrint').onclick = () => {
      section.querySelector('#calcAnnual').open = true
      window.print()
    }
    section.querySelector('#calcCopy').onclick = async () => {
      try {
        await copyText(summaryText(P, RESULT))
        showMessage('测算结论已复制，可直接粘贴到方案或对话中')
      } catch {
        showError('浏览器未允许写入剪贴板，请手动选择结论文字复制', false)
      }
    }
    section.querySelector('#calcExport').onclick = () => {
      const payload = {
        format: 'dsh-ai-ppt-investment-tool',
        version: STORAGE_VERSION,
        exportedAt: new Date().toISOString(),
        name: P.name,
        params: P,
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      const link = document.createElement('a'),
        url = URL.createObjectURL(blob)
      link.href = url
      link.download =
        P.name.replace(/[^\p{L}\p{N}_-]/gu, '_').slice(0, 40) +
        '_投资测算参数.json'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      showMessage('参数文件已导出')
    }
    const importFile = section.querySelector('#calcImportFile')
    section.querySelector('#calcImport').onclick = () => importFile.click()
    importFile.onchange = async () => {
      const file = importFile.files?.[0]
      importFile.value = ''
      if (!file) return
      if (file.size > 1024 * 1024) {
        showError('参数文件不能超过 1 MB', false)
        return
      }
      try {
        const data = JSON.parse(await file.text())
        if (!data || typeof data !== 'object' || Array.isArray(data))
          throw Error('参数文件内容无效')
        if (data.format && data.format !== 'dsh-ai-ppt-investment-tool')
          throw Error('这不是本工具导出的参数文件')
        const raw = data.format || data.params ? data.params : data
        if (!raw || typeof raw !== 'object' || Array.isArray(raw))
          throw Error('参数文件缺少有效的 params 内容')
        if (Number(data.version) > STORAGE_VERSION)
          throw Error('参数文件来自更新版本的测算工具，请先升级插件')
        const candidate = mergeDefaults(DEFAULT, raw)
        const outcome = calculate(candidate)
        if (outcome.error) throw Error(outcome.error)
        P = candidate
        preset = matchPreset(P.levels)
        buildPanel()
        syncControls()
        recompute()
        showMessage('已载入参数文件：' + file.name)
      } catch (error) {
        showError('导入失败：' + (error.message || '无法读取参数文件'), false)
      }
    }

    section.renderResponsiveCharts = () => {
      if (!RESULT || section.classList.contains('hasError')) return
      renderCashflow()
      renderCapex()
      renderTornado()
      renderTariff()
    }

    if (!viewportBound) {
      window.addEventListener('beforeprint', () => {
        const details = document.querySelector('.calcShell #calcAnnual')
        if (details) details.open = true
      })
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer)
        resizeTimer = setTimeout(() => {
          document.querySelector('.calcShell')?.renderResponsiveCharts?.()
        }, 120)
      })
      viewportBound = true
    }

    initialiseSaved()
    preset = matchPreset(P.levels)
    buildPanel()
    syncControls()
    recompute()
  }

  return {
    mount,
    calculate,
    validate,
    matchPreset,
    summaryFor,
    summaryText,
    sensitivityRows,
    scenarioRows,
    tariffScenarios,
    presets: PRESETS,
    schema: SCHEMA,
  }
})()
