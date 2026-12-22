// The workbook is data only. Never evaluate imported formulas or use cached KPI/scenario cells.
const finance = (() => {
  const { fields, compute, DEFAULT } = financeModel
  const modes = { 免收: 'none', 全额征收: 'full', 指定年起征: 'from_year' }
  const sample = Object.fromEntries(
    fields.map(([code, , , , , v]) => [code, v]),
  )
  const key = 'finance-v1-inputs'
  const textOf = (node) =>
    Array.from(
      node?.getElementsByTagNameNS('*', 't') || [],
      (t) => t.textContent,
    ).join('')
  async function importModel(file) {
    if (
      !file ||
      file.size > 8 * 1024 * 1024 ||
      !file.name.toLowerCase().endsWith('.xlsx')
    )
      throw Error('请选择 8 MB 以内的 v1.0 模型 .xlsx 文件。')
    const zip = await JSZip.loadAsync(file)
    const wb = 'xl/workbook.xml'
    if (!zip.file(wb)) throw Error('无法识别 Excel 工作簿。')
    const book = await readXML(zip.file(wb))
    const sheets = [...book.getElementsByTagNameNS('*', 'sheet')]
    const sheet = sheets.find((el) => el.getAttribute('name') === '参数输入')
    if (!sheet || !sheets.some((el) => el.getAttribute('name') === '回报指标'))
      throw Error('仅支持包含“参数输入”和“回报指标”的充电桩投资测算模型。')
    const path = (await relations(zip, wb)).get(
      sheet.getAttributeNS(relNS, 'id'),
    )
    if (!path?.startsWith('xl/worksheets/')) throw Error('找不到参数输入表。')
    const xml = await readXML(zip.file(path))
    const strings = zip.file('xl/sharedStrings.xml')
    const shared = strings
      ? [...(await readXML(strings)).getElementsByTagNameNS('*', 'si')].map(
          textOf,
        )
      : []
    const cols = new Map()
    for (const cell of xml.getElementsByTagNameNS('*', 'c')) {
      const id = cell.getAttribute('r') || ''
      if (!/^[AD]\d+$/.test(id)) continue
      const type = cell.getAttribute('t'),
        v = cell.getElementsByTagNameNS('*', 'v')[0]?.textContent
      const value =
        type === 's'
          ? shared[Number(v)]
          : type === 'inlineStr'
            ? textOf(cell)
            : v
      cols.set(id, {
        value,
        invalid: type === 'e' || !!cell.getElementsByTagNameNS('*', 'f').length,
      })
    }
    const data = {}
    for (const [code, , , label, , base] of fields) {
      const rows = [...cols].filter(
        ([id, c]) => id[0] === 'A' && c.value === code && !c.invalid,
      )
      if (rows.length !== 1)
        throw Error('模型字段缺失或重复：' + label + '（' + code + '）')
      const addr = 'D' + rows[0][0].slice(1)
      const cell = cols.get(addr),
        s = cell?.value?.trim()
      if (cell?.invalid || !s)
        throw Error(
          '请在参数输入 ' +
            addr +
            ' 填写“' +
            label +
            '”的原始值，不支持公式或空值。',
        )
      data[code] = typeof base === 'number' ? Number(s) : s
    }
    calculate(data)
    return { data, source: file.name }
  }
  function calculate(data) {
    const p = structuredClone(DEFAULT)
    for (const [code, group, k, label, , base] of fields) {
      const value = data[code]
      if (
        typeof base === 'number' &&
        (!Number.isFinite(value) || Math.abs(value) > 1e10)
      )
        throw Error('请核对' + label)
      if (
        typeof base === 'number' &&
        value < 0 &&
        !/^(?:R_fee_g|R_p_growth|B_growth|O_g_)/.test(code)
      )
        throw Error(label + '不能为负数')
      if (
        typeof base === 'string' &&
        (typeof value !== 'string' || !value.trim())
      )
        throw Error('请填写' + label)
      if (group === 'levels' && ![1, 2, 3].includes(value))
        throw Error(label + '应为 1、2 或 3')
      if (
        /^(?:P_start_year|P_years|B_start|F_term|F_grace|R_days|L_spaces|L_loops|C_host_qty|C_term_qty|C_life_.+)$/.test(
          code,
        ) &&
        !Number.isInteger(value)
      )
        throw Error(label + '应为整数')
      if (
        /^(?:R_loss_|C_salv|C_conting|C_rep_|F_debt|F_tax|F_sur|R_.*_ratio|R_vat_|B_exempt)/.test(
          code,
        ) &&
        value > 1
      )
        throw Error(label + '不能超过 100%')
      if (/^(?:R_fee_g|R_p_growth|B_growth|O_g_)/.test(code) && value <= -1)
        throw Error(label + '必须大于 -100%')
      const branch = group ? p[group] : p
      branch[k] = value
    }
    if (!Object.hasOwn(modes, data.B_mode))
      throw Error('无法识别基本电费征收模式。')
    p.cap.mode = modes[data.B_mode]
    if (p.capex.trench === 0) p.capex.trench = null
    const { rev: r, fin: f, levels: l, layout: b, capex: c } = p
    // The workbook already contains the effective daily volume. Avoid adding the web demo's leads to it.
    Object.assign(r, { gSigned: r.trips, gSignedT: 1, gIntent: 0, gCold: 0 })
    if (p.name.length > 40) throw Error('项目名称请控制在 40 字以内。')
    if (
      !Number.isInteger(p.cap.start) ||
      p.cap.start < 1900 ||
      p.cap.start > 9999
    )
      throw Error('请核对基本电费起征年份。')
    if (
      p.years < 5 ||
      p.years > 30 ||
      p.startYear < 1900 ||
      p.startYear > 9999 ||
      p.lease <= 0
    )
      throw Error('请核对投运年、租期和测算期（5 至 30 年）。')
    if (
      r.days < 1 ||
      r.days > 366 ||
      !(c.capacityKw > 0 && b.loops > 0) ||
      Object.keys(c).some((k) => k.startsWith('life') && !c[k])
    )
      throw Error('请核对运营天数、容量、回路数和折旧年限。')
    if (
      l.finance === 3 &&
      f.debt > 0 &&
      (!f.term || f.grace + f.term > p.years)
    )
      throw Error('测算期需覆盖宽限期与全部还款年份。')
    if (Math.abs(r.peak + r.flat + r.valley - 1) > 1e-6)
      throw Error('峰、平、谷用电占比之和应为 100%。')
    if (Math.max(r.lossGrid, r.lossRect, r.lossDc) >= 1)
      throw Error('各环节损耗必须小于 100%。')
    const result = compute(p)
    const { m, rev, cf, cfe } = result
    if (
      !(m.capex > 0) ||
      !cf.every(Number.isFinite) ||
      !cfe.every(Number.isFinite) ||
      ![m.npv, m.revSteady, m.ebitdaSteady, m.occupy, m.unitCapex].every(
        Number.isFinite,
      )
    )
      throw Error('测算结果异常，请核对投资和经营参数。')
    if (r.kwhTrip <= 0 || l.revenue === 1) m.occupy = null
    if (!rev[3].qy) m.beFee = null
    return { p, ...result }
  }
  const fmt = (n, d = 2, suffix = '', missing = '不适用') =>
    Number.isFinite(n) ? n.toFixed(d) + suffix : missing
  const money = (n) => fmt(n, 2, ' 万元')
  const pct = (n) => fmt(n * 100, 2, '%')
  const irr = (n) => (Number.isFinite(n) ? pct(n) : '无有效解')
  const years = (n) => fmt(n, 2, ' 年', '期内未回收')

  const tiers = {
    quick: {
      name: '粗略版',
      for: '面谈口算',
      desc: '6 个数估算年结余和回本年限',
      count: 3,
    },
    standard: {
      name: '适中版',
      for: '方案沟通',
      desc: '投资、经营和电量变化对回报的影响',
      count: 5,
    },
    detail: {
      name: '详细版',
      for: '投资评审',
      desc: '现金流、融资、基本电费和风险检查',
      count: 11,
    },
  }
  const quickFields = [
    ['invest', '总投资', '万元'],
    ['trips', '日均充电车次', '次'],
    ['unit', '单次补电', '度'],
    ['days', '年运营天数', '天'],
    ['margin', '每度净贡献', '元'],
    ['fixed', '年固定支出', '万元'],
  ]
  const oralExample = () => ({
    invest: 300,
    trips: 40,
    unit: 250,
    days: 360,
    margin: 0.3,
    fixed: 48,
  })
  const short = (v, n = 2) =>
    v !== 0 && Math.abs(v) < 0.5 * 10 ** -n
      ? v.toPrecision(2)
      : Number(v.toFixed(n)).toString()
  function fromModel(data) {
    const { p, m, rev, op } = calculate(data)
    const annual = rev[3].qy
    const volume = p.rev.kwhTrip * p.rev.days
    const variable =
      p.levels.opex === 1
        ? op[3].total
        : p.levels.opex === 3
          ? op[3].plat + op[3].mgmt
          : 0
    return {
      invest: +m.capex.toFixed(2),
      trips: volume ? +((annual * 10000) / volume).toFixed(3) : null,
      unit: p.rev.kwhTrip,
      days: p.rev.days,
      margin: annual
        ? +((rev[3].gross + rev[3].ccEx - variable) / annual).toFixed(5)
        : null,
      fixed: +(op[3].total - variable + rev[3].ccEx).toFixed(2),
    }
  }
  function quickView(state) {
    const q = state.quick || fromModel(state.data)
    const name = state.quickName ?? state.data.P_name
    if (!name?.trim() || name.length > 40)
      throw Error('请填写 40 字以内的项目名称。')
    for (const [id, label] of quickFields) {
      if (!Number.isFinite(q[id]) || Math.abs(q[id]) > 1e7)
        throw Error('请核对' + label)
      if (q[id] < 0 && id !== 'margin') throw Error(label + '不能为负数。')
    }
    const { invest, trips, unit, days, margin, fixed } = q
    if (!invest || !unit || !Number.isInteger(days) || days < 1 || days > 366)
      throw Error('投资和单次补电量须大于零，年运营天数须为 1 至 366 的整数。')
    const annual = (trips * unit * days) / 10000
    const surplus = +(annual * margin - fixed).toFixed(9)
    const period = (v) => (v > 1e-9 ? short(invest / v, 1) + ' 年' : '无法回本')
    const threshold =
      margin > 0
        ? Math.max(
            0,
            Math.ceil((fixed * 10000) / (unit * days * margin) - 1e-10),
          )
        : null
    const thresholdText =
      threshold == null
        ? '每度净贡献不为正，增加车次也不能带来正结余。'
        : '每天至少 ' + threshold + ' 车次可覆盖固定支出。'
    const rule =
      '每度净贡献已扣电价差损失、线损及平台等变动成本。年固定支出含租金、人工、运维及基本电费。'
    const limit =
      '按稳定年口算，未计爬坡、税费、融资和设备更新，未校验容量上限。'
    const lines = [
      `年售电量　${trips} 车次/天 × ${unit} 度/次 × ${days} 天 ≈ ${short(annual, 3)} 万度`,
      `年经营结余　${short(annual, 3)} 万度 × ${margin} 元/度 − ${fixed} 万元 ≈ ${short(surplus, 2)} 万元`,
      surplus > 0
        ? `回本年限　${invest} 万元 ÷ ${short(surplus, 2)} 万元/年 ≈ ${period(surplus)}`
        : '年结余不为正，靠当前经营无法回本。',
    ]
    const impact = [
      ['每天多 10 车次', ((10 * unit * days) / 10000) * margin],
      ['每度贡献多 5 分', annual * 0.05],
      ['年支出多 10 万', -10],
    ]

    const stats = [
      ['年售电量', short(annual, 3) + ' 万度'],
      ['年经营结余', short(surplus, 2) + ' 万元'],
      ['粗算回本', period(surplus)],
      ['日保本车次', threshold == null ? '无法覆盖' : threshold + ' 次'],
    ]
    const pages = [
      page(
        'cover',
        name,
        '财务测算 · 粗略版',
        '面谈口算' +
          ((state.demo || state.oralSample) && !state.manual
            ? ' · 示例参数'
            : ''),
      ),
      page('list', '一年能剩多少，多久能回本？', ...lines),
      page(
        'compare',
        '车次、度电贡献和固定支出怎么影响回本？',
        '只改一项',
        '年结余变化',
        '粗算回本',
        ...impact.flatMap(([title, delta]) => [
          title,
          (delta > 0 ? '+' : '') + short(delta) + ' 万元',
          period(surplus + delta),
        ]),
      ),
    ]
    const note =
      ((state.demo || state.oralSample) && !state.manual
        ? '口算示例，非实际项目。'
        : '') +
      name +
      ' · ' +
      (state.manual
        ? '现场手填'
        : state.oralSample
          ? '口算示例'
          : state.source) +
      (state.quickEdited ? '（已调整）' : '') +
      '。' +
      rule +
      limit +
      thresholdText
    for (const [i, s] of pages.entries()) {
      s.notes = note + ' ' + lines.join('。')
      if (i)
        s.financeLabel =
          ((state.demo || state.oralSample) && !state.manual ? '示例 · ' : '') +
          '粗略版 · ' +
          name.slice(0, 14) +
          ' · ' +
          (i === 1 ? thresholdText : '其他条件不变，未校验功率上限。')
      if (s.v.some((v, k) => v.length > fieldMax(s.kind, k)))
        throw Error('数值过长，请核对输入单位。')
    }
    return {
      pages: pages.map((p) => ({ ...p, scene: REPORT_LAYOUT })),
      stats,
      ratings: [],
      issues: [],
      note,
      headline: stats.slice(0, 3),
      hint: thresholdText + limit,
      rule,
      lines,
      result: { annual, surplus, threshold },
    }
  }
  function volumePage(p) {
    const cases = [
      ['减少 20%', 0.8],
      ['基准', 1],
      ['增加 20%', 1.2],
    ]
    return page(
      'compare',
      '售电量变化对项目回报的影响',
      '售电量',
      '项目 IRR',
      '静态回收期',
      ...cases.flatMap(([name, factor]) => {
        const q = structuredClone(p)
        if (q.levels.revenue === 1) q.rev.annualKwh *= factor
        else {
          q.rev.trips *= factor
          q.rev.gSigned = q.rev.trips
        }
        const v = compute(q).m
        return [name, irr(v.irr), years(v.payback)]
      }),
    )
  }
  function financialPages(result, base, tier) {
    const { p, m, rev, cf, cum } = result
    const [cover, summary, payback, operations, debt, policy, risk, site] = base
    const basic = p.levels.revenue === 1
    const context = page(
      'metrics',
      '车流与售电假设',
      basic ? '年售电量' : '日均充电车次',
      basic ? fmt(p.rev.annualKwh, 2, ' 万度') : short(p.rev.trips) + ' 次',
      basic ? '年运营天数' : '单次补电',
      basic ? p.rev.days + ' 天' : short(p.rev.kwhTrip) + ' 度',
      '第 3 年服务费',
      fmt(rev[3].fee, 3, ' 元/度'),
      '装机 ' +
        short(p.capex.capacityKw) +
        ' kW，每年运营 ' +
        p.rev.days +
        ' 天。前两年达产率分别为 ' +
        pct(p.rev.ramp1) +
        '、' +
        pct(p.rev.ramp2) +
        '，第 3 年预计售电 ' +
        fmt(rev[3].qy, 2, ' 万度') +
        '。',
    )
    const volume = volumePage(p)
    if (tier === 'standard') {
      const overview = page(
        'metrics',
        '投资规模与回本年限',
        '总投资',
        money(m.capex),
        '项目 IRR',
        irr(m.irr),
        '静态回收期',
        years(m.payback),
        p.years +
          ' 年测算期内，按 ' +
          pct(p.wacc) +
          ' 折现，项目净现值为 ' +
          money(m.npv) +
          '。' +
          (m.debt
            ? '含贷款，权益 IRR 为 ' + irr(m.eqIrr) + '。'
            : '未计入贷款。'),
      )
      return [cover, overview, context, operations, volume]
    }
    const flows = page(
      'compare',
      '项目净现金流与累计回收',
      '投运时点',
      '当年净额（万）',
      '累计净额（万）',
      ...[1, 3, p.years].flatMap((j) => [
        '第 ' + j + ' 年',
        fmt(cf[j]),
        fmt(cum[j]),
      ]),
    )
    flows.notes =
      '累计净额包含期初投资。各年项目净现金流（万元）' +
      cf.map((v, j) => '第 ' + j + ' 年 ' + fmt(v)).join('，') +
      '。'
    return [
      cover,
      summary,
      payback,
      context,
      operations,
      flows,
      debt,
      volume,
      policy,
      risk,
      site,
    ]
  }

  function snapshot(state) {
    const tier = state.tier || 'detail'
    if (tier === 'quick') return quickView(state)
    const { data, source } = state
    const result = calculate(data),
      { p, m, rev, op } = result
    const { cap, levels } = p
    const mode =
      data.B_mode === '指定年起征' ? cap.start + ' 年起征' : data.B_mode
    const policy = '基本电费' + mode
    const label = p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name
    const note =
      (state.demo ? '示例参数，非实际项目。' : '') +
      p.name +
      '｜' +
      source +
      (state.edited ? '（已调整）' : '') +
      '。按交互测算 v1.0 重算，参数档位（投资、收益、成本、财务）' +
      Object.values(levels).join('/') +
      '。' +
      p.startYear +
      ' 年投运，测算期 ' +
      p.years +
      ' 年，折现率 ' +
      pct(p.wacc) +
      '，' +
      policy +
      '。单价含税，经营数据不含税。'
    const ratings = m.checks.map(({ k, v, ok, f }, i) => {
      const na = (i === 2 && m.dscrMin == null) || (i === 3 && m.occupy == null)
      const value = na
        ? '不适用'
        : i === 1
          ? irr(v)
          : i === 0
            ? years(v)
            : i === 3
              ? pct(v)
              : f(v)
      return { k, value, flag: na ? '不适用' : ok ? '通过' : '未通过' }
    })
    const issues = ratings.filter((x) => x.flag === '未通过')
    const stats = [
      ['总投资', money(m.capex)],
      ['项目 IRR', irr(m.irr)],
      ['权益 IRR', irr(m.eqIrr)],
      ['静态回收期', years(m.payback)],
      ['动态回收期', years(m.dynPayback)],
      ['净现值', money(m.npv)],
      ['第 3 年 EBITDA', money(m.ebitdaSteady)],
      ['保本服务费', fmt(m.beFee, 3, ' 元/度')],
      ['最低 DSCR', fmt(m.dscrMin, 2, ' 倍')],
      ['平均 DSCR', fmt(m.dscrAvg, 2, ' 倍')],
      ['投资倍数 MOIC', fmt(m.moic, 2, ' 倍')],
      ['单位投资', fmt(m.unitCapex, 2, ' 元/kW')],
      ['高峰枪时占用率', Number.isFinite(m.occupy) ? pct(m.occupy) : '不适用'],
    ]
    const metrics = (title, ids, conclusion) =>
      page('metrics', title, ...ids.flatMap((i) => stats[i]), conclusion)
    const checkPage = (title, start) =>
      page(
        'compare',
        title,
        '检查项',
        '测算值',
        '模型判定',
        ...ratings
          .slice(start, start + 3)
          .flatMap((x) => [x.k, x.value, x.flag]),
      )
    const scenarios = [
      ['免收', 'none'],
      [cap.start + ' 年起征', 'from_year'],
      ['投运即征收', 'full'],
    ].flatMap(([name, mode]) => {
      const alt = compute({ ...p, cap: { ...cap, mode } }).m
      return [name, irr(alt.irr), years(alt.payback)]
    })
    const base = [
      page(
        'cover',
        p.name,
        '财务测算 · ' + tiers[tier].name + ' · ' + p.years + ' 年现金流',
        state.demo ? '参数示例 · 仅供演示' : '财务模型 v1.0 · 内部测算',
      ),
      metrics(
        '项目投资与回报',
        [0, 1, 2],
        policy +
          '。' +
          (m.payback === null
            ? '测算期内未回收投资'
            : '静态回收期 ' + years(m.payback)) +
          '，按 ' +
          pct(p.wacc) +
          ' 折现，净现值为 ' +
          money(m.npv) +
          '。',
      ),
      metrics(
        '现金流回收与净现值',
        [3, 4, 5],
        p.startYear +
          ' 年投运，测算 ' +
          p.years +
          ' 年。折现率 ' +
          pct(p.wacc) +
          '，租期 ' +
          p.lease +
          ' 年，投资倍数 ' +
          fmt(m.moic, 2, ' 倍') +
          '。',
      ),
      page(
        'metrics',
        '投运第 3 年的经营测算',
        '售电量',
        fmt(rev[3].qy, 2, ' 万度'),
        '不含税收入',
        money(m.revSteady),
        'EBITDA',
        money(m.ebitdaSteady),
        '毛利 ' +
          money(rev[3].gross) +
          '，运营成本 ' +
          money(op[3].total) +
          '。含税服务费 ' +
          fmt(rev[3].fee, 3, ' 元/度') +
          '，模型保本服务费 ' +
          fmt(m.beFee, 3, ' 元/度') +
          '。',
      ),
      metrics(
        '建设投入与偿债能力',
        [11, 8, 9],
        '装机 ' +
          p.capex.capacityKw +
          ' kW，建设期利息 ' +
          money(m.idc) +
          '。' +
          (m.debt > 0
            ? '借款 ' +
              money(m.debt) +
              '，年利率 ' +
              pct(p.fin.rate) +
              '，还款期 ' +
              p.fin.term +
              ' 年。'
            : '未计入贷款，偿债覆盖率不适用。'),
      ),
      page(
        'compare',
        '基本电费对投资回报的影响',
        '征收方式',
        '项目 IRR',
        '静态回收期',
        ...scenarios,
      ),
      checkPage('回收期、收益率与偿债检查', 0),
      checkPage('场站容量与租期检查', 3),
    ]
    const pages = financialPages(result, base, tier)
    for (const [i, slide] of pages.entries()) {
      const isPolicy = slide === base[5]
      const variation = slide.v[0] === '售电量变化对项目回报的影响'
      slide.notes =
        note +
        (slide.notes || '') +
        (variation
          ? '售电量分别变化 20%，其他输入保持不变，未核验场站交付上限。'
          : '') +
        (isPolicy
          ? ' 基本电费对比按 ' +
            cap.rate +
            ' 元/kVA·月、' +
            cap.billable +
            ' kVA 和 ' +
            pct(cap.exempt) +
            ' 减免比例，其他参数不变。'
          : '')
      if (i > 0)
        slide.financeLabel =
          (state.demo ? '示例 · ' : '') +
          label +
          ' · ' +
          tiers[tier].name +
          ' · ' +
          (isPolicy ? '基本电费情景对比' : policy)
      if (slide.v.some((s, k) => s.length > fieldMax(slide.kind, k)))
        throw Error('数值或名称过长，请检查项目参数和单位。')
    }
    return {
      pages: pages.map((p) => ({ ...p, scene: REPORT_LAYOUT })),
      stats,
      ratings,
      issues,
      mode,
      note,
      result,
      headline: [stats[0], stats[1], stats[3]],
    }
  }

  function open(ctx = {}, request = '') {
    const inserting = !!ctx.apply
    const example = () => ({
      source: 'v1.0 示例参数',
      demo: true,
      data: { ...sample },
    })
    let state = example(),
      view,
      loading = false
    try {
      const saved = ctx.modelInputs || JSON.parse(solarStore.getItem(key))
      if (saved?.data) {
        snapshot(saved)
        state = structuredClone(saved)
      }
    } catch {}
    const requestedTier = /口算|粗略版/.test(request)
      ? 'quick'
      : /适中版/.test(request)
        ? 'standard'
        : /详细版/.test(request)
          ? 'detail'
          : null
    const requestedPage = /基本电费|容量费/.test(request)
      ? 8
      : /现金流/.test(request)
        ? 5
        : /运营|经营|保本|EBITDA/i.test(request)
          ? 4
          : /偿债|DSCR/i.test(request)
            ? 6
            : /回收期|净现值|NPV/i.test(request)
              ? 2
              : /红线|检查/.test(request)
                ? 9
                : /敏感性|售电量变化/.test(request)
                  ? 7
                  : 1
    let tier =
      ctx.tier || requestedTier || (request ? 'detail' : state.tier) || 'detail'
    let selected =
      tier === 'detail'
        ? requestedPage
        : tier === 'standard'
          ? { 3: 2, 4: 3, 7: 4 }[requestedPage] || 1
          : /变化|因素/.test(request)
            ? 2
            : 1
    let at = inserting ? ctx.current + 1 : 0
    if (request && inserting)
      at = chatRequest(request, ctx.pages.length, ctx.current, ctx.current).at
    const mainKeys = [
      'P_name',
      'P_start_year',
      'P_years',
      'P_wacc',
      'P_lease',
      'L_rev',
      'R_trips',
      'R_kwh_trip',
      'R_days',
      'R_annual',
      'R_fee',
      'B_mode',
      'B_start',
      'B_rate',
      'B_billable',
    ]
    modal(
      ctx.recalc
        ? '联动重算 · ' + tiers[tier].name
        : inserting
          ? '引用财务测算结论'
          : '财务测算模板',
      `<div class="financeTabs">${Object.entries(tiers)
        .map(
          ([id, t]) =>
            `<button data-tier="${id}"><b>${t.name}</b> ${t.for} · ${t.count} 页</button>`,
        )
        .join(
          '',
        )}</div><div class="financeSources"><button id="loadFinance" class="secondary">导入测算 Excel</button><input hidden id="financeFile" type="file" accept=".xlsx"><button id="sampleFinance">载入示例</button><button id="blankQuick" hidden>清空口算</button><span id="financeSource"></span></div>
 <div class="financeGrid"><div><div class="financeCaption">项目参数 <small>改动后自动重算</small></div><div id="financeInputs"></div></div>
 <div class="financeReview"><div class="financeCaption">结论预览<select id="financePage" aria-label="结论页"></select></div>
 <div id="financeSlide"></div><div id="financeNumbers"></div><div id="oralRule"></div>
 <details><summary>全部指标与红线判定</summary><div id="financeDetails"></div></details>
 <p id="financeHint"></p></div></div>
 <div id="financeError" role="alert"></div>
 <div class="financeFoot"><small>仅在本机重算 · 插入后可联动重算</small>
 ${inserting ? `<select id="financeAt" aria-label="插入位置">${ctx.pages.map((p, i) => `<option value="${i + 1}">第 ${i + 1} 页后</option>`).join('')}</select>` : '<button id="downloadFinance" class="secondary">下载 PPTX</button>'}
 <button class="primary" id="useFinance">${inserting ? '插入此页' : '生成 8 页投资方案'}</button></div>`,
    )
    const dialog = $('dialog')
    dialog.classList.remove('chatDialog')
    dialog.classList.add('financeDialog')
    dialog.onclose = () => {
      dialog.classList.remove('financeDialog')
      dialog.onclose = null
    }
    if (ctx.recalc) {
      for (const selector of [
        '.financeTabs',
        '.financeSources',
        '#downloadFinance',
      ])
        dialog.querySelector(selector).hidden = true
      dialog.querySelector('.financeFoot small').textContent =
        '先预览变化，确认后更新同一模型的所有页面。'
    }
    const box = $('#financeInputs'),
      err = $('#financeError'),
      use = $('#useFinance'),
      down = $('#downloadFinance'),
      picker = $('#financePage')
    const setBusy = (b) => {
      loading = b
      if (!box.isConnected) return
      for (const el of dialog.querySelectorAll('button,select,input'))
        el.disabled = b
      use.disabled = b || !view
      if (down) down.disabled = use.disabled
    }
    const row = (code) => {
      const [, group, , label, unit, base] = fields.find((f) => f[0] === code)
      const options =
        code === 'B_mode'
          ? Object.keys(modes)
          : group === 'levels'
            ? [1, 2, 3]
            : code === 'C_rep_on'
              ? [0, 1]
              : null
      const value =
        tier === 'quick' && code === 'P_name'
          ? (state.quickName ?? state.data.P_name)
          : state.data[code]
      const control = options
        ? `<select data-param="${code}">${options.map((o) => `<option ${o === value ? 'selected' : ''} value="${o}">${group === 'levels' ? ['', '简化', '标准', '详细'][o] : o}</option>`).join('')}</select>`
        : `<input data-param="${code}" type="${typeof base === 'number' ? 'number' : 'text'}" step="any" value="${esc(unit === '%' ? Number((value * 100).toFixed(10)) : value)}">`
      return `<label class="${code === 'P_name' ? 'spanBoth' : ''}">${esc(label)}${unit ? '（' + esc(unit) + '）' : ''}${control}</label>`
    }
    function renderForm() {
      state.tier = tier
      const rough = tier === 'quick'
      const active = tiers[tier]
      use.textContent = ctx.recalc
        ? '预览联动修改'
        : inserting
          ? '插入此页'
          : '生成 ' + active.count + ' 页' + active.name
      $('#blankQuick').hidden = !rough
      $('#sampleFinance').textContent = rough ? '口算示例' : '载入示例'
      $('#financeDetails').parentElement.hidden = rough
      $('#financeDetails').parentElement.open = false
      for (const btn of dialog.querySelectorAll('[data-tier]'))
        btn.setAttribute('aria-pressed', btn.dataset.tier === tier)
      if (rough) {
        if (!state.quick) {
          if (!state.edited && state.source === 'v1.0 示例参数') {
            state.quick = oralExample()
            state.oralSample = true
            state.quickName = '重卡充电站面谈示例'
          } else state.quick = fromModel(state.data)
        }
        box.innerHTML =
          '<div class="financeFields">' +
          row('P_name') +
          quickFields
            .map(
              ([id, label, unit]) =>
                '<label>' +
                label +
                '（' +
                unit +
                '）<input type="number" step="any" data-oral="' +
                id +
                '" value="' +
                (Number.isFinite(state.quick[id]) ? state.quick[id] : '') +
                '"></label>',
            )
            .join('') +
          '</div><p class="oralHelp">每度净贡献要扣除损耗、平台费等变动成本。固定支出包括租金、人工、运维和基本电费。口算数值仅用于粗略版。</p>'
      } else {
        const listed =
          tier === 'standard'
            ? [
                'P_name',
                'R_trips',
                'R_kwh_trip',
                'R_annual',
                'R_days',
                'R_fee',
                'P_years',
                'P_wacc',
                'B_mode',
                'B_start',
                'B_rate',
                'B_billable',
              ]
            : mainKeys
        const extra = fields.map((f) => f[0]).filter((k) => !listed.includes(k))
        box.innerHTML =
          '<div class="financeFields">' +
          listed.map(row).join('') +
          '</div><details><summary>更多参数 · 投资、损耗、成本与融资</summary><div class="financeFields">' +
          extra.map(row).join('') +
          '</div></details>'
      }
      box.scrollTop = 0
      dialog.querySelector('.financeReview').scrollTop = 0
      update()
    }
    for (const btn of dialog.querySelectorAll('[data-tier]'))
      btn.onclick = () => {
        if (loading || tier === btn.dataset.tier) return
        if (
          btn.dataset.tier === 'quick' &&
          !state.quick &&
          (!state.demo || state.edited)
        ) {
          try {
            state.quick = fromModel(state.data)
          } catch (e) {
            err.textContent = '请先修正参数再折算。' + e.message
            return
          }
        }
        tier = btn.dataset.tier
        selected = 1
        renderForm()
      }
    $('#blankQuick').onclick = () => {
      state.quick = Object.fromEntries(quickFields.map(([k]) => [k, null]))
      state.quickName = '未命名充电站'
      state.quickEdited = true
      state.manual = true
      renderForm()
    }
    function fail(message) {
      view = null
      use.disabled = true
      if (down) down.disabled = true
      err.textContent = message
      for (const id of [
        'financeSlide',
        'financeNumbers',
        'financeDetails',
        'financeHint',
        'oralRule',
      ])
        $('#' + id).replaceChildren()
    }
    function update() {
      err.textContent = ''
      $('#financeSource').textContent =
        tier === 'quick' && state.manual
          ? '手填口算'
          : tier === 'quick' && state.oralSample
            ? state.quickEdited
              ? '面谈口算示例 · 已调整'
              : '面谈口算示例 · 整数假设'
            : (tier === 'quick' ? '第 3 年折算 · ' : '') +
              state.source +
              (state.edited || (tier === 'quick' && state.quickEdited)
                ? ' · 已调整'
                : '') +
              (state.demo ? ' · 示例，非实际项目' : '')
      if (tier !== 'quick')
        for (const id of ['R_trips', 'R_kwh_trip', 'R_annual', 'B_start']) {
          box.querySelector('[data-param="' + id + '"]').parentNode.hidden =
            id === 'R_annual'
              ? state.data.L_rev !== 1
              : id === 'B_start'
                ? false
                : state.data.L_rev === 1
        }
      try {
        view = snapshot(state)
        const { pages, stats, ratings, issues } = view
        picker.innerHTML = pages
          .map((p, i) =>
            !i && inserting
              ? ''
              : `<option value="${i}" ${i === selected ? 'selected' : ''}>${i ? p.v[0] : '封面'}</option>`,
          )
          .join('')
        const temp = inserting ? ctx.pages.slice() : pages
        if (inserting) temp.splice(at, 0, pages[selected])
        $('#financeSlide').innerHTML = slide(
          {
            pages: temp,
            theme: inserting
              ? (ctx.pages[at - 1]?.theme ?? ctx.theme)
              : reportTheme,
            layoutFamily: inserting ? ctx.layoutFamily : REPORT_LAYOUT,
            layoutVersion: SOLAR_LAYOUT_VERSION,
          },
          inserting ? at : selected,
        )
        const grid = (rows) =>
          rows
            .map(
              ([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`,
            )
            .join('')
        $('#financeNumbers').innerHTML = grid(view.headline)
        $('#oralRule').textContent =
          tier === 'quick' && selected !== 1 ? view.lines.join('　') : ''
        $('#financeDetails').innerHTML =
          `<div class="financeAll">${grid(stats.slice(1).filter((_, i) => ![0, 2].includes(i)))}</div>${ratings.map(({ k, value, flag }) => `<div class="financeCheck"><span>${esc(k)}</span><span>${esc(value)}</span><b>${flag}</b></div>`).join('')}`
        const different =
          inserting && !ctx.pages[0].v.join(' ').includes(pages[0].v[0])
        $('#financeHint').textContent =
          (different ? '当前稿与模型项目名未匹配，请确认项目一致。' : '') +
          (issues.length
            ? issues.length +
              ' 项未通过：' +
              issues.map((r) => r.k).join('、') +
              '。'
            : '') +
          (tier === 'quick'
            ? view.hint
            : (state.quickEdited ? '口算调整未写入明细。' : '') +
              '按交互测算 v1.0 重算，仅使用参数，未读取自定义公式。' +
              (state.data.L_rev === 3 ? '日车次按已折算车次处理。' : '')) +
          (inserting
            ? '仅新增所选页，原稿其他页不会更新。'
            : '与单站初筛独立，参数不会互相覆盖。')
        $('#financeHint').classList.toggle(
          'attention',
          !!issues.length || !!different,
        )
        use.disabled = loading
        if (down) down.disabled = loading
      } catch (e) {
        fail(e.message)
      }
    }
    box.oninput = (e) => {
      if (e.target.dataset.oral) {
        state.quick[e.target.dataset.oral] =
          e.target.value === '' ? null : Number(e.target.value)
        state.quickEdited = true
        update()
        return
      }
      const code = e.target.dataset.param
      if (!code) return
      const [, , , , unit, base] = fields.find((f) => f[0] === code)
      const raw = e.target.value.trim()
      if (tier === 'quick' && code === 'P_name') {
        state.quickName = raw
        state.quickEdited = true
        update()
        return
      }
      state.data[code] =
        typeof base === 'number'
          ? raw === ''
            ? NaN
            : Number(raw) / (unit === '%' ? 100 : 1)
          : raw
      if (!state.quickEdited) {
        delete state.quick
        delete state.oralSample
        delete state.quickName
      }
      state.edited = true
      update()
    }
    picker.onchange = () => {
      selected = +picker.value
      update()
    }
    if (inserting) {
      $('#financeAt').value = at
      $('#financeAt').onchange = (e) => {
        at = +e.target.value
        update()
      }
    }
    $('#sampleFinance').onclick = () => {
      if (tier === 'quick') {
        state.quick = oralExample()
        state.quickName = '重卡充电站面谈示例'
        state.oralSample = true
        state.manual = false
        state.quickEdited = false
      } else state = example()
      selected = 1
      renderForm()
    }
    $('#loadFinance').onclick = () => $('#financeFile').click()
    $('#financeFile').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file || loading) return
      e.target.value = ''
      setBusy(true)
      try {
        const imported = await importModel(file)
        if (!box.isConnected || !dialog.open) return
        state = imported
        selected = 1
        state.demo = fields.every(
          ([id]) => id === 'P_name' || sample[id] === state.data[id],
        )
        renderForm()
      } catch (e) {
        if (box.isConnected) fail('导入失败，未引用该文件。' + e.message)
      } finally {
        setBusy(false)
      }
    }
    function remember() {
      try {
        solarStore.setItem(key, JSON.stringify(state))
      } catch {
        notify('本机未能保存本次参数')
      }
    }
    use.onclick = async () => {
      if (!view || loading) return
      if (ctx.recalc) {
        try {
          ctx.recalc(state)
        } catch (e) {
          err.textContent = e.message
        }
        return
      }
      setBusy(true)
      const created = [view.pages[selected]]
      try {
        if (inserting)
          await ctx.apply({
            at,
            created,
            binding: { state: structuredClone(state), index: selected },
            split: false,
            theme: ctx.pages[at - 1]?.theme ?? ctx.theme,
          })
        else
          edit({
            theme: reportTheme,
            layoutFamily: REPORT_LAYOUT,
            layoutVersion: SOLAR_LAYOUT_VERSION,
            pages: view.pages.map((p, index) => ({
              ...p,
              link: { group: 'main', index },
            })),
            modelInputs: structuredClone(state),
          })
        remember()
        dialog.close()
        if (inserting) notify('已插入财务结论，可撤销')
      } catch (e) {
        err.textContent = e.message
        setBusy(false)
      }
    }
    if (down)
      down.onclick = async () => {
        if (!view || loading) return
        setBusy(true)
        try {
          remember()
          await download({
            theme: reportTheme,
            layoutFamily: REPORT_LAYOUT,
            layoutVersion: SOLAR_LAYOUT_VERSION,
            pages: view.pages,
            exportName: view.pages[0].v[0] + '-财务测算' + tiers[tier].name,
          })
        } finally {
          setBusy(false)
        }
      }
    renderForm()
  }
  function templateEntry() {
    const cover = snapshot({
      tier: 'detail',
      source: 'v1.0 示例参数',
      demo: true,
      data: { ...sample },
    }).pages[0]
    const counts = Object.values(tiers)
      .map((item) => item.count)
      .join(' / ')
    return {
      template: 'finance',
      name: '财务测算',
      info: '粗略版 / 适中版 / 详细版',
      meta: '粗略版 / 适中版 / 详细版 · ' + counts + ' 页',
      theme: reportTheme,
      layoutFamily: REPORT_LAYOUT,
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages: [cover],
    }
  }
  return {
    open,
    calculate,
    importModel,
    snapshot,
    sample,
    tiers,
    quickFields,
    templateEntry,
  }
})()
