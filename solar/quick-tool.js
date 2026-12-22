/*
 * 常用工具：充电站业务快算。
 * 只做面对面沟通所需的稳态口算，详细税费、融资、折旧和现金流
 * 继续由 investment-tool.js / finance-model.js 承担。
 */
const quickEstimator = (() => {
  const VEHICLE_TRIPS = 2
  const clean = (value) => String(value ?? '').trim()
  const filled = (value) =>
    clean(value) !== '' && Number.isFinite(Number(value))
  const num = (value) => (filled(value) ? Number(value) : 0)
  const positive = (value) => filled(value) && Number(value) > 0
  const nonnegative = (value) => filled(value) && Number(value) >= 0
  const integer = (value) =>
    filled(value) && Number.isInteger(Number(value)) && Number(value) > 0
  const round = (value, digits = 6) => {
    const scale = 10 ** digits
    return Math.round((value + Number.EPSILON) * scale) / scale
  }

  function nextMonth(today = new Date()) {
    const year = today.getFullYear()
    const month = today.getMonth()
    return new Date(Date.UTC(year, month + 1, 1)).toISOString().slice(0, 10)
  }

  function defaults(today = new Date()) {
    return {
      preset: 'fast',
      equipment: 90,
      grid: 100,
      civil: 50,
      pre: 20,
      trips: 150,
      unit: 300,
      fee: 0.3,
      buyPrice: 0.7,
      variable: 0.05,
      days: 330,
      rent: 5,
      otherFixed: 15,
      powerKw: 1800,
      hours: 17,
      targetYears: 1,
      opDate: nextMonth(today),
      sharePct: 5,
      leaseYears: 10,
      view: 'investor',
    }
  }

  function presets(today = new Date()) {
    const base = defaults(today)
    return {
      fast: {
        ...base,
        name: '大功率快充',
        sub: '6 枪 × 400 kW',
        note: '重卡快充站 · 面谈常用口径',
      },
      park: {
        ...base,
        preset: 'park',
        name: '园区标准站',
        sub: '8 枪 × 240 kW',
        note: '固定班次园区 · 含基本电费与人工',
        equipment: 180,
        grid: 95,
        civil: 55,
        pre: 20,
        trips: 150,
        unit: 200,
        fee: 0.35,
        days: 365,
        rent: 12,
        otherFixed: 95,
        powerKw: 1440,
        hours: 17,
        targetYears: 2,
      },
      pilot: {
        ...base,
        preset: 'pilot',
        name: '轻量试点',
        sub: '4 枪 × 240 kW',
        note: '小规模验证车流 · 后续可扩容',
        equipment: 60,
        grid: 45,
        civil: 15,
        pre: 5,
        trips: 40,
        unit: 250,
        fee: 0.32,
        days: 330,
        rent: 6,
        otherFixed: 8,
        powerKw: 720,
        hours: 14,
        targetYears: 2,
      },
    }
  }

  function issue(data) {
    const money = [
      ['equipment', '充电设备'],
      ['grid', '配电与接入'],
      ['civil', '土建与配套'],
      ['pre', '前期及其他'],
    ]
    for (const [key, label] of money)
      if (!nonnegative(data[key]))
        return label + '请填写不小于 0 的金额，未发生请填 0。'
    if (!(num(data.equipment) + num(data.grid) + num(data.civil) + num(data.pre) > 0))
      return '一期建设总投资必须大于 0。'
    if (!integer(data.trips))
      return '日均补能车次请填写大于 0 的整数。'
    if (!positive(data.unit)) return '单次补能请填写大于 0 的度数。'
    if (!nonnegative(data.fee) || num(data.fee) > 20)
      return '服务费请填写 0 至 20 元/度之间的数值。'
    if (!positive(data.buyPrice) || num(data.buyPrice) > 20)
      return '购电电价请填写大于 0 且不超过 20 元/度的数值。'
    if (!nonnegative(data.variable) || num(data.variable) >= 1)
      return '度电变动成本请填写 0 至 1 元/度之间的数值。'
    if (!integer(data.days) || num(data.days) > 366)
      return '年有效运营天数请填写 1 至 366 的整数。'
    if (!nonnegative(data.rent)) return '场地租金请填写不小于 0 的年度金额。'
    if (!nonnegative(data.otherFixed))
      return '其他年度固定费用请填写不小于 0 的金额。'
    if (!positive(data.powerKw))
      return '整站可用功率请填写大于 0 的数值。'
    if (!positive(data.hours) || num(data.hours) > 24)
      return '日等效满负荷小时请填写大于 0 且不超过 24 的数值。'
    if (!positive(data.targetYears) || num(data.targetYears) > 30)
      return '目标回收期请填写大于 0 且不超过 30 年的数值。'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean(data.opDate)))
      return '请选择计划投运日期，用于估算回本日期。'
    const opDate = clean(data.opDate)
    const date = new Date(opDate + 'T00:00:00Z')
    if (
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== opDate
    )
      return '计划投运日期无效，请重新选择。'
    return ''
  }

  function addDays(dateText, days) {
    const start = Date.parse(dateText + 'T00:00:00Z')
    if (!Number.isFinite(start) || !Number.isFinite(days)) return ''
    return new Date(start + Math.round(days) * 86400000)
      .toISOString()
      .slice(0, 10)
  }

  function dateText(date) {
    if (!date) return ''
    const [year, month, day] = date.split('-').map(Number)
    return `${year}年${month}月${day}日`
  }

  function calculate(data) {
    const capex = round(
      ['equipment', 'grid', 'civil', 'pre'].reduce(
        (sum, key) => sum + num(data[key]),
        0,
      ),
    )
    const trips = num(data.trips)
    const unit = num(data.unit)
    const fee = num(data.fee)
    const buyPrice = num(data.buyPrice)
    const variable = num(data.variable)
    const days = num(data.days)
    const rent = num(data.rent)
    const otherFixed = num(data.otherFixed)
    const annualFixed = round(rent + otherFixed)
    const powerKw = num(data.powerKw)
    const hours = num(data.hours)
    const targetYears = num(data.targetYears)
    const opDate = clean(data.opDate)
    const dailyDemand = round(trips * unit)
    const dailyCapacity = round(powerKw * hours)
    const delivered = Math.min(dailyDemand, dailyCapacity)
    const unmet = round(Math.max(0, dailyDemand - delivered))
    const shortfallRatio =
      dailyDemand > 0 ? round((unmet / dailyDemand) * 100, 4) : 0
    const utilization =
      dailyCapacity > 0 ? round((delivered / dailyCapacity) * 100, 4) : 0
    const margin = fee - variable
    const annualKwh = round(delivered * days)
    const annualServiceRevenue = round((annualKwh * fee) / 10000)
    const annualEnergyCost = round((annualKwh * buyPrice) / 10000)
    const annualVariableCost = round((annualKwh * variable) / 10000)
    const annualContribution = round(annualServiceRevenue - annualVariableCost)
    const annualEbitda = round(annualContribution - annualFixed)
    const paybackYears =
      capex > 0 && annualEbitda > 0 ? round(capex / annualEbitda) : null
    const paybackDays =
      paybackYears == null ? null : Math.round(paybackYears * 365.2425)
    const paybackDate =
      paybackDays == null ? '' : addDays(opDate || nextMonth(), paybackDays)
    const annualRoi =
      capex > 0 ? round((annualEbitda / capex) * 100, 4) : null

    const targetEbitda = targetYears > 0 ? capex / targetYears : null
    const requiredAnnualContribution =
      targetEbitda == null ? null : annualFixed + targetEbitda
    const requiredDailyKwh =
      requiredAnnualContribution != null && margin > 0 && days > 0
        ? (requiredAnnualContribution * 10000) / (days * margin)
        : null
    const requiredTrips =
      requiredDailyKwh == null || unit <= 0
        ? null
        : Math.ceil(requiredDailyKwh / unit - 1e-9)
    const requiredVehicles =
      requiredTrips == null
        ? null
        : Math.ceil(requiredTrips / VEHICLE_TRIPS - 1e-9)
    const targetFeasible =
      requiredDailyKwh != null &&
      requiredDailyKwh <= dailyCapacity + 1e-9
    const requiredFee =
      requiredAnnualContribution != null && delivered > 0 && days > 0
        ? variable +
          (requiredAnnualContribution * 10000) / (delivered * days)
        : null
    const breakEvenTrips =
      margin > 0 && days > 0 && unit > 0
        ? Math.max(
            0,
            Math.ceil(
              (annualFixed * 10000) / (days * margin * unit) - 1e-9,
            ),
          )
        : null
    const breakEvenFee =
      days > 0 && delivered > 0
        ? variable + (annualFixed * 10000) / (days * delivered)
        : null
    const maxDailyTrips =
      unit > 0 ? Math.floor(dailyCapacity / unit + 1e-9) : 0
    const maxVehicles =
      maxDailyTrips > 0
        ? Math.ceil(maxDailyTrips / VEHICLE_TRIPS - 1e-9)
        : 0
    const servedTrips = unit > 0 ? round(delivered / unit, 2) : 0
    const unservedTrips = Math.max(
      0,
      Math.ceil((unmet / (unit || 1)) - 1e-9),
    )

    const vehicles =
      trips > 0 ? Math.ceil(trips / VEHICLE_TRIPS - 1e-9) : 0
    const comprehensiveRate = round(buyPrice + fee)
    const annualTotalSpend = round(annualEnergyCost + annualServiceRevenue)
    const fleet = {
      vehicles,
      comprehensiveRate,
      perTripTotal: round(unit * comprehensiveRate),
      perTripService: round(unit * fee),
      annualServiceSpend: annualServiceRevenue,
      annualEnergySpend: annualEnergyCost,
      annualTotalSpend,
      perVehicleAnnualTotal:
        vehicles > 0 ? round(annualTotalSpend / vehicles) : null,
      perVehicleMonthlyTotal:
        vehicles > 0 ? round(annualTotalSpend / vehicles / 12) : null,
      perVehicleAnnualService:
        vehicles > 0 ? round(annualServiceRevenue / vehicles) : null,
      perVehicleAnnualKwh: vehicles > 0 ? round(annualKwh / vehicles) : null,
      savingPerCent:
        annualKwh > 0 ? round((annualKwh * 0.01) / 10000) : 0,
      savingPerCentPerVehicleMonth:
        annualKwh > 0 && vehicles > 0
          ? round(((annualKwh * 0.01) / 10000 / vehicles / 12) * 10000)
          : 0,
    }

    const sharePct = Math.max(0, Math.min(100, num(data.sharePct)))
    const leaseYears = Math.max(1, Math.min(50, num(data.leaseYears) || 10))
    const owner = {
      fixedRent: rent,
      serviceRevenue: annualServiceRevenue,
      perOnePercent:
        annualServiceRevenue > 0 ? round(annualServiceRevenue / 100) : 0,
      breakEvenSharePct:
        annualServiceRevenue > 0
          ? round((rent / annualServiceRevenue) * 100, 4)
          : null,
      sharePct,
      shareIncome: round((annualServiceRevenue * sharePct) / 100),
      difference: round((annualServiceRevenue * sharePct) / 100 - rent),
      leaseYears,
      leaseFixed: round(rent * leaseYears),
      leaseShare: round(((annualServiceRevenue * sharePct) / 100) * leaseYears),
      investorEbitda:
        round(annualContribution - (annualFixed - rent + (annualServiceRevenue * sharePct) / 100)),
      investorPayback:
        annualContribution - (annualFixed - rent + (annualServiceRevenue * sharePct) / 100) > 0
          ? round(
              capex /
                (annualContribution -
                  (annualFixed - rent + (annualServiceRevenue * sharePct) / 100)),
            )
          : null,
    }

    return {
      capex,
      annualFixed,
      dailyDemand,
      dailyCapacity,
      delivered,
      unmet,
      shortfallRatio,
      utilization,
      margin,
      annualKwh,
      annualServiceRevenue,
      annualEnergyCost,
      annualVariableCost,
      annualContribution,
      annualEbitda,
      paybackYears,
      paybackDays,
      paybackDate,
      annualRoi,
      targetYears,
      requiredDailyKwh,
      requiredTrips,
      requiredVehicles,
      targetFeasible,
      requiredFee,
      breakEvenTrips,
      breakEvenFee,
      maxDailyTrips,
      maxVehicles,
      servedTrips,
      unservedTrips,
      fleet,
      owner,
      powerKw,
      hours,
      days,
      unit,
      trips,
      fee,
      buyPrice,
      variable,
    }
  }

  return {
    VEHICLE_TRIPS,
    defaults,
    presets,
    issue,
    calculate,
    addDays,
    dateText,
    nextMonth,
  }
})()

