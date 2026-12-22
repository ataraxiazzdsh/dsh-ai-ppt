const fnum = (x, dec = 2) =>
  Number(x).toLocaleString('en-US', { maximumFractionDigits: dec })
const siteSample = {
  name: '示范物流园重卡充电站',
  place: '示范物流园北门',
  area: 2800,
  power: 1800,
  bays: 8,
  guns: 8,
  kw: 240,
  pool: 1440,
  hours: 17,
  equipment: 180,
  grid: 65,
  line: 30,
  ground: 32,
  roof: 15,
  other: 8,
  design: 20,
  basic: 60,
  rent: 12,
  service: 8,
  pay: 27,
  variable: 0.03,
  days: 365,
  unit: 200,
  years: 8,
  low: 16200,
  mid: 30000,
  high: 52800,
  lowFee: 0.3,
  midFee: 0.35,
  highFee: 0.4,
  contract: '',
  fleet: '固定班次与车辆备案待核实',
  compete: '周边竞站数量与距离待核实',
  near: '临近园区高速出入口，实际距离待核实',
  source: '演示假设，仅供试算',
  owner: '项目组',
}
const salesData = {
  client: '物流园区',
  speaker: '重卡补能项目组',
  role: '园区业主',
  scenario: '园区集散',
  brand: '大功率直流充电系统',
  selling: '按车辆到站节奏分配功率，支持分期扩容',
  goal: '联合踏勘，确认首批服务车队和接入条件',
  pain: '高峰排队、空闲时段利用不足',
  fleetTrips: 60,
  charge: 200,
  bays: 8,
  guns: 8,
  kw: 240,
  pool: 1440,
}
function truckHome() {
  $('#trucks').innerHTML =
    `<div class="wfHomeHero"><div><small>HEAVY TRUCK CHARGING　/　SALES WORKBENCH</small><h1>销售工作台</h1><p>两条固定工作流，按顺序补齐信息。不用一次填完，也不会漏掉关键判断。</p></div><button id="resources" class="secondary">参考资料与口径 ↗</button></div>
 <div class="wfFlowGrid">
  <button id="sales" class="wfFlowCard wfFlowPitch">
   <div class="wfFlowTop"><span class="wfFlowNo">01</span><small>固定工作流　·　客户交流</small></div>
   <h2>制作宣讲</h2>
   <p>把一次客户拜访，整理成有逻辑、有数据、有讲稿的 9 页方案。</p>
   <div class="wfFlowPath"><span>定对象</span><i>→</i><span>聊场景</span><i>→</i><span>算需求</span><i>→</i><span>配方案</span><i>→</i><span>补资料</span><i>→</i><span>预览</span></div>
   <div class="wfFlowCta"><small>6 步引导　·　约 3–5 分钟</small><b>开始制作　→</b></div>
  </button>
  <button id="investment" class="wfFlowCard wfFlowInvest">
   <svg class="wfFlowChart" viewBox="0 0 260 190" fill="none" aria-hidden="true"><path d="M0 154H260M0 111H260M0 68H260M0 25H260" stroke="#bfd6ef" stroke-dasharray="3 5"/><path d="M0 160 72 109 116 125 202 40 240 55V190H0Z" fill="#bfd9ff" opacity=".8"/><path d="M0 160 72 109 116 125 202 40 240 55" stroke="#2864ce" stroke-width="4"/><circle cx="202" cy="40" r="7" fill="white" stroke="#2864ce" stroke-width="4"/></svg>
   <div class="wfFlowTop"><span class="wfFlowNo">02</span><small>固定工作流　·　内部投决</small></div>
   <h2>进入测算</h2>
   <p>先看清站点怎么建，再逐步补车流、投资和费用，边填边看几年回本、需要绑定多少辆车。</p>
   <div class="wfFlowPath"><span>项目</span><i>→</i><span>场地</span><i>→</i><span>配置</span><i>→</i><span>车流</span><i>→</i><span>投资</span><i>→</i><span>费用</span><i>→</i><span>依据</span><i>→</i><span>测算</span></div>
   <div class="wfFlowCta"><small>8 步引导　·　自动计算　·　可生成 12 页投决稿</small><b>开始测算　→</b></div>
  </button>
 </div>
 <div class="wfHomeNote"><span><i></i>数据只保存在当前本机</span><span>每一步都可以返回修改，已填内容会自动保存为草稿</span></div>`
  $('#sales').style.backgroundImage =
    'linear-gradient(90deg,#061a30f5,#061a3066 66%,transparent),url(' +
    truckPics.truck.data +
    ')'
  $('#sales').onclick = () => guidedWorkflow('pitch')
  $('#investment').onclick = () => guidedWorkflow('invest')
  $('#resources').onclick = () =>
    modal(
      '资料来源与使用范围',
      `<p><b>客户宣讲</b>　参考《博文说桩-重卡充电站规划干货》《杭州研学-2027重卡充电站运营研判》《重卡充电站光储充是盈利引擎，还是资产包袱》及桐庐公共场站交流材料，按客户角色组织内容。配图来自规划和光储充课件，不能作为本项目实景或交付业绩。</p><p><b>单站投资</b>　12 页版式使用演示假设。请根据实际场地、接电方案、车流和报价调整。</p><p>示例不等于报价或签约承诺。外发前请核对资料授权、品牌和参数。投资测算只供内部初筛。</p>`,
    )
}
const sharedFields = [
  ['bays', '泊位数', '个'],
  ['guns', '充电枪', '把'],
  ['kw', '单枪额定', 'kW'],
  ['pool', '整站并发', 'kW'],
]
const investmentGroups = [
  [
    '站点概况',
    ['name', '项目名称'],
    ['place', '站点地址'],
    ['source', '数据依据 / 日期'],
    ['owner', '汇报人'],
    ['area', '场地面积', '㎡'],
    ['power', '拟接入容量', 'kVA'],
    ...sharedFields,
    ['hours', '日等效满功率时长', '小时'],
    ['days', '年运营天数', '天'],
  ],
  [
    '车流与价格',
    ['low', '保守需求', '度/日'],
    ['lowFee', '保守服务费', '元/度'],
    ['mid', '基准需求', '度/日'],
    ['midFee', '基准服务费', '元/度'],
    ['high', '乐观需求', '度/日'],
    ['highFee', '乐观服务费', '元/度'],
    ['unit', '单次补能', '度/次'],
    ['years', '目标回收期', '年'],
    ['contract', '已签日保底（可空）', '度/日'],
    ['variable', '线损及支付等', '元/度'],
    ['fleet', '车队与合作状态'],
    ['compete', '周边竞站'],
    ['near', '货源节点及距离'],
  ],
  [
    '建设投资 · 万元',
    ...[
      '充电设备',
      '配电设备',
      '外线接入',
      '地面硬化',
      '雨棚排水',
      '消防配套',
      '前期及系统',
    ].map((label, i) => [
      ['equipment', 'grid', 'line', 'ground', 'roof', 'other', 'design'][i],
      label,
      '万元',
    ]),
  ],
  [
    '年度固定费用',
    ['basic', '基本电费', '万元'],
    ['rent', '场地费用', '万元'],
    ['service', '运维备件', '万元'],
    ['pay', '人工费用', '万元'],
  ],
]
const salesGroups = [
  [
    '宣讲对象',
    ['client', '客户 / 项目名称'],
    ['speaker', '汇报单位或姓名'],
    ['role', '听众', ['园区业主', '车队负责人', '场站运营商']],
    ['scenario', '运营场景', ['园区集散', '矿区短倒', '干线运输', '港口接驳']],
    ['pain', '客户最关心的问题'],
  ],
  [
    '设备与需求',
    ['brand', '主推品牌 / 型号'],
    ['selling', '已核实的卖点或服务承诺'],
    ['fleetTrips', '目标车次', '次/日'],
    ['charge', '单次补能', '度/次'],
    ...sharedFields,
    ['goal', '本次希望推动的事项'],
  ],
]
function calcStation(v) {
  const cap =
    v.equipment + v.grid + v.line + v.ground + v.roof + v.other + v.design
  const fixed = v.basic + v.rent + v.service + v.pay
  const limit = Math.min(v.pool, v.guns * v.kw) * v.hours
  const margin = v.midFee - v.variable
  const duration = (earn, total = cap) => (earn > 0 ? total / earn : null)
  function calc(demand, fee, cost = fixed, invest = cap) {
    const sold = Math.min(demand, limit),
      annual = (sold * v.days) / 10000,
      net = fee - v.variable,
      earn = annual * net - cost
    return {
      demand,
      sold,
      annual,
      fee,
      net,
      earn,
      util: (100 * sold) / limit,
      period: duration(earn, invest),
    }
  }
  const cases = ['low', 'mid', 'high'].map((k) => calc(v[k], v[k + 'Fee']))
  const base = cases[1]
  const threshold = (annual) =>
    margin > 0 ? (annual * 10000) / (v.days * margin) : null
  const zero = threshold(fixed),
    target = threshold(fixed + cap / v.years)
  const trips = target === null ? null : Math.ceil(target / v.unit)
  const locked = v.contract === '' ? null : calc(v.contract, v.midFee)
  const shifts = [
    base,
    calc(base.sold * 0.8, v.midFee),
    calc(v.mid, Math.max(0, v.midFee - 0.05)),
    calc(v.mid, v.midFee, fixed, cap * 1.1),
    calc(v.mid, v.midFee, fixed + 10),
  ]
  const verdict =
    margin <= 0
      ? '度电贡献非正'
      : target > limit
        ? '产能不足'
        : base.sold < target
          ? '需求不足'
          : !locked
            ? '保底待核实'
            : locked.sold < target
              ? '保底量不足'
              : '待复核合同'
  return {
    cap,
    fixed,
    limit,
    margin,
    cases,
    base,
    zero,
    target,
    trips,
    locked,
    shifts,
    verdict,
    calc,
  }
}
function periodLabel(n) {
  return n === null
    ? '无法回收'
    : n > 99
      ? '>99 年'
      : n < 0.05
        ? '<0.1 年'
        : n.toFixed(1) + ' 年'
}
function amount(n) {
  return n === null ? '无解' : fnum(Math.ceil(n - 1e-8), 0)
}
function stationPreview(v, m) {
  const {
    cap,
    fixed,
    base,
    zero,
    limit,
    target,
    trips,
    cases,
    verdict,
    locked,
  } = m
  return `<div class="reportTag">单站初筛　/　内部测算</div><h2>${esc(v.name)}</h2><div class="kpiGrid">${[
    ['项目总投资', fnum(cap) + ' 万'],
    ['静态回收期', periodLabel(base.period)],
    ['基准年 EBITDA', fnum(base.earn, 1) + ' 万'],
    ['日交付上限', fnum(limit) + ' 度'],
  ]
    .map(([k, val]) => `<div>${k}<strong>${val}</strong></div>`)
    .join('')}</div>
 <div class="riskCard"><b>${verdict}</b><p>${target === null ? '服务费未覆盖度电变动成本。' : `按 ${v.years} 年静态回收，每天需售电 ${amount(target)} 度，约需 ${trips} 车次。${target > limit ? '即使满产也达不到该目标。' : ''}`}</p><p>经营平衡线 ${amount(zero)} 度/日 · ${locked ? '已签日保底 ' + fnum(v.contract) + ' 度，按保底量测算回收期 ' + periodLabel(locked.period) : '暂无已签保底量，需求不可视为订单。'}</p></div>
 <table class="economics"><thead><tr><th>经营情景</th><th>保守</th><th>基准</th><th>乐观</th></tr></thead><tbody>${[
   ['需求（度/日）', 'demand'],
   ['交付（度/日）', 'sold'],
   ['度电贡献（元）', 'net'],
   ['年 EBITDA（万）', 'earn'],
   ['静态回收', 'period'],
 ]
   .map(
     ([k, id]) =>
       `<tr><td>${k}</td>${cases.map((c) => `<td>${id === 'period' ? periodLabel(c.period) : fnum(c[id], id === 'earn' ? 1 : 3)}</td>`).join('')}</tr>`,
   )
   .join('')}</tbody></table>
 <details><summary>测算口径与限制</summary><p>日交付量取需求与并发功率 × 等效小时的较小值。假设购电电费按原价转嫁，服务费扣除度电变动成本后计算贡献。</p><p>年 EBITDA（万元）＝日交付量 × ${v.days} 天 × 度电贡献 ÷ 10,000 − 年固定费用 ${fnum(fixed)} 万元。静态回收期用投资除以正 EBITDA 近似，未计爬坡、税费、融资及更新支出。IRR 和 NPV 待补现金流。</p></details>`
}

