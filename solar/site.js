// Fixed site-assessment template distilled from four heavy-truck charging reports.
// All figures entered here are user supplied. Only transparent arithmetic is derived.
const siteTemplate = (() => {
  const groupDefs = [
    {
      id: 'project',
      name: '项目与结论',
      fields: [
        { key: 'project', label: '项目名称', type: 'text', max: 36, wide: true, demo: '示范物流园重卡充电站' },
        { key: 'owner', label: '汇报单位 / 汇报人', type: 'text', max: 18, demo: '重卡补能项目组' },
        { key: 'location', label: '地块位置', type: 'text', max: 34, wide: true, demo: '示范市临港片区 · 物流园北侧地块' },
        { key: 'scope', label: '评估范围与半径', type: 'text', max: 26, demo: '3 km 核心圈 / 10 km 扩展圈' },
        { key: 'dataSource', label: '数据来源', type: 'text', max: 26, demo: '高德地图充电神算 Agent（填报）' },
        { key: 'dataDate', label: '数据日期与版本', type: 'text', max: 26, demo: '演示日期 · 非真实项目数据' },
        { key: 'scale', label: '拟建规模', type: 'text', max: 28, demo: '一期 8 泊位 / 8 枪 × 240 kW' },
        { key: 'power', label: '电力条件', type: 'text', max: 28, demo: '可接入 1,800 kVA（以答复为准）' },
        { key: 'landArea', label: '用地面积', type: 'text', max: 18, demo: '约 4 亩 / 2,667 ㎡' },
        { key: 'landStatus', label: '用地性质与租期', type: 'text', max: 26, demo: '工业用地，租期及合规待核' },
        { key: 'thesis', label: '核心结论（一句话）', type: 'text', max: 26, wide: true, demo: '先验证新增订单，再决定是否分期建设' },
        {
          key: 'recommendation', label: '建议策略', type: 'select', demo: '有条件推进',
          options: ['有条件推进', '积极推进', '审慎观察', '暂缓推进'],
        },
        { key: 'topVerify', label: '首要核实事项', type: 'text', max: 14, demo: '车队订单与接电条件' },
        { key: 'locScore', label: '区位与交通评分', type: 'number', unit: '分（0–10）', min: 0, max: 10, step: 0.1, demo: 8.2 },
        { key: 'marketScore', label: '市场需求评分', type: 'number', unit: '分（0–10）', min: 0, max: 10, step: 0.1, demo: 6.1 },
        { key: 'compScore', label: '竞争环境评分', type: 'number', unit: '分（0–10，越高越有利）', min: 0, max: 10, step: 0.1, demo: 7.4 },
        { key: 'supportScore', label: '配套条件评分', type: 'number', unit: '分（0–10）', min: 0, max: 10, step: 0.1, demo: 7.2 },
      ],
    },
    {
      id: 'market',
      name: '区位与需求',
      fields: [
        { key: 'road', label: '路网与关键交通节点', type: 'textarea', max: 46, wide: true, demo: '紧邻货运主干道，3 km 内可达高速出入口与物流节点' },
        { key: 'cargo', label: '货源腹地与产业节点', type: 'textarea', max: 46, wide: true, demo: '周边物流园、产业园形成货源腹地，固定线路与换车计划待核' },
        { key: 'trafficLimit', label: '末端通行约束', type: 'textarea', max: 46, wide: true, demo: '末端支路需实测半挂车转弯、限高、限重及掉头空间' },
        { key: 'nevFlow', label: '新能源货车观测流量', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 6800 },
        { key: 'dieselFlow', label: '柴油货车观测流量（同口径）', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 18000 },
        { key: 'entries', label: '现有站日进站车次', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 325 },
        { key: 'avgStay', label: '平均停留时长', type: 'number', unit: '分钟', min: 0, max: 1440, step: 0.1, demo: 49.5 },
        { key: 'lowDemand', label: '保守情景需求', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 400 },
        { key: 'midDemand', label: '中性情景需求', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 520 },
        { key: 'highDemand', label: '乐观情景需求', type: 'number', unit: '辆次/日', min: 0, max: 1e8, step: 1, demo: 700 },
        { key: 'supplyStations', label: '同范围现有站点', type: 'number', unit: '座', min: 0, max: 100000, step: 1, demo: 3 },
        { key: 'supplyGuns', label: '同范围现有充电枪', type: 'number', unit: '把（含快 / 超 / 慢充）', min: 0, max: 1e6, step: 1, demo: 78 },
        { key: 'demandVerdict', label: '需求判断 / 口径提醒', type: 'textarea', max: 86, wide: true, demo: '观测车流有基础，但现有站利用率偏低，新增需求须由真实订单验证。' },
      ],
    },
    {
      id: 'competition',
      name: '竞争·价格·配套',
      fields: [
        { key: 'compVerdict', label: '竞争格局判断', type: 'textarea', max: 86, wide: true, demo: '供给存在结构性空档，但低利用率先于低供给，扩枪前先看订单。' },
        { key: 'elecPrice', label: '区域平均电费', type: 'number', unit: '元/度', min: 0, max: 100, step: 0.01, demo: 0.72 },
        { key: 'serviceFee', label: '区域平均服务费', type: 'number', unit: '元/度', min: 0, max: 100, step: 0.01, demo: 0.33 },
        { key: 'valleyPrice', label: '谷时综合价', type: 'number', unit: '元/度，电费＋服务费', min: 0, max: 100, step: 0.01, demo: 0.68 },
        { key: 'peakPrice', label: '峰时综合价', type: 'number', unit: '元/度，电费＋服务费', min: 0, max: 100, step: 0.01, demo: 1.58 },
        { key: 'priceNote', label: '定价判断', type: 'textarea', max: 58, wide: true, demo: '分时价差是引流工具，先核实平台扣点、电费结算与促销成本。' },
        { key: 'powerCondition', label: '电力接入条件', type: 'textarea', max: 54, wide: true, demo: '可接入容量与增容费用待供电方案确认，区分视在容量与直流输出。' },
        { key: 'landCondition', label: '土地与总平条件', type: 'textarea', max: 54, wide: true, demo: '用地性质、可租年限、红线与泊位布置需核，留出半挂车转弯和等候空间。' },
        { key: 'serviceCondition', label: '司机与运营配套', type: 'textarea', max: 54, wide: true, demo: '司机休息、餐饮、维修与停车条件待踏勘，关注夜间营业与进站可达性。' },
      ],
    },
    {
      id: 'investment',
      name: '建设与投资',
      fields: [
        { key: 'nameA', label: '方案 A 名称', type: 'text', max: 12, demo: '分期稳健' },
        { key: 'nameB', label: '方案 B 名称', type: 'text', max: 12, demo: '一次到位' },
        { key: 'scaleA', label: 'A · 建议规模', type: 'text', max: 34, demo: '首批 8 枪，按订单与容量分期扩容' },
        { key: 'scaleB', label: 'B · 建议规模', type: 'text', max: 34, demo: '一次建设 20 枪群充，统一规划配电' },
        { key: 'investA', label: 'A · 投入与配套', type: 'text', max: 34, demo: '首批投入较低，增容与固定费用另核' },
        { key: 'investB', label: 'B · 投入与配套', type: 'text', max: 34, demo: '设备投入更高，主机功率与单枪上限待定' },
        { key: 'fitA', label: 'A · 适用条件', type: 'text', max: 34, demo: '高峰排队或新增订单可先小规模验证' },
        { key: 'fitB', label: 'B · 适用条件', type: 'text', max: 34, demo: '已锁定长期订单，且电力、场地均落实' },
        { key: 'capex', label: '一期总投资', type: 'number', unit: '万元', min: 0, max: 1e9, step: 0.1, demo: 650 },
        { key: 'dailyKwh', label: '预计稳定日售电量', type: 'number', unit: '度/日', min: 0, max: 1e9, step: 100, demo: 30000 },
        { key: 'margin', label: '每度净贡献', type: 'number', unit: '元/度，扣变动成本后', min: 0, max: 100, step: 0.01, demo: 0.25 },
        { key: 'days', label: '年运营天数', type: 'number', unit: '天', min: 1, max: 366, step: 1, integer: true, demo: 365 },
        { key: 'fixedAnnual', label: '年固定支出', type: 'number', unit: '万元/年，含租金人工运维等', min: 0, max: 1e8, step: 1, demo: 150 },
        { key: 'targetYears', label: '目标静态回收期', type: 'number', unit: '年', min: 0.5, max: 30, step: 0.5, demo: 8 },
        { key: 'chargeKwh', label: '单次补电量', type: 'number', unit: '度/车次，用于门槛换算', min: 0.1, max: 10000, step: 10, demo: 200 },
      ],
    },
    {
      id: 'action',
      name: '风险与行动',
      fields: [
        { key: 'risk1', label: '需求风险 · 优先级与表现', type: 'text', max: 34, wide: true, demo: '高｜过路车流未转化为付费订单' },
        { key: 'riskAction1', label: '需求风险 · 核查与缓释', type: 'text', max: 34, wide: true, demo: '核车队台数、补能频次、实付电价与原去向' },
        { key: 'risk2', label: '竞争风险 · 优先级与表现', type: 'text', max: 34, wide: true, demo: '中｜同址或周边站点分流新增车辆' },
        { key: 'riskAction2', label: '竞争风险 · 核查与缓释', type: 'text', max: 34, wide: true, demo: '跟踪高峰排队、到站流失与竞品分时价格' },
        { key: 'risk3', label: '落地风险 · 优先级与表现', type: 'text', max: 34, wide: true, demo: '中｜接电、通行或用地条件未落实' },
        { key: 'riskAction3', label: '落地风险 · 核查与缓释', type: 'text', max: 34, wide: true, demo: '先取供电方案并实测半挂车进出场' },
        { key: 'phase1Title', label: '第一步 · 标题', type: 'text', max: 16, demo: '统一数据口径' },
        { key: 'phase1Body', label: '第一步 · 动作与交付物', type: 'textarea', max: 62, wide: true, demo: '核对站点、车流、价格的数据日期、范围与车型口径，列明缺失项。' },
        { key: 'phase2Title', label: '第二步 · 标题', type: 'text', max: 16, demo: '核实订单与现场' },
        { key: 'phase2Body', label: '第二步 · 动作与交付物', type: 'textarea', max: 62, wide: true, demo: '访谈车队并核验补能频次；实测重卡通行、转弯、接电容量与用地条件。' },
        { key: 'phase3Title', label: '第三步 · 标题', type: 'text', max: 16, demo: '复核再投决' },
        { key: 'phase3Body', label: '第三步 · 动作与交付物', type: 'textarea', max: 62, wide: true, demo: '以已核实订单与报价重算售电量、净贡献和回收期，再确定分期与规模。' },
        { key: 'closingTitle', label: '结束页 · 主标题', type: 'text', max: 18, demo: '先核实，再投资' },
        { key: 'closingAction', label: '结束页 · 下一步', type: 'text', max: 36, wide: true, demo: '用真实订单、可达通行与可报装容量校验方案' },
      ],
    },
  ]
  const fields = groupDefs.flatMap((g) => g.fields.map((f) => ({ ...f, group: g.id })))
  const byKey = Object.fromEntries(fields.map((f) => [f.key, f]))
  const storageKey = 'site-v1-inputs'
  const demoData = () => Object.fromEntries(fields.map((f) => [f.key, f.demo]))
  const blankData = () => Object.fromEntries(fields.map((f) => [f.key, f.type === 'number' ? null : '']))
  const clip = (s, n) => Array.from(String(s ?? '')).slice(0, n).join('')
  const fixed = (n, d = 1) => Number.isFinite(n) ? n.toFixed(d) : null
  const pretty = (n, d = 1) =>
    Number.isFinite(n) ? Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d }) : '待填'
  const textOr = (s, fallback) => String(s ?? '').trim() || fallback
  const isDemo = (state) =>
    Object.keys(demoData()).every((key) => state.data?.[key] === demoData()[key])
  const isBlank = (state) =>
    Object.keys(blankData()).every((key) => state.data?.[key] === blankData()[key])

  function checkedNumbers(state) {
    const values = {}
    for (const f of fields) {
      if (f.type !== 'number') continue
      const raw = state.data?.[f.key]
      if (raw === null || raw === undefined || raw === '') {
        values[f.key] = null
        continue
      }
      const n = Number(raw)
      if (!Number.isFinite(n) || n < f.min || n > f.max || (f.integer && !Number.isInteger(n))) {
        const unit = f.unit ? f.unit.split('，')[0].replace(/^分（.*$/, '分') : ''
        throw Error(f.label + '应在 ' + f.min + '–' + f.max + (unit ? ' ' + unit : '') + '之间' + (f.integer ? '，且为整数' : '') + '。')
      }
      values[f.key] = n
    }
    return values
  }

  function snapshot(state) {
    if (!state || state.template !== 'site' || !state.data) throw Error('没有可用的选址评估参数。')
    const n = checkedNumbers(state)
    const val = (key, fallback = '待填写') => clip(textOr(state.data[key], fallback), byKey[key].max || 90)
    const scoreKeys = ['locScore', 'marketScore', 'compScore', 'supportScore']
    const scores = scoreKeys.map((k) => n[k])
    const scored = scores.every(Number.isFinite)
    const overall = scored ? scores[0] * 0.35 + scores[1] * 0.25 + scores[2] * 0.2 + scores[3] * 0.2 : null
    const evShare = Number.isFinite(n.nevFlow) && Number.isFinite(n.dieselFlow) && n.nevFlow + n.dieselFlow > 0
      ? (n.nevFlow / (n.nevFlow + n.dieselFlow)) * 100 : null
    const utilization = Number.isFinite(n.entries) && Number.isFinite(n.avgStay) && Number.isFinite(n.supplyGuns) && n.supplyGuns > 0
      ? (n.entries * n.avgStay / (n.supplyGuns * 1440)) * 100 : null
    const perGun = Number.isFinite(n.entries) && Number.isFinite(n.supplyGuns) && n.supplyGuns > 0 ? n.entries / n.supplyGuns : null
    const gap = Number.isFinite(n.midDemand) && Number.isFinite(n.entries) ? n.midDemand - n.entries : null
    const singleGunCapacity = Number.isFinite(n.avgStay) && n.avgStay > 0 ? 1440 / n.avgStay : null
    const extraGuns = Number.isFinite(gap) && gap > 0 && Number.isFinite(singleGunCapacity)
      ? Math.ceil(gap / (singleGunCapacity * 0.4) - 1e-9) : null
    const driverPrice = Number.isFinite(n.elecPrice) && Number.isFinite(n.serviceFee) ? n.elecPrice + n.serviceFee : null
    const annualGross = Number.isFinite(n.dailyKwh) && Number.isFinite(n.margin) && Number.isFinite(n.days)
      ? n.dailyKwh * n.margin * n.days / 10000 : null
    const annualNet = Number.isFinite(annualGross) && Number.isFinite(n.fixedAnnual) ? annualGross - n.fixedAnnual : null
    const payback = Number.isFinite(n.capex) && n.capex > 0 && Number.isFinite(annualNet) && annualNet > 0 ? n.capex / annualNet : null
    const requiredKwh = Number.isFinite(n.capex) && Number.isFinite(n.targetYears) && Number.isFinite(n.fixedAnnual) && Number.isFinite(n.margin) && Number.isFinite(n.days) && n.margin > 0 && n.days > 0
      ? ((n.capex / n.targetYears + n.fixedAnnual) * 10000) / (n.margin * n.days) : null
    const requiredTrips = Number.isFinite(requiredKwh) && Number.isFinite(n.chargeKwh) && n.chargeKwh > 0 ? requiredKwh / n.chargeKwh : null
    const calc = { overall, evShare, utilization, perGun, gap, extraGuns, driverPrice, annualGross, annualNet, payback, requiredKwh, requiredTrips }
    const recommendation = textOr(state.data.recommendation, '待评估')
    const phase = (k) => val(k + 'Title', '待填写') + '\n' + val(k + 'Body', '填写本阶段动作、负责人和交付物。')
    const notes = [
      '本稿由选址评估固定模板生成。报告结构参考四份重卡充电场站选址材料，包含项目概况、四维评分、区位交通、市场需求、竞争与价格、配套、建设方案、投资门槛、风险和行动清单。',
      '综合推荐度＝区位×35%＋市场×25%＋竞争环境×20%＋配套×20%。建议策略由填报人确认。评分仅用于相对比较，不代表成功概率。',
      '评分为0–10分，竞争环境得分越高表示越有利于进入。高分区也可能存在未核实假设，外发前应逐项核对依据。',
      '项目概况的数字是填报值。用地红线、报装容量、设备功率和投资边界应以正式文件为准。',
      '区位节点应记录实际名称、距离口径（直线或导航）和采集日期。重卡能否进场须现场验证转弯、限高、限重、掉头及停放条件。',
      `电动化率仅在新能源与柴油货车为同一地区、时期和车型口径时计算：新能源÷（新能源＋柴油）。当前按填报流量计算为${Number.isFinite(calc.evShare) ? fixed(calc.evShare, 1) + '%' : '待填'}。进站次数不等于实际付费充电订单。`,
      `情景缺口＝情景需求－现有进站。中性缺口为${Number.isFinite(gap) ? pretty(gap, 0) + ' 辆次/日' : '待填'}。按40%目标利用率的增量枪数约${Number.isFinite(extraGuns) ? extraGuns + ' 把' : '待填'}，该值是参考换算，不是建设结论。`,
      `设备时间占用率＝进站次数×平均停留分钟÷（枪数×1440）。当前计算为${Number.isFinite(calc.utilization) ? fixed(calc.utilization, 1) + '%' : '待填'}。该指标包含等候和占位，不等于售电量或利润率。`,
      '司机实付综合价＝电费＋服务费。峰谷价、平台扣点、停车费、促销补贴、计费边界和结算周期须按同一口径核实。水电价与充放电量不构成收入。',
      '配套条件应区分已取得资料、现场踏勘和待核实事项。无接口数据不等于数量为零，不纳入定量评分时应注明原因。',
      '方案表用于比较分期与一次投入的规模、配套及适用条件。主机功率、单枪上限、变压器容量、外线投资和固定成本须由实际方案校核。',
      '本页只做静态估算。年售电量＝日售电量×年运营天数；年净贡献＝年售电量×每度净贡献－年固定支出；静态回收期＝一期总投资÷年净贡献。目标门槛＝（一期总投资÷目标回收期＋年固定支出）÷每度净贡献。未计税费、融资、折旧、残值、爬坡、设备更新及增容追加投资；每度净贡献须扣除平台扣点、线损等变动成本并明确是否已扣电费成本。',
      '风险等级和优先级由填报人根据证据判断。缓释措施应明确负责人、完成时间与不达标时的退出或缩量动作。',
      '建议按“口径核对—现场与订单核验—模型复核—投决”的顺序推进。阶段为模板建议，时间、负责人和交付物由项目组补充。',
      '对外使用前请核对资料授权、数据口径与所有数字。演示模板中的数值仅用于展示，不代表真实项目、预测收益或投资承诺。',
    ]
    const rawPages = []
    rawPages.push(page('cover', val('project', '重卡充电场站选址评估'), '重卡充电场站 · 选址评估与一期建设建议', val('location', '填写地块位置') + '　·　' + val('dataDate', '填写数据日期')))

    rawPages.push(page('metrics', val('thesis', '先给结论：是否推进，怎样推进？'),
      '综合推荐度', Number.isFinite(overall) ? fixed(overall, 1) + ' / 10' : '待评',
      '建议策略', clip(recommendation, 8),
      '优先核实', clip(val('topVerify', '待明确'), 12),
      '四维加权得分仅用于比较；建议策略由填报人确认。先核实关键假设，再决定是否投入。'))

    const scoreLabels = ['区位与交通', '市场需求', '竞争环境', '配套条件']
    const shortName = ['区位', '需求', '竞争', '配套']
    const scoredValues = scores.map((v) => v ?? 0)
    let scoreTitle = '四维评估：填入评分后自动计算'
    if (scored) {
      let hi = 0, lo = 0
      scores.forEach((v, i) => { if (v > scores[hi]) hi = i; if (v < scores[lo]) lo = i })
      scoreTitle = '四维评估：' + shortName[hi] + '较强，' + shortName[lo] + '需补强'
    }
    rawPages.push(page('chart', scoreTitle,
      scoreLabels[0], String(scoredValues[0]), scoreLabels[1], String(scoredValues[1]),
      scoreLabels[2], String(scoredValues[2]), scoreLabels[3], String(scoredValues[3]),
      scored ? clip(`加权推荐度 ${fixed(overall, 1)}：区位 ${fixed(scores[0], 1)}×35%＋需求 ${fixed(scores[1], 1)}×25%＋竞争 ${fixed(scores[2], 1)}×20%＋配套 ${fixed(scores[3], 1)}×20%。评分仅作比较，不替代实地核验。`, 90)
        : '填写四个0–10分的维度后自动计算加权推荐度；竞争环境得分越高表示越有利。'))

    rawPages.push(page('cards', '项目概况：场地边界与一期计划',
      clip('地块与用地\n' + val('location', '填写地块位置') + '；' + val('landArea', '面积待填') + '；' + val('landStatus', '权属与租期待核'), 90),
      clip('电力与规模\n' + val('power', '接入条件待核') + '；' + val('scale', '建设规模待定') + '；范围：' + val('scope', '评估半径待填'), 90),
      clip('数据依据\n' + val('dataSource', '数据来源待填') + '；' + val('dataDate', '日期待填') + '；汇报：' + val('owner', '项目组'), 90)))

    rawPages.push(page('cards', '区位与交通：路网、货源与末端通行',
      clip('路网与节点\n' + val('road', '填写道路、高速出入口及物流节点'), 90),
      clip('货源与产业\n' + val('cargo', '填写物流园、产业园、批发市场及固定车队线索'), 90),
      clip('通行约束\n' + val('trafficLimit', '填写限高、限重、限行、转弯及掉头等风险'), 90)))

    const demandConclusion = Number.isFinite(n.entries) && Number.isFinite(perGun) && Number.isFinite(utilization)
      ? `现有进站 ${pretty(n.entries, 0)} 辆次/日，单枪 ${fixed(perGun, 1)} 次/日，设备时间占用率 ${fixed(utilization, 1)}%。` + textOr(state.data.demandVerdict, '进站不等于付费订单，须核实用车归属。')
      : textOr(state.data.demandVerdict, '填写观测流量、现有进站与站枪规模后自动计算；不同统计口径不可混用。')
    rawPages.push(page('metrics', '市场需求：观测流量与中性缺口',
      '新能源货车流量', Number.isFinite(n.nevFlow) ? pretty(n.nevFlow, 0) + ' 辆次/日' : '待填',
      '货车电动化率', Number.isFinite(evShare) ? fixed(evShare, 1) + '%' : '待填',
      '中性情景需求缺口', Number.isFinite(gap) ? (gap > 0 ? '+' : '') + pretty(gap, 0) + ' 辆次/日' : '待填',
      clip(demandConclusion, 90)))

    const scenarioOk = [n.lowDemand, n.midDemand, n.highDemand, n.entries].every(Number.isFinite)
    let demandText = textOr(state.data.demandVerdict, '')
    if (!demandText) {
      demandText = scenarioOk
        ? `中性需求 ${pretty(n.midDemand, 0)} 辆次/日，较现有进站${gap >= 0 ? '多' : '少'} ${pretty(Math.abs(gap), 0)} 辆次/日。` + (Number.isFinite(extraGuns) ? `按40%目标利用率参考约需增量 ${extraGuns} 把枪，须用订单验证。` : '')
        : '填写保守、中性、乐观三档需求与现有进站后自动计算缺口；情景值为假设，不是平台预测。'
    }
    rawPages.push(page('chart', '情景需求：三档假设与现有进站',
      '保守情景', String(n.lowDemand ?? 0), '中性情景', String(n.midDemand ?? 0),
      '乐观情景', String(n.highDemand ?? 0), '现有进站', String(n.entries ?? 0), clip(demandText, 90)))

    const compConclusion = Number.isFinite(n.entries) && Number.isFinite(perGun) && Number.isFinite(utilization)
      ? `现有站进站 ${pretty(n.entries, 0)} 辆次/日、单枪 ${fixed(perGun, 1)} 次/日，时间占用率 ${fixed(utilization, 1)}%。` + textOr(state.data.compVerdict, '低竞争与低利用并存时，先验证需求增量。')
      : textOr(state.data.compVerdict, '填写站点、枪数和运营热度。枪多不一定代表有效竞争，进站也不一定是重卡订单。')
    rawPages.push(page('metrics', '竞争格局：供给规模与运营热度',
      '同范围现有站点', Number.isFinite(n.supplyStations) ? pretty(n.supplyStations, 0) + ' 座' : '待填',
      '现有充电枪', Number.isFinite(n.supplyGuns) ? pretty(n.supplyGuns, 0) + ' 把' : '待填',
      '设备时间占用率', Number.isFinite(utilization) ? fixed(utilization, 1) + '%' : '待填',
      clip(compConclusion, 90)))

    const priceFacts = []
    if (Number.isFinite(n.peakPrice) && Number.isFinite(n.valleyPrice))
      priceFacts.push(`峰时 ${fixed(n.peakPrice, 2)}、谷时 ${fixed(n.valleyPrice, 2)} 元/度，差 ${fixed(Math.abs(n.peakPrice - n.valleyPrice), 2)} 元/度。`)
    const priceConclusion = (priceFacts.join('') + textOr(state.data.priceNote, Number.isFinite(driverPrice) ? '司机实付为电费与服务费之和，须核实平台扣点与结算周期。' : '填写电费、服务费及峰谷价后自动汇总；不同时间、桩型不可简单平均。'))
    rawPages.push(page('metrics', '价格水平：电费、服务费与司机实付',
      '区域平均电费', Number.isFinite(n.elecPrice) ? fixed(n.elecPrice, 2) + ' 元/度' : '待填',
      '区域平均服务费', Number.isFinite(n.serviceFee) ? fixed(n.serviceFee, 2) + ' 元/度' : '待填',
      '司机实付均价', Number.isFinite(driverPrice) ? fixed(driverPrice, 2) + ' 元/度' : '待填',
      clip(priceConclusion, 90)))

    rawPages.push(page('cards', '配套条件：电力、场地与司机服务',
      clip('电力接入\n' + val('powerCondition', '核实可报装容量、增容费用、周期与分时电价资格'), 90),
      clip('土地与总平\n' + val('landCondition', '核实用地合规、租期、红线、消防间距、泊位和等候空间'), 90),
      clip('司机与运营\n' + val('serviceCondition', '核实休息、餐饮、维修、停车和夜间营业条件'), 90)))

    const nameA = clip(textOr(state.data.nameA, '方案 A'), 12)
    const nameB = clip(textOr(state.data.nameB, '方案 B'), 12)
    rawPages.push(page('compare', clip('建设方案：' + nameA + '与' + nameB + '怎么选', 32),
      '比较维度', nameA, nameB,
      '建议规模', clip(val('scaleA'), 34), clip(val('scaleB'), 34),
      '投入与配套', clip(val('investA'), 34), clip(val('investB'), 34),
      '适用条件', clip(val('fitA'), 34), clip(val('fitB'), 34)))

    const investReady = [n.capex, n.dailyKwh, n.margin, n.days, n.fixedAnnual, n.targetYears, n.chargeKwh].every(Number.isFinite)
    let investConclusion
    if (investReady) {
      const result = Number.isFinite(payback) ? `静态回收 ${fixed(payback, 1)} 年` : '达产年净贡献不为正，静态无法回收'
      const target = Number.isFinite(requiredKwh)
        ? `${pretty(n.targetYears, 1)} 年回收需日售电 ≥ ${pretty(requiredKwh, 0)} 度（约 ${pretty(requiredTrips, 0)} 车次/日）。`
        : '目标回收门槛需正的每度净贡献。'
      investConclusion = clip(`年净贡献 ${pretty(annualNet, 1)} 万元，${result}。${target}未计税费、融资、残值与更新支出。`, 90)
    } else {
      investConclusion = '填写总投资、稳定日售电量、每度净贡献、固定支出和回收目标后自动估算；当前结果不是投资承诺。'
    }
    rawPages.push(page('metrics', '投资门槛：日售电量决定回收空间',
      '一期总投资', Number.isFinite(n.capex) ? pretty(n.capex, 1) + ' 万元' : '待填',
      '达产年净贡献', Number.isFinite(annualNet) ? pretty(annualNet, 1) + ' 万元' : '待填',
      '静态回收期', Number.isFinite(payback) ? pretty(payback, 1) + ' 年' : (Number.isFinite(annualNet) ? '无法回收' : '待测算'),
      investConclusion))

    rawPages.push(page('compare', '主要风险与缓释：把假设变成证据',
      '风险类型', '优先级与表现', '核查与缓释措施',
      '需求与订单', clip(val('risk1'), 34), clip(val('riskAction1'), 34),
      '竞争与价格', clip(val('risk2'), 34), clip(val('riskAction2'), 34),
      '选址与落地', clip(val('risk3'), 34), clip(val('riskAction3'), 34)))

    rawPages.push(page('steps', '推进路线：先核实，再投决',
      clip(phase('phase1'), 90), clip(phase('phase2'), 90), clip(phase('phase3'), 90)))

    rawPages.push(page('closing', val('closingTitle', '先核实，再投资'), val('closingAction', '以真实订单、可达通行和可报装容量校验方案'), val('owner', '项目组')))

    const demo = isDemo(state), blank = isBlank(state)
    const footerLabel = demo ? '选址评估模板 · 演示数据，仅供排版'
      : blank ? '选址评估模板 · 空白待填写'
      : clip(textOr(state.data.project, '未命名项目'), 17) + ' · ' + clip(textOr(state.data.dataDate, textOr(state.data.dataSource, '数据口径待填')), 24)
    const pages = rawPages.map((p, index) => ({ ...p, footerLabel, notes: notes[index] }))
    return { pages, calculations: calc, fields }
  }

  function open(ctx = {}) {
    let state
    if (ctx.modelInputs?.template === 'site') state = structuredClone(ctx.modelInputs)
    else {
      try {
        const saved = JSON.parse(solarStore.getItem(storageKey) || 'null')
        state = saved?.template === 'site' && saved.data ? saved : { template: 'site', data: demoData() }
      } catch {
        state = { template: 'site', data: demoData() }
      }
    }
    for (const f of fields) if (!Object.hasOwn(state.data, f.key)) state.data[f.key] = f.type === 'number' ? null : ''
    let tab = ctx.recalc ? ctx.modelInputs?.lastTab || groupDefs.at(-1).id : 'project'
    let active = tab
    let selected = 0
    let view = null
    modal('重卡充电场站 · 选址评估', `
      <div class="siteLead"><span class="siteBadge">固定模板 · 15 页</span><span id="siteMode"></span></div>
      <div class="siteTools"><button class="secondary" id="siteSample">载入演示数据</button><button class="secondary" id="siteBlank">空白模板</button><span>先填数据，再在右侧逐页预览；生成后可继续修改文字、版式与顺序。</span></div>
      <div class="siteGrid">
        <div class="siteEditor">
          <div class="siteTabs" role="tablist" aria-label="选址评估参数字段">${groupDefs.map((g) => `<button type="button" role="tab" data-site-tab="${g.id}">${g.name}</button>`).join('')}</div>
          <div id="siteInputs"></div>
        </div>
        <div class="siteReview">
          <div class="siteCaption"><b>逐页预览</b><select id="sitePage" aria-label="预览页码"></select></div>
          <div id="siteSlide"></div>
          <div id="siteFacts"></div>
          <p id="siteHint"></p>
          <p id="siteError" role="alert"></p>
        </div>
      </div>
      <div class="siteFoot"><small>${ctx.recalc ? '仅更新由本模板生成的联动页面，手填的其他页面保持不变。' : '生成的演示稿可在编辑器中直接修改；再次点“联动重算”可按新数据刷新。'}</small>${ctx.recalc ? '' : '<button class="secondary" id="siteDownload">下载当前 PPTX</button>'}<button class="primary" id="siteUse">${ctx.recalc ? '应用到当前作品' : '生成可编辑 PPT'}</button></div>`)
    const dialog = $('dialog')
    dialog.classList.add('siteDialog')
    const use = $('#siteUse')
    const down = $('#siteDownload')
    const err = $('#siteError')
    dialog.onclose = () => {
      dialog.classList.remove('siteDialog')
      dialog.onclose = null
    }
    const remember = () => {
      try { solarStore.setItem(storageKey, JSON.stringify({ ...state, lastTab: tab })) } catch {}
    }
    function renderFields() {
      active = tab
      dialog.querySelectorAll('[data-site-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.siteTab === tab)))
      const group = groupDefs.find((g) => g.id === tab)
      $('#siteInputs').innerHTML = `<div class="siteFields">${group.fields.map((f) => {
        const raw = state.data[f.key]
        const id = 'site_' + f.key
        const cls = f.wide || f.type === 'textarea' ? ' class="wide"' : ''
        if (f.type === 'select') return `<label${cls} for="${id}"><span>${esc(f.label)}</span><select id="${id}" data-site-key="${f.key}">${f.options.map((o) => `<option ${o === raw ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`
        if (f.type === 'textarea') return `<label class="wide" for="${id}"><span>${esc(f.label)}<small>${esc(f.unit || '')}</small></span><textarea id="${id}" data-site-key="${f.key}" rows="2" maxlength="${f.max}">${esc(raw ?? '')}</textarea></label>`
        if (f.type === 'number') return `<label for="${id}"><span>${esc(f.label)}<small>${esc(f.unit || '')}</small></span><input id="${id}" data-site-key="${f.key}" type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="${f.step || 'any'}" value="${raw ?? ''}"></label>`
        return `<label${cls} for="${id}"><span>${esc(f.label)}</span><input id="${id}" data-site-key="${f.key}" type="text" maxlength="${f.max}" value="${esc(raw ?? '')}"></label>`
      }).join('')}</div>`
    }
    function renderResult() {
      if (view) {
        $('#sitePage').innerHTML = view.pages.map((p, i) => `<option value="${i}" ${i === selected ? 'selected' : ''}>${String(i + 1).padStart(2, '0')} ${esc(i ? p.v[0] : '封面')}</option>`).join('')
        $('#siteSlide').innerHTML = slide({ theme: reportTheme, pages: view.pages }, selected)
        const c = view.calculations
        const facts = [
          ['综合推荐度', Number.isFinite(c.overall) ? fixed(c.overall, 1) + ' / 10' : '待评'],
          ['时间占用率', Number.isFinite(c.utilization) ? fixed(c.utilization, 1) + '%' : '待填'],
          ['静态回收期', Number.isFinite(c.payback) ? fixed(c.payback, 1) + ' 年' : '待测算'],
        ]
        $('#siteFacts').innerHTML = facts.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('')
      }
      const demo = isDemo(state), blank = isBlank(state)
      $('#siteMode').textContent = ctx.recalc ? '编辑当前作品的选址评估参数' : demo ? '演示数据 · 非真实项目' : blank ? '空白模板 · 所有字段待填' : '自定义数据 · 自动保存到本机'
      $('#siteHint').textContent = demo ? '演示数字仅展示版式与计算关系，不代表任何真实项目、报价或回报。请切换“空白模板”或直接改填自有数据。' : '自动计算仅含四维加权、占用率、缺口与静态回收。数据口径及未计税费、融资等因素请见各页演讲备注。'
    }
    function refresh() {
      try {
        view = snapshot(state)
        if (selected >= view.pages.length) selected = 0
        err.textContent = ''
        use.disabled = false
        if (down) down.disabled = false
        renderResult()
        remember()
      } catch (e) {
        view = null
        err.textContent = e.message
        use.disabled = true
        if (down) down.disabled = true
      }
    }
    dialog.querySelectorAll('[data-site-tab]').forEach((b) => (b.onclick = () => {
      tab = b.dataset.siteTab
      renderFields()
      remember()
    }))
    $('#siteInputs').oninput = (e) => {
      const key = e.target.dataset.siteKey
      if (!key) return
      const f = byKey[key]
      state = { ...state, template: 'site', data: { ...state.data, [key]: f.type === 'number' ? (e.target.value.trim() === '' ? null : Number(e.target.value)) : e.target.value } }
      refresh()
    }
    $('#sitePage').onchange = (e) => {
      selected = +e.target.value
      renderResult()
    }
    $('#siteSample').onclick = () => {
      state = { template: 'site', data: demoData() }
      selected = 0
      renderFields()
      refresh()
    }
    $('#siteBlank').onclick = () => {
      state = { template: 'site', data: blankData() }
      selected = 0
      renderFields()
      refresh()
    }
    use.onclick = async () => {
      if (!view || use.disabled) return
      if (ctx.recalc) {
        try {
          ctx.recalc(structuredClone({ ...state, template: 'site', lastTab: tab }))
        } catch (e) {
          err.textContent = e.message
        }
        return
      }
      use.disabled = true
      remember()
      const next = { ...structuredClone(state), template: 'site', lastTab: tab }
      const pages = view.pages.map((p, index) => ({ ...structuredClone(p), link: { group: 'main', index } }))
      dialog.close()
      edit({ theme: reportTheme, pages, modelInputs: next })
      notify('已生成选址评估 PPT，可在编辑器中继续修改')
    }
    if (down) down.onclick = async () => {
      if (!view || down.disabled) return
      down.disabled = true
      try {
        remember()
        await download({ theme: reportTheme, pages: structuredClone(view.pages), exportName: view.pages[0].v[0] + '-选址评估' })
      } finally {
        if (down.isConnected) down.disabled = false
      }
    }
    renderFields()
    refresh()
  }
  return { open, snapshot, fields, demoData, blankData, storageKey }
})()