const quickTool = (() => {
  const E = quickEstimator
  const STORAGE_KEY = 'quick-business-estimator-v1'
  const STORAGE_VERSION = 1
  const ROLES = [
    ['investor', '投资方', '几年回本、哪天回本、底线在哪里'],
    ['fleet', '车队', '每次补能多少钱、每辆车月均支出'],
    ['owner', '业主', '固定租金、流水分成与长期收益'],
  ]
  const ICONS = {
    bolt: '<path d="m13 2-8 12h6l-1 8 9-13h-6z"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    truck:
      '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    building:
      '<path d="M4 21V5l8-3v19M12 9h8v12M7 7h2M7 11h2M7 15h2M15 13h2M15 17h2"/>',
    trend: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    reset: '<path d="M4 4v6h6M5.5 15a7.5 7.5 0 1 0 .6-7.4L4 10"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6zM8.5 12l2.4 2.4 4.8-5"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  }
  const glyph = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICONS[name] || ICONS.info) +
    '</svg>'
  const attr = (value) => esc(value)
  const numberText = (value, digits = 2) =>
    Number.isFinite(Number(value))
      ? Number(value).toLocaleString('en-US', {
          maximumFractionDigits: digits,
        })
      : '—'
  const money = (value, digits = 2) => numberText(value, digits)
  const signed = (value, digits = 2) =>
    (Number(value) > 0 ? '+' : '') + money(value, digits)

  function save(storage, state) {
    try {
      const { presets, ...draft } = state
      storage?.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: STORAGE_VERSION, state: draft }),
      )
      return true
    } catch {
      return false
    }
  }

  function load(storage) {
    const base = E.defaults(new Date())
    try {
      const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null')
      if (saved?.version !== STORAGE_VERSION || !saved.state)
        return { ...base, presets: E.presets(new Date()) }
      const state = { ...base, ...saved.state }
      if (!ROLES.some(([id]) => id === state.view)) state.view = 'investor'
      return { ...state, presets: E.presets(new Date()) }
    } catch {
      return { ...base, presets: E.presets(new Date()) }
    }
  }

  function inputField(state, key, label, unit, hint = '', wide = false) {
    return `<label class="qsField ${wide ? 'wide' : ''}">
      <span class="qsFieldLabel">${label}</span>
      <span class="qsControl"><input type="number" inputmode="decimal" data-qfield="${key}" value="${attr(state[key])}" min="0" step="any" autocomplete="off"><i>${unit}</i></span>
      ${hint ? `<small>${hint}</small>` : ''}
    </label>`
  }

  function mount(container, options = {}) {
    const storage =
      typeof solarStore !== 'undefined' && solarStore ? solarStore : null
    let state = load(storage)
    let result = null
    let timer = null
    const shell = document.createElement('section')
    shell.className = 'qsShell'
    container.replaceChildren(shell)

    function persist() {
      const ok = save(storage, state)
      const saved = shell.querySelector('#qsSaved')
      if (saved) {
        saved.textContent = ok ? '✓ 已自动保存到本机' : '本次修改未能持久保存'
        saved.classList.toggle('bad', !ok)
      }
    }

    function shellHtml() {
      return `<header class="qsHero">
 <div class="qsHeroCopy">
  <small>常用工具　/　客户沟通口算</small>
  <h1>充电站业务 · 快速测算</h1>
  <p>只填投入、车流、补能和价格。结果随输入即时变化，帮你在投资方、车队和业主面前快速说清“几年回本、哪天回本、条件怎么谈”。</p>
 </div>
 <div class="qsHeroActions">
  <button type="button" class="qsBtn ghost" data-qreset>${glyph('reset')}恢复示例</button>
  ${options.onDetailed ? `<button type="button" class="qsBtn light" data-qdetailed>深度投资测算${glyph('arrow')}</button>` : ''}
 </div>
</header>
<div class="qsPresetBar">
 <div class="qsPresetTitle"><span>${glyph('bolt')}</span><div><b>快速开场</b><small>先选最接近的项目，再改数字</small></div></div>
 <div class="qsPresetList" id="qsPresets"></div>
 <span class="qsSaved" id="qsSaved">✓ 已自动保存到本机</span>
</div>
<div class="qsLayout">
 <aside class="qsInputPanel">
  <div class="qsPanelHead"><div><small>INPUT</small><h2>把数填进来</h2></div><span>右侧实时重算</span></div>
  <div id="qsError" class="qsError" role="alert" hidden></div>
  <section class="qsGroup">
   <div class="qsGroupHead"><span class="qsGroupIcon teal">${glyph('building')}</span><div><b>一期投入</b><small>万元 · 不确定可先估，未发生填 0</small></div><strong id="qsCapexMini">260<small>万</small></strong></div>
   <div class="qsFieldGrid two">
    ${inputField(state, 'equipment', '充电设备', '万元', '主机、终端、枪线')}
    ${inputField(state, 'grid', '配电与接入', '万元', '变压器、配电、外线')}
    ${inputField(state, 'civil', '土建与配套', '万元', '硬化、雨棚、消防')}
    ${inputField(state, 'pre', '前期及其他', '万元', '设计、报装、预备费')}
   </div>
  </section>
  <section class="qsGroup">
   <div class="qsGroupHead"><span class="qsGroupIcon amber">${glyph('bolt')}</span><div><b>业务底盘</b><small>先填每天多少车、每次补多少、每度收多少</small></div></div>
   <div class="qsBigGrid">
    <label class="qsBigField"><span>日均补能车次</span><span><input type="number" inputmode="numeric" data-qfield="trips" value="${attr(state.trips)}" min="1" step="1"><i>车次/日</i></span></label>
    <label class="qsBigField"><span>单次补能</span><span><input type="number" inputmode="decimal" data-qfield="unit" value="${attr(state.unit)}" min="1" step="any"><i>度/车次</i></span></label>
    <label class="qsBigField accent"><span>收取服务费</span><span><input type="number" inputmode="decimal" data-qfield="fee" value="${attr(state.fee)}" min="0" step="0.01"><i>元/度</i></span></label>
   </div>
   <p class="qsAssumption" id="qsDemandLine"></p>
  </section>
  <details class="qsMore" data-qdetails="cost">
   <summary><span>${glyph('trend')}</span><div><b>运营成本与电价</b><small id="qsCostSummary"></small></div><i>展开调整</i></summary>
   <div class="qsFieldGrid two">
    ${inputField(state, 'days', '年有效运营天数', '天', '可填 330 或 365 天', false)}
    ${inputField(state, 'variable', '度电变动成本', '元/度', '线损、支付、耗材等')}
    ${inputField(state, 'buyPrice', '购电电价', '元/度', '用于车队综合补能成本')}
    ${inputField(state, 'rent', '场地租金', '万元/年', '业主固定收益口径')}
    ${inputField(state, 'otherFixed', '其他年度固定费用', '万元/年', '基本电费、运维、人工等', true)}
   </div>
  </details>
  <details class="qsMore" data-qdetails="capacity">
   <summary><span>${glyph('shield')}</span><div><b>产能边界与谈判目标</b><small id="qsCapacitySummary"></small></div><i>展开调整</i></summary>
   <div class="qsFieldGrid two">
    ${inputField(state, 'powerKw', '整站可用功率', 'kW', '所有车辆同时充电时可分配的功率')}
    ${inputField(state, 'hours', '日等效满负荷小时', '小时/日', '把一天交付量折成满功率小时')}
    ${inputField(state, 'targetYears', '目标回收期', '年', '用于反推车流和服务费底线')}
    <label class="qsField"><span class="qsFieldLabel">计划投运日期</span><span class="qsControl"><input type="date" data-qfield="opDate" value="${attr(state.opDate)}"></span><small>回本日期从这一天起算</small></label>
   </div>
  </details>
  <p class="qsInputNote">${glyph('info')} 购电电费按原价转给车队，投资方赚取服务费并承担度电变动成本。快算未计税费、融资、折旧、爬坡和设备更新。</p>
 </aside>
 <section class="qsResultPanel">
  <div id="qsAudience"></div>
  <div id="qsResultBody"></div>
 </section>
</div>`
    }

    function renderPresets() {
      const box = shell.querySelector('#qsPresets')
      if (!box) return
      box.innerHTML = Object.values(state.presets)
        .map(
          (item) => `<button type="button" data-qpreset="${attr(item.preset)}" class="${state.preset === item.preset ? 'on' : ''}">
 <span><b>${attr(item.name)}</b><small>${attr(item.sub)}</small></span><i>${glyph('check')}</i>
 </button>`,
        )
        .join('')
    }

    function renderAudience() {
      const box = shell.querySelector('#qsAudience')
      box.innerHTML = `<div class="qsAudienceHead"><div><small>现在和谁谈？</small><b>换一个视角，数字还是同一套</b></div><span>实时测算 · 自动口径</span></div>
 <div class="qsRoles">${ROLES.map(
   ([id, label, desc]) =>
     `<button type="button" data-qrole="${id}" class="${state.view === id ? 'on' : ''}"><span class="qsRoleIcon">${glyph(id === 'investor' ? 'trend' : id === 'fleet' ? 'truck' : 'building')}</span><span><b>${label}</b><small>${desc}</small></span><i>${glyph('check')}</i></button>`,
 ).join('')}</div>`
    }

    function showError(message) {
      const box = shell.querySelector('#qsError')
      box.hidden = !message
      box.innerHTML = message
        ? `<span>${glyph('info')}</span><p>${esc(message)}</p>`
        : ''
      shell.classList.toggle('invalid', !!message)
      shell.querySelectorAll('[data-qcopy]').forEach((b) => (b.disabled = !!message))
    }

    function updateSummaries(value) {
      const d = result || value
      if (!d) return
      const capexMini = shell.querySelector('#qsCapexMini')
      if (capexMini)
        capexMini.innerHTML = `${money(d.capex, 2)}<small>万</small>`
      const demand = shell.querySelector('#qsDemandLine')
      if (demand)
        demand.innerHTML = `${glyph('truck')} 日需求 <b>${numberText(d.dailyDemand, 0)} 度</b><i></i>日交付能力 <b>${numberText(d.dailyCapacity, 0)} 度</b><i></i>折合约 <b>${numberText(Math.ceil(Number(state.trips || 0) / 2 - 1e-9), 0)} 辆</b>`
      const costs = shell.querySelector('#qsCostSummary')
      if (costs)
        costs.textContent = `${state.days} 天 · 变动成本 ${state.variable} · 电价 ${state.buyPrice} · 租金 ${state.rent} 万`
      const cap = shell.querySelector('#qsCapacitySummary')
      if (cap)
        cap.textContent = `${state.powerKw} kW × ${state.hours} h · 目标 ${state.targetYears} 年 · ${state.opDate} 投运`
    }

    function investorHtml(d) {
      const good = d.paybackYears != null && d.paybackYears <= d.targetYears
      const dead = d.paybackYears == null
      const tone = dead ? 'bad' : good ? 'good' : 'warn'
      const target = numberText(d.targetYears, 1)
      const requiredTrips = d.requiredTrips == null ? '无法达到' : numberText(d.requiredTrips, 0) + ' 车次/日'
      const requiredVehicles =
        d.requiredVehicles == null
          ? '服务费未覆盖变动成本'
          : '约需绑定 ' + numberText(d.requiredVehicles, 0) + ' 辆重卡（2.0 次/车/日）'
      const feeNeeded =
        d.requiredFee == null ? '无法计算' : d.requiredFee.toFixed(3) + ' 元/度'
      const gapTrips =
        d.requiredTrips == null ? null : d.requiredTrips - d.trips
      const capNotice =
        d.unmet > 0
          ? `<div class="qsNotice warn"><span>${glyph('info')}</span><div><b>车流超过了当前交付能力</b><p>计划需求 ${numberText(d.dailyDemand, 0)} 度/日，按 ${numberText(d.powerKw || 0, 0)} kW × ${d.hours || 0} h 最多交付 ${numberText(d.dailyCapacity, 0)} 度/日，缺口 ${numberText(d.unmet, 0)} 度。下面收益、回收期均按实际可交付电量计算。</p></div></div>`
          : ''
      const targetNotice = d.targetFeasible
        ? `<p class="qsTalkFoot good">${glyph('check')}当前产能可以覆盖目标所需车流。</p>`
        : `<p class="qsTalkFoot warn">${glyph('info')}达到 ${target} 年目标的所需日售电量超过当前日交付上限，单靠加车无法达标。</p>`
      const feeRows = [-0.05, 0, 0.05].map((delta) => {
        const fee = Math.max(0, d.fee + delta)
        const q = E.calculate({ ...d.raw, fee })
        return {
          label: delta === 0 ? '当前服务费' : delta < 0 ? '服务费降 0.05' : '服务费涨 0.05',
          fee,
          earn: q.annualEbitda,
          payback: q.paybackYears,
          current: delta === 0,
        }
      })
      const tripRows = [-0.2, 0, 0.2].map((factor) => {
        const trips = Math.max(1, Math.round(d.trips * (1 + factor)))
        const q = E.calculate({ ...d.raw, trips })
        return {
          label: factor === 0 ? '当前车流' : factor < 0 ? '车流少 20%' : '车流多 20%',
          trips,
          earn: q.annualEbitda,
          payback: q.paybackYears,
          current: factor === 0,
        }
      })
      const rowHtml = (rows, first) =>
        rows
          .map(
            (row) => `<tr class="${row.current ? 'current' : ''}"><td>${row.label}<small>${first(row)}</small></td><td class="${row.earn <= 0 ? 'neg' : ''}">${signed(row.earn, 1)} 万</td><td>${row.payback == null ? '无法回收' : numberText(row.payback, 2) + ' 年'}</td></tr>`,
          )
          .join('')
      return `<div class="qsHeadline ${tone}">
 <div class="qsHeadlineMain">
  <small>投资方视角　·　静态回收期</small>
  <h2>${d.paybackYears == null ? '无法回收' : numberText(d.paybackYears, 2)}${d.paybackYears == null ? '' : '<em>年</em>'}</h2>
  <p>${d.paybackDate ? `${glyph('calendar')}按 ${E.dateText(d.raw.opDate)} 投运，预计 <b>${E.dateText(d.paybackDate)}</b> 收回全部投资` : '当前经营现金流为负，增加车流或调整价格后再看。'}</p>
 </div>
 <div class="qsHeadlineAside">
  <span class="qsStamp ${tone}">${dead ? '现金流为负' : good ? '达到目标' : '慢于目标'}</span>
  <div><small>目标回收期</small><b>${target} 年</b></div>
  <div><small>总投资</small><b>${money(d.capex, 2)} 万</b></div>
 </div>
</div>
${capNotice}
<div class="qsKpis">
 <div><small>年 EBITDA</small><b class="${d.annualEbitda <= 0 ? 'neg' : ''}">${money(d.annualEbitda, 2)}<i>万元</i></b><span>服务费贡献减固定费用</span></div>
 <div><small>年服务费流水</small><b>${money(d.annualServiceRevenue, 2)}<i>万元</i></b><span>按实际交付计算</span></div>
 <div><small>年化投资回报率</small><b>${d.annualRoi == null ? '—' : numberText(d.annualRoi, 1)}<i>%</i></b><span>年 EBITDA ÷ 总投资</span></div>
 <div><small>产能利用率</small><b>${numberText(d.utilization, 1)}<i>%</i></b><span>${numberText(d.delivered, 0)} / ${numberText(d.dailyCapacity, 0)} 度</span></div>
</div>
<div class="qsTalkTitle"><div><small>谈判前先算这三件事</small><h3>对方一问，你就能答</h3></div></div>
<div class="qsTalkGrid">
 <article class="qsTalkCard heroCard">
  <span class="qsTalkNo">01</span><small>要做到 ${target} 年回本</small>
  <h4>${requiredTrips}</h4>
  <p>${requiredVehicles}</p>
  <div class="qsTalkRule"></div>
  <span>${gapTrips == null ? '先确认度电贡献为正' : gapTrips <= 0 ? `比当前计划少 ${numberText(Math.abs(gapTrips), 0)} 车次/日` : `比当前计划还需增加 ${numberText(gapTrips, 0)} 车次/日`}</span>
  ${targetNotice}
 </article>
 <article class="qsTalkCard">
  <span class="qsTalkNo">02</span><small>车流不变，服务费至少收</small>
  <h4>${feeNeeded}</h4>
  <p>当前 ${money(d.fee, 3)} 元/度${d.requiredFee == null ? '' : d.requiredFee <= d.fee ? '，已有下调空间' : '，距离目标还差 ' + money(d.requiredFee - d.fee, 3) + ' 元/度'}</p>
  <div class="qsTalkRule"></div>
  <span>每度服务费净贡献 <b>${money(d.margin, 3)} 元</b>，年固定费用 <b>${money(d.annualFixed, 1)} 万</b></span>
 </article>
 <article class="qsTalkCard">
  <span class="qsTalkNo">03</span><small>不亏钱的经营底线</small>
  <h4>${d.breakEvenTrips == null ? '贡献为负' : numberText(d.breakEvenTrips, 0) + ' 车次/日'}</h4>
  <p>${d.breakEvenFee == null ? '暂无有效交付量' : '或服务费不低于 ' + d.breakEvenFee.toFixed(3) + ' 元/度'}</p>
  <div class="qsTalkRule"></div>
  <span>当前产能最多可承接约 <b>${numberText(d.maxDailyTrips, 0)} 车次/日</b>，折合 ${numberText(d.maxVehicles, 0)} 辆车</span>
 </article>
</div>
<article class="qsSensitivity">
 <div class="qsSensitivityHead"><div><small>临场变价 / 变车流</small><h3>两组敏感度，提前知道底线</h3></div><span>其他条件不变</span></div>
 <div class="qsSensitivityGrid">
  <div><h4>客户压服务费</h4><table><thead><tr><th>情景</th><th>年 EBITDA</th><th>回收期</th></tr></thead><tbody>${rowHtml(feeRows, (row) => money(row.fee, 2) + ' 元/度')}</tbody></table></div>
  <div><h4>车流不及预期</h4><table><thead><tr><th>情景</th><th>年 EBITDA</th><th>回收期</th></tr></thead><tbody>${rowHtml(tripRows, (row) => numberText(row.trips, 0) + ' 车次/日')}</tbody></table></div>
 </div>
</article>`
    }

    function fleetHtml(d) {
      const f = d.fleet
      const fleetNotice =
        d.unmet > 0
          ? `<div class="qsNotice warn"><span>${glyph('info')}</span><div><b>不是所有计划车次都能一次充满</b><p>车队计划 ${numberText(d.dailyDemand, 0)} 度/日，当前最多交付 ${numberText(d.dailyCapacity, 0)} 度/日，约 ${numberText(d.unmet, 0)} 度需求要依靠增容、错峰或外部补能。下面费用按实际可交付电量口径。</p></div></div>`
          : `<div class="qsNotice good"><span>${glyph('check')}</span><div><b>当前产能可以覆盖计划车流</b><p>车队每天计划补能 ${numberText(d.dailyDemand, 0)} 度，日交付上限 ${numberText(d.dailyCapacity, 0)} 度，余量 ${numberText(d.dailyCapacity - d.dailyDemand, 0)} 度。</p></div></div>`
      const energyBar = (() => {
        const energyShare =
          f.annualTotalSpend > 0
            ? (f.annualEnergySpend / f.annualTotalSpend) * 100
            : 0
        return `<div class="qsCostBar"><div style="width:${energyShare}%"></div><span style="width:${100 - energyShare}%"></span></div>
 <div class="qsCostLegend"><span><i class="energy"></i>购电电费 <b>${money(f.annualEnergySpend, 2)} 万</b></span><span><i class="service"></i>服务费 <b>${money(f.annualServiceSpend, 2)} 万</b></span></div>`
      })()
      return `<div class="qsHeadline fleet">
 <div class="qsHeadlineMain">
  <small>车队视角　·　单车月均综合补能支出</small>
  <h2>${f.perVehicleMonthlyTotal == null ? '—' : money(f.perVehicleMonthlyTotal, 2)}<em>万元 / 月</em></h2>
  <p>${glyph('truck')}按实际可交付电量、${numberText(f.vehicles, 0)} 辆车、年运营 ${numberText(d.days, 0)} 天折算到每月</p>
 </div>
 <div class="qsHeadlineAside">
  <span class="qsStamp good">综合价 ${money(f.comprehensiveRate, 3)} 元/度</span>
  <div><small>购电电价</small><b>${money(d.buyPrice, 2)} 元</b></div>
  <div><small>服务费</small><b>${money(d.fee, 2)} 元</b></div>
 </div>
</div>
${fleetNotice}
<div class="qsKpis">
 <div><small>每次补能支出</small><b>${money(f.perTripTotal, 0)}<i>元/车次</i></b><span>其中服务费 ${money(f.perTripService, 0)} 元</span></div>
 <div><small>车队年综合支出</small><b>${money(f.annualTotalSpend, 1)}<i>万元</i></b><span>电量 ${numberText(d.annualKwh / 10000, 1)} 万度</span></div>
 <div><small>单车年均服务费</small><b>${f.perVehicleAnnualService == null ? '—' : money(f.perVehicleAnnualService, 2)}<i>万元</i></b><span>年均 ${numberText(f.perVehicleAnnualKwh / 10000, 2)} 万度 / 辆</span></div>
 <div><small>折合绑定车辆</small><b>${numberText(f.vehicles, 0)}<i>辆</i></b><span>当前计划 ${numberText(d.trips, 0)} 车次/日</span></div>
</div>
<div class="qsFleetGrid">
 <article class="qsCostCard">
  <div class="qsCardTitle"><div><small>一年花在哪里</small><h3>年补能支出构成</h3></div><b>${money(f.annualTotalSpend, 2)} 万元</b></div>
  ${energyBar}
  <p>购电电费按 ${money(d.buyPrice, 2)} 元/度原价转付，服务费按 ${money(d.fee, 2)} 元/度收取。当前实际交付 ${numberText(d.annualKwh / 10000, 1)} 万度。</p>
 </article>
 <article class="qsSaveCard">
  <div class="qsCardTitle"><div><small>谈服务费时最有用的数字</small><h3>每降 0.01 元 / 度</h3></div><span>车队少付</span></div>
  <strong>${money(f.savingPerCent, 2)}<em>万元 / 年</em></strong>
  <p>按当前实际电量，每度服务费下降 0.01 元，车队全年少付约 ${money(f.savingPerCent, 2)} 万元，折合每辆车月均少付约 ${money(f.savingPerCentPerVehicleMonth, 0)} 元。</p>
 </article>
</div>
<div class="qsFlowStrip">
 <div><small>计划需求</small><b>${numberText(d.dailyDemand, 0)} 度/日</b><span>${numberText(d.trips, 0)} 车次 × ${numberText(d.unit, 0)} 度</span></div><i>${glyph('arrow')}</i>
 <div><small>实际可交付</small><b>${numberText(d.delivered, 0)} 度/日</b><span>约 ${numberText(d.servedTrips, 1)} 个完整车次</span></div><i>${glyph('arrow')}</i>
 <div><small>计划未满足</small><b class="${d.unmet > 0 ? 'neg' : ''}">${numberText(d.unmet, 0)} 度/日</b><span>${d.unmet > 0 ? '约 ' + numberText(d.unservedTrips, 0) + ' 车次要另想办法' : '全部可由本站承接'}</span></div>
</div>`
    }

    function ownerHtml(d) {
      const o = d.owner
      const max = Math.max(o.fixedRent, o.shareIncome, 1)
      const fixedWidth = (o.fixedRent / max) * 100
      const shareWidth = (o.shareIncome / max) * 100
      const ownerBetter = o.difference >= 0
      const investorTone =
        o.investorPayback == null
          ? 'bad'
          : o.investorPayback <= d.raw.targetYears
            ? 'good'
            : 'warn'
      return `<div class="qsHeadline owner">
 <div class="qsHeadlineMain">
  <small>业主视角　·　土地合作固定收益</small>
  <h2>${money(o.fixedRent, 2)}<em>万元 / 年</em></h2>
  <p>${glyph('shield')}固定租金与经营脱钩，按 ${o.leaseYears} 年合作期累计 <b>${money(o.leaseFixed, 2)} 万元</b></p>
 </div>
 <div class="qsHeadlineAside">
  <span class="qsStamp good">保底收益</span>
  <div><small>年服务费流水</small><b>${money(o.serviceRevenue, 1)} 万</b></div>
  <div><small>保底等价分成</small><b>${o.breakEvenSharePct == null ? '—' : numberText(o.breakEvenSharePct, 2) + '%'}</b></div>
 </div>
</div>
<div class="qsKpis">
 <div><small>年服务费流水</small><b>${money(o.serviceRevenue, 2)}<i>万元</i></b><span>按实际交付电量计</span></div>
 <div><small>每 1% 流水分成</small><b>${money(o.perOnePercent, 2)}<i>万元/年</i></b><span>方便现场谈分成比例</span></div>
 <div><small>保底租金等价分成</small><b>${o.breakEvenSharePct == null ? '—' : numberText(o.breakEvenSharePct, 2)}<i>%</i></b><span>高于此比例，分成更有利</span></div>
 <div><small>${numberText(o.sharePct, 1)}% 分成年收益</small><b>${money(o.shareIncome, 2)}<i>万元</i></b><span>比固定租金 ${signed(o.difference, 2)} 万</span></div>
</div>
<div class="qsOwnerGrid">
 <article class="qsShareCard">
  <div class="qsCardTitle"><div><small>现场试算</small><h3>固定租金还是服务费分成？</h3></div><span class="qsPill">${ownerBetter ? '当前分成更高' : '当前固定租金更高'}</span></div>
  <div class="qsCompareBars">
   <div><span>固定租金</span><i><b style="width:${fixedWidth}%"></b></i><strong>${money(o.fixedRent, 2)} 万/年</strong></div>
   <div><span>${numberText(o.sharePct, 1)}% 分成</span><i><b class="orange" style="width:${shareWidth}%"></b></i><strong>${money(o.shareIncome, 2)} 万/年</strong></div>
  </div>
  <div class="qsShareControl"><label>分成比例</label><div>${[3, 5, 8, 10, 15].map((pct) => `<button type="button" data-qshare="${pct}" class="${Number(o.sharePct) === pct ? 'on' : ''}">${pct}%</button>`).join('')}</div></div>
  <div class="qsShareControl"><label>合作年限</label><div>${[5, 10, 15, 20].map((years) => `<button type="button" data-qlease="${years}" class="${Number(o.leaseYears) === years ? 'on' : ''}">${years} 年</button>`).join('')}</div></div>
 </article>
 <article class="qsOwnerResult">
  <small>${numberText(o.sharePct, 1)}% 分成 · ${numberText(o.leaseYears, 0)} 年合作期</small>
  <h3>${money(o.leaseShare, 2)}<em>万元累计</em></h3>
  <p>首年约 ${money(o.shareIncome, 2)} 万元，比固定租金${ownerBetter ? '多' : '少'} <b>${money(Math.abs(o.difference), 2)} 万元</b>。每 1% 分成约 ${money(o.perOnePercent, 2)} 万元/年。</p>
  <div class="qsOwnerInvestor ${investorTone}">
   <span>换成投资方视角</span>
   <b>回收期 ${o.investorPayback == null ? '无法回收' : numberText(o.investorPayback, 2) + ' 年'}</b>
   <p>若业主按 ${numberText(o.sharePct, 1)}% 分成替代固定租金，按当前业务量，投资方年 EBITDA 为 ${money(o.investorEbitda, 2)} 万元，基准回收期由 ${d.paybackYears == null ? '无法回收' : numberText(d.paybackYears, 2) + ' 年'} 变为 ${o.investorPayback == null ? '无法回收' : numberText(o.investorPayback, 2) + ' 年'}。</p>
  </div>
 </article>
</div>
<div class="qsNotice ${ownerBetter ? 'info' : 'good'}"><span>${glyph('info')}</span><div><b>怎么用这张表谈</b><p>业主关心保底和长期累计收益，投资方关心分成替代租金后的 EBITDA 与回收期。先报固定租金，再用“每 1% 值 ${money(o.perOnePercent, 2)} 万元/年”换算成百分比，谈价会直观很多。</p></div></div>`
    }

    function copyText(d) {
      if (state.view === 'fleet') {
        const f = d.fleet
        return [
          `【车队补能口径】`,
          `当前按实际可交付 ${numberText(d.delivered, 0)} 度/日、${numberText(d.days, 0)} 天/年测算，计划绑定约 ${numberText(f.vehicles, 0)} 辆车。`,
          `综合补能价 ${money(f.comprehensiveRate, 3)} 元/度，其中购电 ${money(d.buyPrice, 2)} 元、服务费 ${money(d.fee, 2)} 元；单次 ${numberText(d.unit, 0)} 度约 ${money(f.perTripTotal, 0)} 元。`,
          `车队年综合支出约 ${money(f.annualTotalSpend, 2)} 万元，单车月均约 ${money(f.perVehicleMonthlyTotal, 2)} 万元。`,
          d.unmet > 0
            ? `注意：日需求 ${numberText(d.dailyDemand, 0)} 度，当前最多交付 ${numberText(d.dailyCapacity, 0)} 度，缺口 ${numberText(d.unmet, 0)} 度/日。`
            : `当前日交付上限 ${numberText(d.dailyCapacity, 0)} 度，可以覆盖计划需求。`,
        ].join('\n')
      }
      if (state.view === 'owner') {
        const o = d.owner
        return [
          `【业主合作口径】`,
          `固定租金方案：${money(o.fixedRent, 2)} 万元/年，${numberText(o.leaseYears, 0)} 年累计 ${money(o.leaseFixed, 2)} 万元。`,
          `按当前实际交付和 ${money(d.fee, 2)} 元/度服务费，年服务费流水约 ${money(o.serviceRevenue, 2)} 万元；每 1% 流水分成约 ${money(o.perOnePercent, 2)} 万元/年。`,
          `若按 ${numberText(o.sharePct, 1)}% 分成，首年约 ${money(o.shareIncome, 2)} 万元，比固定租金 ${signed(o.difference, 2)} 万元；${numberText(o.leaseYears, 0)} 年累计 ${money(o.leaseShare, 2)} 万元。`,
          `对投资方而言，分成替代固定租金后基准回收期约 ${o.investorPayback == null ? '无法回收' : numberText(o.investorPayback, 2) + ' 年'}。`,
        ].join('\n')
      }
      return [
        `【投资方沟通口径】`,
        `一期投入约 ${money(d.capex, 2)} 万元，年固定费用 ${money(d.annualFixed, 2)} 万元。`,
        `计划 ${numberText(d.trips, 0)} 车次/日 × ${numberText(d.unit, 0)} 度，服务费 ${money(d.fee, 2)} 元/度，度电变动成本 ${money(d.variable, 2)} 元；按实际可交付 ${numberText(d.delivered, 0)} 度/日、${numberText(d.days, 0)} 天/年，年 EBITDA 约 ${money(d.annualEbitda, 2)} 万元。`,
        d.paybackYears == null
          ? '当前现金流为负，暂无法静态回收。'
          : `静态回收期约 ${numberText(d.paybackYears, 2)} 年，按 ${E.dateText(d.raw.opDate)} 投运预计 ${E.dateText(d.paybackDate)} 回本。`,
        d.requiredTrips == null
          ? '度电贡献为负，无法反推目标车流。'
          : `按 ${numberText(d.targetYears, 1)} 年目标，需要约 ${numberText(d.requiredTrips, 0)} 车次/日，折合绑定 ${numberText(d.requiredVehicles, 0)} 辆车；${d.targetFeasible ? '当前产能可覆盖。' : '已超过当前日交付上限。'}`,
        `经营平衡底线约 ${d.breakEvenTrips == null ? '无法达到' : numberText(d.breakEvenTrips, 0) + ' 车次/日'}；车流不变时服务费至少约 ${d.requiredFee == null ? '无法计算' : d.requiredFee.toFixed(3) + ' 元/度'}。`,
        '以上为稳态快算，未计税费、融资、折旧、爬坡和设备更新。',
      ].join('\n')
    }

    async function copyConclusion() {
      if (!result) return
      const text = copyText(result)
      try {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text)
        else throw Error()
      } catch {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        area.remove()
      }
      if (typeof notify === 'function') notify('已复制当前沟通口径，可直接粘贴到微信或会议纪要')
    }

    function renderResult() {
      if (!shell.isConnected) return
      renderAudience()
      const failed = E.issue(state)
      showError(failed)
      const body = shell.querySelector('#qsResultBody')
      if (failed) {
        result = null
        body.innerHTML = `<div class="qsEmptyResult"><span>${glyph('info')}</span><h3>还差一个数字</h3><p>${esc(failed)}</p><small>修正左侧标红的输入项后，结果会自动恢复。</small></div>`
        updateSummaries(null)
        return
      }
      result = E.calculate(state)
      result.raw = { ...state, view: undefined, presets: undefined }
      updateSummaries(result)
      const html =
        state.view === 'fleet'
          ? fleetHtml(result)
          : state.view === 'owner'
            ? ownerHtml(result)
            : investorHtml(result)
      body.innerHTML = `<div class="qsResultTop"><div><small>LIVE RESULT</small><b>${{ investor: '投资方视角', fleet: '车队视角', owner: '业主视角' }[state.view]}</b></div><button type="button" class="qsCopy" data-qcopy>${glyph('copy')}复制沟通口径</button></div>${html}`
    }

    function syncInputs() {
      shell.querySelectorAll('[data-qfield]').forEach((input) => {
        input.value = state[input.dataset.qfield] ?? ''
      })
      shell.querySelectorAll('[data-qpreset]').forEach((button) => {
        button.classList.toggle('on', button.dataset.qpreset === state.preset)
      })
    }

    function recompute(delay = 0) {
      clearTimeout(timer)
      timer = setTimeout(() => {
        renderResult()
        persist()
      }, delay)
    }

    shell.innerHTML = shellHtml()
    renderPresets()
    renderResult()

    shell.addEventListener('input', (event) => {
      const input = event.target.closest('[data-qfield]')
      if (!input) return
      state[input.dataset.qfield] = input.value
      state.preset = 'custom'
      shell.querySelectorAll('[data-qpreset]').forEach((b) => b.classList.remove('on'))
      recompute(80)
    })
    shell.addEventListener('click', (event) => {
      const preset = event.target.closest('[data-qpreset]')
      if (preset) {
        const chosen = state.presets[preset.dataset.qpreset]
        if (!chosen) return
        state = {
          ...state,
          ...chosen,
          view: state.view,
          opDate: state.opDate,
        }
        syncInputs()
        renderResult()
        persist()
        return
      }
      const role = event.target.closest('[data-qrole]')
      if (role) {
        state.view = role.dataset.qrole
        renderResult()
        persist()
        return
      }
      const share = event.target.closest('[data-qshare]')
      if (share) {
        state.sharePct = Number(share.dataset.qshare)
        renderResult()
        persist()
        return
      }
      const lease = event.target.closest('[data-qlease]')
      if (lease) {
        state.leaseYears = Number(lease.dataset.qlease)
        renderResult()
        persist()
        return
      }
      if (event.target.closest('[data-qreset]')) {
        const view = state.view
        const opDate = state.opDate
        state = { ...E.defaults(new Date()), view, opDate, presets: E.presets(new Date()) }
        syncInputs()
        renderResult()
        persist()
        return
      }
      if (event.target.closest('[data-qcopy]')) {
        copyConclusion()
        return
      }
      if (event.target.closest('[data-qdetailed]')) options.onDetailed?.()
    })
  }

  return { mount }
})()