function pitch(v, theme = 3) {
  const messaging = {
    园区业主: [
      '盘活园区停车资源',
      '先对照租户发车时刻和停车时长，圈定首批可服务车辆。',
      '区分自用与对外车辆，明确门禁、场地责任和结算边界。',
      '按已确认的车流做一期，预留后续扩建位置。',
    ],
    车队负责人: [
      '把补电排进发车计划',
      '按线路统计回场时间、剩余电量和下一班发车时间。',
      '对比绕行、排队和实际充电时间，关注车辆能否按时出车。',
      '试点一条固定线路，记录司机等待时间和每车补电成本。',
    ],
    场站运营商: [
      '先提高有效周转，再增加枪位',
      '按小时对照订单与占位时长，找出等待和空闲并存的时段。',
      '区分车队协议电量与临时进站车流，分别统计度电贡献。',
      '结合排队记录与功率曲线，判断瓶颈是车位还是配电。',
    ],
  }[v.role]
  const sceneTip = {
    园区集散: '核对装卸排班，在不占用货台的区域布置候充位。',
    矿区短倒: '按班次梳理集中回场时段，核查重载通行和道路条件。',
    干线运输: '实跑高速口到场站的接驳路径，记录绕行里程与夜间可达性。',
    港口接驳: '结合闸口放行节奏和集卡排班，验证高峰排队空间。',
  }[v.scenario]
  const daily = v.fleetTrips * v.charge
  function withImage(photo, ...lines) {
    return { ...page('list', ...lines), photo }
  }
  const pages = [
    {
      ...page(
        'cover',
        '重卡充电站方案',
        v.client + ' · ' + v.scenario,
        v.speaker,
      ),
      photo: 'truck',
    },
    withImage('site', messaging[0], ...messaging.slice(1)),
    page(
      'metrics',
      '把车队计划换算成补能需求',
      '目标车次',
      fnum(v.fleetTrips) + ' 次/日',
      '单次补能',
      fnum(v.charge) + ' 度',
      '日需求',
      fnum(daily) + ' 度',
      '本次重点：' + v.pain,
    ),
    withImage(
      'layout',
      '先确认重卡能进、能停、能出',
      sceneTip,
      `拟设 ${v.bays} 个充电泊位，按实际车型试排转弯、倒车和进出路线。`,
      '踏勘时核对用地边界、配电位置与电缆路径，保留候车和检修空间。',
    ),
    withImage(
      'gear',
      v.brand,
      `建议配置 ${v.guns} 把枪，单枪额定 ${v.kw} kW，整站并发上限 ${fnum(v.pool)} kW。`,
      v.selling,
      '以车辆受电曲线和多车同时充电测试，验证实际输出及停留时间。',
    ),
    page(
      'cards',
      '先验证三项运营指标',
      '交付能力｜按目标电量，日均需约 ' +
        fnum(daily / v.pool, 1) +
        ' 个等效满功率小时。',
      '周转效率｜记录车辆进站、插枪、充电结束和驶离四个时点。',
      '服务成本｜对照电费单、订单和支付结算，核算每度交付成本。',
    ),
    withImage(
      'solar',
      '光储充配置要匹配负荷',
      '先取得分时负荷曲线，识别午间光伏消纳与夜间补电需求。',
      '对照有无储能两种方案，单列投资、损耗、维护与可调度电量。',
      '确认实际电价和接入条件后，再决定是否同步建设。',
    ),
    page(
      'steps',
      '从现场验证到设备交付',
      '现场踏勘｜核对车型、线路、泊位和用电条件。',
      '方案比选｜提交总平图、设备清单、接入方案及报价边界。',
      '试运行｜用实际车队检验排队时间、结算与异常处理流程。',
    ),
    page(
      'list',
      '下一步合作安排',
      v.goal,
      '客户侧提供车辆班次、历史订单、场地平面图和电费账单。',
      v.speaker + '：汇总踏勘记录，提交设备选型和分期报价。',
    ),
  ]
  const notes = [
    `围绕${v.client}的${v.scenario}业务，今天重点讨论${v.pain}。方案参数为交流假设，最终以双方确认的技术清单为准。`,
    `请客户举一个最近的例子：${v.pain}，具体发生在哪个班次？配图用于说明场景。`,
    '请确认这是每日实际补电车次，还是车队名册上的车辆总数。先记录差额，不把预测当成合同。',
    '带着客户沿入场、等待、充电和出场的路线走一遍，记录需要现场复测的节点。',
    '额定功率不等于所有车辆同时可用的功率。请提供主力车型和受电曲线，共同核对高峰需求。',
    '用一个实际班次解释周转率，先确认有无异常占位，再讨论扩建。',
    '本页是可选方案。若缺少负荷数据，先做基础补能方案。',
    '确认每个阶段的负责人、交付文件和时间。',
    '请双方当场约定下一次会面的时间和需要准备的资料。',
  ]
  pages.forEach((p, i) => (p.notes = notes[i]))
  return {
    theme,
    layoutFamily: 'standard',
    layoutVersion: SOLAR_LAYOUT_VERSION,
    pages,
  }
}
function legacySalesEditor(invest, preferredTheme) {
  const key = invest ? 'station' : 'pitch',
    groups = invest ? investmentGroups : salesGroups
  const sample = invest ? siteSample : salesData
  let current = JSON.parse(localStorage.getItem('truck-' + key) || 'null') || {
    data: { ...sample },
    demo: true,
  }
  let pitchTheme =
    preferredTheme ??
    (localStorage.getItem('pitchTheme') === '3' ? 3 : reportTheme)
  const root = frame('home')
  root.innerHTML = `<div class="row planHead"><div><button id="planBack">‹ 返回编辑器</button><h2>${invest ? '单站投资测算' : '客户宣讲汇报'}</h2></div><div class="tools"><button id="resetData" class="secondary">${invest ? '通用示例' : '载入示例'}</button><button id="clearData" class="secondary">新项目</button></div></div>
 <div class="siteWork"><form id="siteForm"></form><div class="liveReport"><div id="results"></div><div id="actions" class="tools"><button class="primary" id="makeDeck">${invest ? '导出 12 页投决 PPTX' : '生成 9 页宣讲稿'}</button>${invest ? '<button class="secondary" id="inspectDeck">逐页编辑</button>' : ''}</div><small id="stored"></small></div></div>`
  $('#planBack').onclick = home
  if (invest) {
    $('#results').insertAdjacentHTML(
      'beforebegin',
      '<div class="financeEntry"><strong>财务模型 v1.0</strong><p>粗略版面谈口算，适中版沟通方案，详细版评审投资。</p><button class="primary" id="openFinance">选择测算模板 / 导入 Excel</button></div>',
    )
    $('#openFinance').onclick = () => finance.open()
  }
  if (!invest) {
    $('#results').insertAdjacentHTML(
      'beforebegin',
      '<div class="pitchStyle"><label for="pitchTheme">宣讲风格</label><select id="pitchTheme"><option value="6">能源红白</option><option value="3">原版蓝白</option></select><button id="viewReport">查看固定模板</button></div>',
    )
    $('#pitchTheme').value = pitchTheme
    $('#pitchTheme').onchange = (e) => {
      pitchTheme = +e.target.value
      localStorage.setItem('pitchTheme', pitchTheme)
      update()
    }
    $('#viewReport').onclick = () => reportPreview()
  }
  const form = $('#siteForm')
  function render() {
    form.innerHTML =
      `<div class="siteNotice">${current.demo ? (invest ? '通用示例参数 · 仅供复算。用于新站时请点「新项目」，清除案例数据。' : '示例参数 · 请核实产品卖点及客户需求。图片为课件示意，外发前确认授权。') : '新项目 · 请按客户提供的材料填写，尚未确认的金额请勿用 0 代替。'}</div>` +
      groups
        .map(
          ([title, ...fields]) =>
            `<fieldset><legend>${title}</legend><div class="siteInputs">${fields
              .map(([id, label, unit]) => {
                const list = Array.isArray(unit),
                  val = current.data[id] ?? '',
                  numeric = unit && !list
                const maxLen = ['name', 'client', 'speaker'].includes(id)
                  ? 24
                  : ['brand', 'owner'].includes(id)
                    ? 26
                    : ['selling', 'pain', 'goal'].includes(id)
                      ? 70
                      : 38
                return `<label class="${!unit ? 'wide' : ''}">${label}<div>${list ? `<select name="${id}">${unit.map((s) => `<option ${val === s ? 'selected' : ''}>${s}</option>`).join('')}</select>` : `<input name="${id}" value="${esc(val)}" ${numeric ? `type="number" min="${['guns', 'bays', 'kw', 'pool', 'days', 'unit', 'years', 'charge', 'hours', 'area', 'power'].includes(id) ? (['guns', 'bays', 'days'].includes(id) ? 1 : 0.01) : 0}" step="${['guns', 'bays', 'days', 'fleetTrips'].includes(id) ? 1 : 'any'}" max="${id === 'hours' ? 24 : id === 'days' ? 366 : 9999999}"` : `maxlength="${maxLen}"`} ${['contract', 'near', 'compete', 'fleet', 'source'].includes(id) ? '' : 'required'}>${numeric ? '<span>' + unit + '</span>' : ''}`}</div></label>`
              })
              .join('')}</div></fieldset>`,
        )
        .join('')
    update()
  }
  let v, m
  function update() {
    v = Object.fromEntries(
      [...new FormData(form)].map(([k, s]) => [
        k,
        form.elements[k].type === 'number' && s !== '' ? Number(s) : s.trim(),
      ]),
    )
    current.data = v
    try {
      localStorage.setItem('truck-' + key, JSON.stringify(current))
      $('#stored').textContent = '最近填写的参数已保存在本机。'
    } catch {
      $('#stored').textContent = '未保存，请及时下载。'
    }
    let error = ''
    const invalid = Array.from(form.querySelectorAll('input')).filter(
      (input) =>
        !input.validity.valid || (input.required && !input.value.trim()),
    )
    if (invalid.length)
      error =
        '请填写或核对：' +
        invalid
          .slice(0, 4)
          .map((el) => el.closest('label').firstChild.textContent)
          .join('、') +
        (invalid.length > 4 ? ' 等 ' + invalid.length + ' 项' : '')
    else if (v.pool > v.guns * v.kw)
      error = '整站可交付并发功率超过全部枪的额定功率之和，请核对。'
    else if (invest && v.pool > v.power)
      error = '整站并发 kW 超过拟接入 kVA，请核对供电边界或额外电源。'
    else if (
      invest &&
      (v.low > v.mid ||
        v.mid > v.high ||
        v.lowFee > v.midFee ||
        v.midFee > v.highFee)
    )
      error = '请核对三档情景，需求与服务费应依次不下降。'
    else if (invest && (m = calcStation(v)).cap <= 0)
      error = '总投资必须大于零。'
    else if (!invest && v.charge * v.fleetTrips > v.pool * 24)
      error = '日需求超过并发功率连续输出 24 小时的电量，请重新核对规模。'
    $('#actions')
      .querySelectorAll('button')
      .forEach((b) => (b.disabled = !!error))
    if (error) {
      $('#results').innerHTML = `<div class="riskCard">${error}</div>`
      return
    }
    if (invest) $('#results').innerHTML = stationPreview(v, m)
    else {
      const deck = pitch(v, pitchTheme)
      $('#results').innerHTML =
        `<div class="reportTag">客户交流　/　${v.role}</div>${slide(deck, 0)}<div class="pitchList">${deck.pages
          .slice(1)
          .map(
            (p, i) =>
              `<div><small>${padded(i + 2)}</small>${esc(p.v[0])}</div>`,
          )
          .join('')}</div><p>含逐页讲稿。技术参数和配图请在外发前复核。</p>`
    }
  }
  form.oninput = update
  form.onsubmit = (e) => e.preventDefault()
  function replace(demo) {
    if (!confirm('将替换当前表单的参数。已生成的作品不会改变，继续吗？')) return
    current = { data: demo ? { ...sample } : {}, demo }
    render()
  }
  $('#resetData').onclick = () => replace(true)
  $('#clearData').onclick = () => replace(false)
  async function build(preview) {
    if (!invest) {
      edit(pitch(v, pitchTheme))
      return
    }
    try {
      const file = await decisionFile(v, m, current.demo)
      if (preview) {
        const deck = await parseOffice(await JSZip.loadAsync(file), file.name)
        officeEditor(deck)
        notify('此处编辑静态文字。修改测算参数请返回投资编辑器。')
      } else saveBlob(file, file.name.slice(0, -5))
    } catch (e) {
      console.error(e)
      notify('生成失败：' + e.message)
    }
  }
  $('#makeDeck').onclick = () => build(false)
  if (invest) $('#inspectDeck').onclick = () => build(true)
  render()
}

async function decisionFile(v, m, demo) {
  const zip = await JSZip.loadAsync(decisionTemplate, { base64: true })
  const {
    cap,
    fixed,
    base,
    zero,
    target,
    limit,
    margin,
    trips,
    cases,
    locked,
    shifts,
    verdict,
  } = m
  const money = (x) => fnum(x) + ' 万',
    rate = (x) => fnum(x, 4),
    cost = money(cap),
    time = periodLabel(base.period)
  const threshold =
    target === null
      ? '度电贡献非正，无法达到回收目标'
      : `${v.years} 年回收需 ${amount(target)} 度/日，至少 ${trips} 车次/日`
  const needed = target === null ? '无解' : amount(target) + ' kWh'
  const balance = zero === null ? '无解' : amount(zero) + ' kWh'
  const note = demo ? '基于示例参数 · 非正式报价' : '按录入假设 · 待核验'
  const spec = `${v.bays} 泊位 / ${v.guns} 枪 / 单枪 ${v.kw} kW`
  const basis = `${v.days} 天/年 · ${v.hours} 等效小时/日 · 每次 ${v.unit} 度`
  const summary = locked
    ? `保底量情景：日交付 ${fnum(locked.sold)} 度，年 EBITDA ${money(locked.earn)}元，静态回收 ${periodLabel(locked.period)}。`
    : '签约保底量未录入。情景需求不代表已落实订单。'
  const values = [
    null,
    [
      '单 站 投 资 评 估   ·   内 部 初 筛',
      '站点名称：' + v.name,
      '重卡充电站  单站投资评估',
      '站点定位：' + v.place,
      spec + '，整站并发 ' + fnum(v.pool) + ' kW',
      '项目总投资',
      cost + '元',
      '基准静态回收',
      time,
      '订单核验',
      verdict,
      v.owner + ' · ' + note,
      '内部机密 · 情景测算',
    ],
    {
      0: '一页纸结论：' + verdict,
      2: threshold + '。建设投资另行评审。',
      6: spec,
      7: `拟接入 ${v.power} kVA，待核实`,
      8: fnum(v.pool) + ' kW',
      11: `设备 ${money(v.equipment)}，配电接入 ${money(v.grid + v.line)}`,
      12: `土建配套 ${money(v.ground + v.roof + v.other)}，其他 ${money(v.design)}`,
      13: cost,
      14: '项目总投资（估算）',
      16: locked ? '日保底 ' + fnum(v.contract) + ' 度' : '保底电量待核实',
      17: trips === null ? '暂无可行回收线' : `回收目标需 ${trips} 车次/日`,
      18: needed,
      19: `${v.years} 年回收所需日售电量`,
      21: fnum(base.sold) + ' 度/日',
      22: rate(margin) + ' 元/度贡献',
      23: money(base.earn),
      24: '基准年 EBITDA',
      26: '按稳态经营情景估算',
      27: '税费、融资及爬坡另评',
      28: time,
      29: '基准静态回收期',
      31: '核实订单、电力和用地',
      32: '更新报价后复审',
      33: verdict,
      34: '当前核查重点',
      35: summary,
    },
    {
      0: '站点概况：' + v.name,
      2: '按初步选址与拟配置开展核验。' + basis,
      6: fnum(v.pool) + ' kW',
      7: '整站功率限制',
      9: v.guns + ' 把',
      10: '单枪额定 ' + v.kw + ' kW',
      12: v.bays + ' 个',
      15: fnum(v.area) + ' ㎡',
      16: '面积待复测',
      20: v.place,
      22: '核对用地边界和权属',
      24: `拟接入 ${fnum(v.power)} kVA，送电方案待确认`,
      26: spec,
      28: v.compete || '待现场调查',
      29: '区位与接入核查',
      30: v.near || '待确认货源节点',
      31: '实跑进站路线与绕行距离',
      32: '核验重载转弯和排队空间',
      33: '以现场踏勘及批复为准。',
      34: '核查｜单枪额定功率不能直接用作整站并发功率，需复核同时补能与配电条件。',
    },
    {
      0: '货源：核对车队订单与可交付电量',
      2: v.fleet || '车队和班次待核实',
      35: '车队合作',
      36: v.fleet || '待取得排班及合同信息',
      37: '需求与合同电量分列。',
      38: v.years + ' 年回收所需日售电量',
      39: needed,
      40: threshold,
      41: verdict,
      42: '近场竞争',
      43: v.compete || '待调查竞站及价格',
      44: '核对司机总价与实际绕行距离。',
      45: '关键｜按班次核实车辆、单次补能量及供电窗口，签约保底量须有可核对的依据。',
    },
    {
      0: '投资：一期估算 ' + cost + '元',
      2: '以设备清单、书面接入条件和施工报价核准建设预算。',
      9: spec,
      10: v.equipment,
      13: v.grid,
      16: v.line,
      19: v.ground,
      22: v.roof,
      25: v.other,
      28: v.design,
      30: '建设投入合计 · 待复核',
      31: fnum(cap),
      33: `${spec}，整站并发按 ${fnum(v.pool)} kW 计，日交付上限 ${fnum(limit)} 度。`,
      38: `压力测试｜总投资增加 10% 后为 ${money(cap * 1.1)}元，基准静态回收为 ${periodLabel(shifts[3].period)}。`,
    },
    {
      0: '成本：年固定费用 ' + money(fixed) + '元',
      2: '假设电量电费等额转嫁，以服务费减去线损及支付成本测算。',
      26: '经营模型口径',
      27: '基准服务费 ' + rate(v.midFee) + ' 元/度',
      28: '线损及支付等 ' + rate(v.variable) + ' 元/度',
      29: '度电贡献 ' + rate(margin) + ' 元/度',
      30: '电费转嫁和基本电费待核实',
      31: '经营盈亏平衡日售电量：' + balance,
      37: v.basic,
      40: v.rent,
      43: v.service,
      46: v.pay,
      55: fnum(fixed),
      56: '四项合计',
      57: '口径｜年固定费用为基本电费、场地、运维和人工之和。税费、融资与折旧未计入 EBITDA。',
    },
    {
      0: '收益：基准静态回收 ' + time,
      2: '日交付量受并发能力与等效服务时长限制。三档均为稳态假设。',
      49: `经营口径：${basis} · 固定费用 ${money(fixed)}元/年 · 投资 ${cost}元。`,
      50: summary,
    },
    {
      0: '敏感性：日售电量与度电贡献',
      2: `总投资 ${cost}元，年固定费用 ${money(fixed)}元。其余条件保持不变。`,
      5: '静态回收期（日售电量 × 度电贡献）',
      6: '日售电量',
      31: '≤ 5 年',
      32: '5–8 年',
      33: '> 8 年 / 无法回收',
      34: '经营盈亏平衡点',
      35: balance,
      36: zero === null ? '无平衡点' : fnum((100 * zero) / limit, 1) + '% 产能',
      37: '基准贡献 ' + rate(margin) + ' 元/度',
      38: '单因素影响（相对基准）',
      39: '变量',
      40: '回收期',
      41: '年 EBITDA',
      42: '较基准变化',
      63: '回收门槛｜' + threshold + '。' + verdict + '。',
    },
    {
      0: '风险：实际订单、接电与通行条件',
      2: '用合同、踏勘记录及供应商报价更新风险判断。',
      12: '核对班次和规模',
      37: '签约保底情景',
      38: locked ? '日保底 ' + fnum(v.contract) + ' 度' : '待核实保底订单',
      39: locked
        ? '年 EBITDA ' + money(locked.earn) + '元'
        : '暂无合同收益依据',
      40: '按实际可交付量核算',
      41: '可选处置动作',
      42: '① 订单不足时，分期建站',
      43: '② 评估与货源方共建',
      44: '③ 接入和通行不明时暂缓',
      45: '运营预警参考',
      46: threshold + '。经营平衡线：' + balance + ' / 日。',
    },
    { 43: fnum(cap), 44: '按投资估算', 59: time },
    {
      10: v.area + ' ㎡，边界及权属待核验',
      14: '拟接入 ' + v.power + ' kVA，待批复',
      18: locked
        ? '日保底 ' + fnum(v.contract) + ' 度，待核合同'
        : '待核实保底电量',
      22: spec,
      30: '估算 ' + cost + '元，待询价',
    },
    {
      0: '决议请求：明确下一阶段核查任务',
      2: '本次提交经营初筛。采购、建设与投资执行应另行审批。',
      9: spec,
      11: `投资暂估 ${cost}元；${verdict}。`,
      17: '取得新增车队需求、用地和供电条件后，再测扩建方案。',
      38: target === null ? '暂无回收线' : '低于 ' + needed,
      41: '低于 ' + rate(margin) + ' 元',
      44: zero === null ? '无平衡点' : '低于 ' + balance,
      46: '本轮重点：' + verdict + ' · 建设投资另审',
    },
  ]
  function fill(no, start, arr) {
    arr.forEach((value, i) => (values[no][start + i] = value))
  }
  fill(4, 5, [
    '需求依据',
    '台次/日',
    '单次电量',
    '日需求/度',
    '依据',
    ...cases.flatMap((c, j) => [
      ['保守', '基准', '乐观'][j],
      fnum(c.demand / v.unit, 1),
      v.unit + ' 度',
      fnum(c.demand),
      '情景假设',
    ]),
    '已签保底',
    '—',
    '—',
    locked ? fnum(v.contract) : '待核实',
    '合同复核',
    '基准交付',
    '—',
    '—',
    fnum(base.sold),
    '产能封顶',
  ])
  fill(6, 5, [
    '一、度电贡献（元/kWh）',
    '情景',
    '服务费',
    '变动成本',
    '度电贡献',
    ...cases.flatMap((c, j) => [
      ['保守', '基准', '乐观'][j],
      rate(c.fee),
      rate(v.variable),
      rate(c.net),
    ]),
    '电量电费',
    '转嫁',
    '待核实',
    '—',
  ])
  fill(7, 5, [
    '指标',
    '保守',
    '基准',
    '乐观',
    ...[
      ['日售电需求（度）', (c) => fnum(c.demand)],
      ['日交付量（度）', (c) => fnum(c.sold)],
      ['年售电量（万度）', (c) => fnum(c.annual, 1)],
      ['服务费（元/度）', (c) => rate(c.fee)],
      ['度电贡献（元）', (c) => rate(c.net)],
      ['年 EBITDA（万元）', (c) => fnum(c.earn, 1)],
      ['产能利用率', (c) => fnum(c.util, 1) + '%'],
      ['静态回收期', (c) => periodLabel(c.period)],
      ['项目 IRR', () => '待测算'],
      ['净现值 NPV', () => '待测算'],
    ].flatMap(([label, fn]) => [label, ...cases.map(fn)]),
  ])
  const margins = [-0.1, -0.05, 0, 0.05].map((delta) => margin + delta)
  fill(
    8,
    7,
    margins.map((x) => rate(x) + ' 元'),
  )
  const heat = new Map()
  ;[0.33, 0.5, 0.75, 1].forEach((mult, row) => {
    const sold = limit * mult
    const start = 11 + row * 5
    fill(8, start, [
      fnum(sold, 0) + ' 度',
      ...margins.map((net, j) => {
        const years = m.calc(sold, net + v.variable).period
        heat.set(
          start + j + 1,
          years === null || years > 8
            ? 'FCE3DF'
            : years > 5
              ? 'FFF1CE'
              : 'DDF4E9',
        )
        return periodLabel(years)
      }),
    ])
  })
  fill(
    8,
    43,
    shifts.flatMap((c, j) => [
      [
        '基准',
        '日交付 −20%',
        v.midFee >= 0.05 ? '服务费降 0.05' : '服务费降至零',
        '总投资 +10%',
        '年固定费 +10 万',
      ][j],
      periodLabel(c.period),
      fnum(c.earn, 1) + ' 万',
      fnum(c.earn - base.earn, 1) + ' 万',
    ]),
  )
  for (let n = 1; n <= 12; n++) {
    const name = 'ppt/slides/slide' + n + '.xml'
    const xml = await readXML(zip.file(name))
    if (n > 1)
      values[n][3] =
        '内部初筛 · ' + note + ' / ' + (v.source || '录入数据待复核')
    for (const node of allXML(xml, 't')) {
      const match = node.textContent.match(/^~(\d+)~$/)
      if (!match) continue
      const id = Number(match[1]),
        val = values[n][id]
      if (val == null) throw Error('缺少字段 ' + n + ' / ' + id)
      node.textContent = String(val)
      if (n === 8 && heat.has(id)) {
        const cell =
          node.closest('tc') ||
          node.parentElement.parentElement.parentElement.parentElement
        const color = firstXML(child(cell, 'tcPr'), 'srgbClr')
        if (color) color.setAttribute('val', heat.get(id))
      }
    }
    zip.file(name, new XMLSerializer().serializeToString(xml))
  }
  return new File(
    [await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })],
    v.name + '-单站投资评估.pptx',
  )
}
