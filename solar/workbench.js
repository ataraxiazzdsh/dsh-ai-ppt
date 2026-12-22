/*
 * 销售工作台的两条固定工作流。
 * 核心模型保持纯函数，页面只负责把每一步的问题呈现清楚。
 */
const workbenchCore = (() => {
  const clean = (value) => String(value ?? '').trim()
  const filled = (value) =>
    value !== '' && value != null && Number.isFinite(Number(value))
  const num = (value) => (filled(value) ? Number(value) : 0)
  const positive = (value) => filled(value) && Number(value) > 0
  const nonnegative = (value) => filled(value) && Number(value) >= 0
  const integer = (value) =>
    filled(value) && Number.isInteger(Number(value)) && Number(value) > 0
  const round = (value, digits = 0) => {
    const scale = 10 ** digits
    return Math.round((value + Number.EPSILON) * scale) / scale
  }

  const pitchRoles = [
    {
      id: '园区业主',
      tag: '盘活资源',
      desc: '关心场地利用、租户服务和合作边界',
      icon: 'building',
    },
    {
      id: '车队负责人',
      tag: '保障发车',
      desc: '关心按时出车、排队时长和补电成本',
      icon: 'truck',
    },
    {
      id: '场站运营商',
      tag: '提高周转',
      desc: '关心设备周转、度电收益和扩建节奏',
      icon: 'bolt',
    },
  ]
  const pitchScenarios = [
    { id: '园区集散', desc: '物流园、产业园内集中发车与回场' },
    { id: '矿区短倒', desc: '矿山、砂石场与堆场之间的短途倒运' },
    { id: '干线运输', desc: '高速干线、物流枢纽间的中长途运输' },
    { id: '港口接驳', desc: '港区闸口、堆场与集卡停靠点接驳' },
  ]
  const pitchPresets = [
    {
      id: 'pilot',
      name: '轻量试点',
      tag: '4 枪',
      desc: '先用少量桩验证车流和班次',
      bays: 4,
      guns: 4,
      kw: 240,
      pool: 720,
    },
    {
      id: 'standard',
      name: '园区标准',
      tag: '8 枪',
      desc: '适合园区集散与固定班次车队',
      bays: 8,
      guns: 8,
      kw: 240,
      pool: 1440,
    },
    {
      id: 'fast',
      name: '大功率快充',
      tag: '6 枪 · 400 kW',
      desc: '面向高时效重卡，缩短单车停留',
      bays: 6,
      guns: 6,
      kw: 400,
      pool: 1800,
    },
  ]
  const pitchThemes = [
    {
      id: 6,
      name: '能源红白',
      desc: '白底、深色标题与红色重点，适合正式汇报',
    },
    { id: 3, name: '原版蓝白', desc: '蓝白科技风，适合方案交流' },
  ]
  const pitchPainSuggestions = {
    园区业主: ['高峰时段排队', '场地利用率不高', '补能成本不透明', '担心占道与安全'],
    车队负责人: ['车辆排队耽误发车', '司机绕行距离太远', '单车补电成本偏高', '夜间补电不方便'],
    场站运营商: ['充电周转效率偏低', '设备利用率不足', '电力扩容边界不清', '运维压力大'],
  }
  const pitchGoalSuggestions = [
    '联合踏勘现场',
    '确认首批服务车队',
    '安排设备选型交流',
    '试点一条固定线路',
  ]

  const PITCH_STEPS = [
    {
      id: 'audience',
      label: '对象',
      title: '这次讲给谁听？',
      desc: '先确定坐在对面的人。同样是重卡补能，园区业主、车队和运营商关心的重点完全不同。',
    },
    {
      id: 'context',
      label: '来意',
      title: '这次拜访想聊清楚什么？',
      desc: '用几句话交代背景。说得越具体，后面的方案和讲稿越像是为这次会面准备的。',
    },
    {
      id: 'demand',
      label: '需求',
      title: '每天大概有多少车来补能？',
      desc: '先不用管复杂参数，只回答两个最直观的问题。右侧会立刻换算成每天需要交付的电量。',
    },
    {
      id: 'solution',
      label: '方案',
      title: '准备拿什么产品和配置来交流？',
      desc: '先写已经核实的产品事实，再选一个接近的起步配置。正式选型可以等踏勘后再定。',
    },
    {
      id: 'materials',
      label: '资料',
      title: '有没有现场照片或补充资料？',
      desc: '这一步可以跳过。上传的现场、布局或设备图片会替换方案里的示意配图，让内容更贴近客户。',
    },
    {
      id: 'preview',
      label: '预览',
      title: '看一看，这份方案可以怎么讲',
      desc: '确认内容与风格后生成 9 页宣讲稿。生成后仍可在编辑器里逐页修改，也可以继续让 AI 调整。',
    },
  ]

  function pitchBlank() {
    return {
      data: {
        client: '',
        speaker: '',
        role: '',
        scenario: '',
        pain: '',
        goal: '',
        brand: '',
        selling: '',
        fleetTrips: '',
        charge: '',
        bays: '',
        guns: '',
        kw: '',
        pool: '',
        configKey: '',
      },
      attachments: [],
      step: 0,
      theme: 6,
      demo: false,
    }
  }

  function pitchSample() {
    return {
      data: {
        client: '示范物流园',
        speaker: '重卡补能项目组',
        role: '园区业主',
        scenario: '园区集散',
        pain: '高峰排队、空闲时段利用不足',
        goal: '联合踏勘，确认首批服务车队和接入条件',
        brand: '大功率直流充电系统',
        selling: '按车辆到站节奏分配功率，支持分期扩容',
        fleetTrips: 60,
        charge: 200,
        bays: 8,
        guns: 8,
        kw: 240,
        pool: 1440,
        configKey: 'standard',
      },
      attachments: [],
      step: 0,
      theme: 6,
      demo: true,
    }
  }

  function pitchPreset(key) {
    return pitchPresets.find((item) => item.id === key) || null
  }

  function pitchDaily(data) {
    return positive(data.fleetTrips) && positive(data.charge)
      ? num(data.fleetTrips) * num(data.charge)
      : 0
  }

  function recommendPitchConfig(data) {
    const daily = pitchDaily(data)
    if (!daily) return 'standard'
    if (daily <= 10000) return 'pilot'
    if (daily <= 30000) return 'standard'
    return 'fast'
  }

  function pitchIssue(data, step) {
    if (step === 0) {
      if (!pitchRoles.some((item) => item.id === data.role))
        return '请先选择这次宣讲的听众角色。'
      if (!clean(data.client)) return '请填写客户或项目名称。'
      if (!clean(data.speaker)) return '请填写汇报单位或汇报人。'
      return ''
    }
    if (step === 1) {
      if (!pitchScenarios.some((item) => item.id === data.scenario))
        return '请选择一个最接近的运营场景。'
      if (!clean(data.pain)) return '请用一句话写下客户最关心的问题。'
      if (!clean(data.goal)) return '请写下本次沟通希望推动的事项。'
      return ''
    }
    if (step === 2) {
      if (!positive(data.fleetTrips) || !Number.isInteger(Number(data.fleetTrips)))
        return '日均补能车次请填写大于 0 的整数。'
      if (!positive(data.charge)) return '单次补能请填写大于 0 的度数。'
      return ''
    }
    if (step === 3) {
      if (!clean(data.brand)) return '请填写准备交流的产品、品牌或型号。'
      if (!clean(data.selling)) return '请写下一条已经核实的卖点或服务承诺。'
      if (!data.configKey) return '请选择一个起步配置；还不确定时可以先按需求采用推荐。'
      if (data.configKey === 'custom') {
        if (!integer(data.bays)) return '泊位数量请填写大于 0 的整数。'
        if (!integer(data.guns)) return '充电枪数量请填写大于 0 的整数。'
        if (!positive(data.kw)) return '单枪额定功率请填写大于 0 的数值。'
        if (!positive(data.pool)) return '整站并发功率请填写大于 0 的数值。'
      }
      const preset = pitchPreset(data.configKey)
      if (!preset && data.configKey !== 'custom')
        return '配置选项已失效，请重新选择。'
      const guns = num(data.guns),
        kw = num(data.kw),
        pool = num(data.pool)
      if (pool > guns * kw + 1e-9)
        return '整站并发功率不能超过全部充电枪额定功率之和，请检查配置。'
      const daily = pitchDaily(data)
      if (daily > pool * 24 + 1e-9)
        return '按当前配置即使全天满功率也接不住这个日需求，请选择更大的配置，或核对车流与单次补能。'
      return ''
    }
    if (step >= PITCH_STEPS.length - 1) {
      for (let i = 0; i < PITCH_STEPS.length - 1; i++) {
        const issue = pitchIssue(data, i)
        if (issue) return issue
      }
    }
    return ''
  }

  function pitchValues(data) {
    return {
      client: clean(data.client),
      speaker: clean(data.speaker),
      role: data.role,
      scenario: data.scenario,
      pain: clean(data.pain),
      goal: clean(data.goal),
      brand: clean(data.brand),
      selling: clean(data.selling),
      fleetTrips: num(data.fleetTrips),
      charge: num(data.charge),
      bays: num(data.bays),
      guns: num(data.guns),
      kw: num(data.kw),
      pool: num(data.pool),
    }
  }

  const investLabels = {
    equipment: '充电设备',
    power: '配电与接入',
    civil: '土建与配套',
    pre: '前期及其他',
  }
  const INVEST_STEPS = [
    {
      id: 'project',
      label: '项目',
      title: '先给这个项目起个名字',
      desc: '从最基本的信息开始。后面每一步只补充一个主题，已填内容会自动保存。',
    },
    {
      id: 'site',
      label: '场地',
      title: '场地有多大，电从哪里来？',
      desc: '先记下两个边界条件：可用场地面积，以及准备向供电部门申请多大容量。',
    },
    {
      id: 'build',
      label: '配置',
      title: '一期准备装多少桩、多少枪？',
      desc: '先按初步设想填写。单枪功率是设备额定值，整站并发功率还要受配电容量限制。',
    },
    {
      id: 'revenue',
      label: '车流',
      title: '车会来多少，每次收多少服务费？',
      desc: '这里先填一个基准判断。系统会自动生成保守与乐观情景，也可以展开后单独调整。',
    },
    {
      id: 'capex',
      label: '投资',
      title: '一期建设大概要投多少钱？',
      desc: '先按四个大项填写即可。如果手上有报价单，再展开成七项明细；暂未发生的费用可以填 0。',
    },
    {
      id: 'opex',
      label: '费用',
      title: '一年固定支出大概有多少？',
      desc: '只填与经营直接相关的年度固定费用。购电电费默认按原价转嫁，不在这里重复填写。',
    },
    {
      id: 'evidence',
      label: '依据',
      title: '还有哪些判断依据或现场资料？',
      desc: '这一页都可以跳过。记录车队、竞争和保底合同信息，或者上传现场照片与报价资料，帮助后续复核。',
    },
    {
      id: 'result',
      label: '测算',
      title: '先看结论，再决定要不要继续深入',
      desc: '下面是按当前假设得到的稳态初筛。它用来判断值不值得继续投入时间，不替代正式可研与报价。',
    },
  ]

  function investBlank() {
    return {
      data: {
        name: '',
        place: '',
        owner: '',
        source: '',
        area: '',
        power: '',
        bays: '',
        guns: '',
        kw: '',
        pool: '',
        hours: 17,
        days: 330,
        trips: '',
        unit: '',
        fee: '',
        years: 5,
        variable: 0.05,
        advanced: false,
        low: '',
        lowFee: '',
        high: '',
        highFee: '',
        contract: '',
        fleet: '',
        compete: '',
        near: '',
        capexDetail: false,
        equipment: '',
        grid: '',
        line: '',
        ground: '',
        roof: '',
        other: '',
        design: '',
        basic: '',
        rent: '',
        service: '',
        pay: '',
      },
      attachments: [],
      step: 0,
      theme: 6,
      demo: false,
    }
  }

  function investSample() {
    return {
      data: {
        name: '示范物流园重卡充电站',
        place: '示范物流园北门',
        owner: '重卡补能项目组',
        source: '演示假设，仅供试算',
        area: 2800,
        power: 1800,
        bays: 8,
        guns: 8,
        kw: 240,
        pool: 1440,
        hours: 17,
        days: 365,
        trips: 150,
        unit: 200,
        fee: 0.35,
        years: 5,
        variable: 0.05,
        advanced: true,
        low: 16200,
        lowFee: 0.3,
        high: 52800,
        highFee: 0.4,
        contract: '',
        fleet: '固定班次与车辆备案待核实',
        compete: '周边竞站数量与距离待核实',
        near: '临近园区高速出入口，实际距离待核实',
        capexDetail: true,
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
      },
      attachments: [],
      step: 0,
      theme: 6,
      demo: true,
    }
  }

  function investCapexGroups(data) {
    const sum = (keys) =>
      keys.some((key) => filled(data[key]))
        ? keys.reduce((total, key) => total + num(data[key]), 0)
        : ''
    return {
      equipment: filled(data.equipment) ? num(data.equipment) : '',
      power: sum(['grid', 'line']),
      civil: sum(['ground', 'roof', 'other']),
      pre: filled(data.design) ? num(data.design) : '',
    }
  }

  function investCapexTotal(data) {
    return [
      'equipment',
      'grid',
      'line',
      'ground',
      'roof',
      'other',
      'design',
    ].reduce((total, key) => total + num(data[key]), 0)
  }

  function investOpexTotal(data) {
    return ['basic', 'rent', 'service', 'pay'].reduce(
      (total, key) => total + num(data[key]),
      0,
    )
  }

  function investValues(data) {
    const trips = num(data.trips),
      unit = num(data.unit),
      fee = num(data.fee),
      mid = round(trips * unit, 6)
    const advanced = !!data.advanced
    return {
      name: clean(data.name),
      place: clean(data.place),
      source: clean(data.source),
      owner: clean(data.owner),
      area: num(data.area),
      power: num(data.power),
      bays: num(data.bays),
      guns: num(data.guns),
      kw: num(data.kw),
      pool: num(data.pool),
      hours: num(data.hours),
      days: num(data.days),
      trips,
      unit,
      fee,
      years: num(data.years),
      variable: num(data.variable),
      low: advanced && positive(data.low) ? num(data.low) : round(mid * 0.7, 6),
      lowFee: advanced && nonnegative(data.lowFee) ? num(data.lowFee) : fee,
      mid,
      midFee: fee,
      high:
        advanced && positive(data.high) ? num(data.high) : round(mid * 1.3, 6),
      highFee: advanced && nonnegative(data.highFee) ? num(data.highFee) : fee,
      contract: clean(data.contract) === '' ? '' : num(data.contract),
      fleet: clean(data.fleet),
      compete: clean(data.compete),
      near: clean(data.near),
      equipment: num(data.equipment),
      grid: num(data.grid),
      line: num(data.line),
      ground: num(data.ground),
      roof: num(data.roof),
      other: num(data.other),
      design: num(data.design),
      basic: num(data.basic),
      rent: num(data.rent),
      service: num(data.service),
      pay: num(data.pay),
    }
  }

  function investIssue(data, step) {
    if (step === 0) {
      if (!clean(data.name)) return '请填写项目或站点名称。'
      if (!clean(data.place)) return '请填写站点地址或位置描述。'
      if (!clean(data.owner)) return '请填写汇报人或负责团队。'
      return ''
    }
    if (step === 1) {
      if (!positive(data.area)) return '场地面积请填写大于 0 的数值。'
      if (!positive(data.power)) return '拟接入容量请填写大于 0 的数值。'
      return ''
    }
    if (step === 2) {
      if (!integer(data.bays)) return '泊位数量请填写大于 0 的整数。'
      if (!integer(data.guns)) return '充电枪数量请填写大于 0 的整数。'
      if (!positive(data.kw)) return '单枪额定功率请填写大于 0 的数值。'
      if (!positive(data.pool)) return '整站并发功率请填写大于 0 的数值。'
      if (num(data.pool) > num(data.guns) * num(data.kw) + 1e-9)
        return '整站并发功率不能超过全部充电枪额定功率之和。'
      if (num(data.pool) > num(data.power) + 1e-9)
        return '整站并发功率超过了拟接入容量，请核对配电边界或额外电源。'
      if (!positive(data.hours) || num(data.hours) > 24)
        return '日等效满功率时长请填写大于 0 且不超过 24 的数值。'
      if (!integer(data.days) || num(data.days) > 366)
        return '年有效运营天数请填写 1 至 366 的整数。'
      return ''
    }
    if (step === 3) {
      if (!integer(data.trips)) return '日均补能车次请填写大于 0 的整数。'
      if (!positive(data.unit)) return '单次补能请填写大于 0 的度数。'
      if (!nonnegative(data.fee)) return '服务费请填写不小于 0 的数值。'
      if (!positive(data.years) || num(data.years) > 30)
        return '目标回收期请填写大于 0 且不超过 30 的数值。'
      if (!nonnegative(data.variable) || num(data.variable) >= 1)
        return '线损及支付等变动成本请填写 0 至 1 之间的数值（元/度）。'
      const values = investValues(data)
      if (data.advanced) {
        if (!(positive(values.low) && positive(values.high)))
          return '保守与乐观情景的日需求都必须大于 0。'
        if (!(values.low <= values.mid && values.mid <= values.high))
          return '三档日需求应满足：保守 ≤ 基准 ≤ 乐观。请检查情景值。'
        if (!(nonnegative(data.lowFee) && nonnegative(data.highFee)))
          return '保守与乐观情景的服务费需要填写完整的非负数值。'
        if (!(values.lowFee <= values.midFee && values.midFee <= values.highFee))
          return '三档服务费应满足：保守 ≤ 基准 ≤ 乐观。请检查情景值。'
      }
      return ''
    }
    if (step === 4) {
      if (data.capexDetail) {
        const names = {
          equipment: '充电设备',
          grid: '配电设备',
          line: '外线接入',
          ground: '地面硬化',
          roof: '雨棚排水',
          other: '消防配套',
          design: '前期及系统',
        }
        for (const [key, label] of Object.entries(names))
          if (!nonnegative(data[key]))
            return label + '请填写不小于 0 的金额；未发生请填 0。'
        if (!(investCapexTotal(data) > 0))
          return '一期建设总投资必须大于 0，请至少填写一项实际支出。'
      } else {
        const groups = investCapexGroups(data)
        for (const [key, label] of Object.entries(investLabels))
          if (!nonnegative(groups[key]))
            return label + '请填写不小于 0 的金额；未发生请填 0。'
        if (!(investCapexTotal(data) > 0))
          return '一期建设总投资必须大于 0，请至少填写一项实际支出。'
      }
      return ''
    }
    if (step === 5) {
      const names = {
        basic: '基本电费',
        rent: '场地租金',
        service: '运维与备件',
        pay: '人工与管理',
      }
      for (const [key, label] of Object.entries(names))
        if (!nonnegative(data[key]))
          return label + '请填写不小于 0 的年度金额；没有请填 0。'
      return ''
    }
    if (step === 6) {
      if (clean(data.contract) !== '' && !nonnegative(data.contract))
        return '已签日保底电量可以留空，或填写不小于 0 的度数。'
      return ''
    }
    if (step >= INVEST_STEPS.length - 1) {
      for (let i = 0; i < INVEST_STEPS.length - 1; i++) {
        const issue = investIssue(data, i)
        if (issue) return issue
      }
    }
    return ''
  }

  return {
    pitchRoles,
    pitchScenarios,
    pitchPresets,
    pitchThemes,
    pitchPainSuggestions,
    pitchGoalSuggestions,
    PITCH_STEPS,
    INVEST_STEPS,
    pitchBlank,
    pitchSample,
    pitchPreset,
    pitchDaily,
    recommendPitchConfig,
    pitchIssue,
    pitchValues,
    investLabels,
    investBlank,
    investSample,
    investCapexGroups,
    investCapexTotal,
    investOpexTotal,
    investValues,
    investIssue,
  }
})()

const workbench = (() => {
  const C = workbenchCore
  const MAX_IMAGES = 4
  const MAX_FILES = 8
  const MAX_IMAGE_BYTES = 25 * 1024 * 1024
  const MAX_DOC_BYTES = 40 * 1024 * 1024
  const DOC_EXTENSIONS = new Set([
    'pdf',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'txt',
    'csv',
  ])
  const PITCH_IMAGE_SLOTS = [
    '第 2 页 · 场景判断',
    '第 4 页 · 场地与通行',
    '第 5 页 · 产品与配置',
    '第 7 页 · 运营验证',
  ]
  const ICONS = {
    building:
      '<path d="M4 21V5l8-3v19M12 9h8v12M7 7h2M7 11h2M7 15h2M15 13h2M15 17h2"/>',
    truck:
      '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    bolt: '<path d="m13 2-8 12h6l-1 8 9-13h-6z"/>',
    upload: '<path d="M12 16V4m0 0L7 9m5-5 5 5M4 17v3h16v-3"/>',
    file: '<path d="M5 2h9l5 5v15H5zM14 2v5h5M8 13h8M8 17h6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6zM8.5 12l2.4 2.4 4.8-5"/>',
    money: '<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5 12 12l3.5-3.5M8 12h8M8 15h8M12 12v6"/>',
  }
  const glyph = (name) =>
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (ICONS[name] || ICONS.file) +
    '</svg>'
  const pad2 = (n) => String(n).padStart(2, '0')
  const fmt = (value, digits = 2) =>
    Number(value).toLocaleString('en-US', {
      maximumFractionDigits: digits,
    })
  const money = (value) => fmt(Number(value) || 0, 2)
  const escAttr = (value) => esc(value)
  const storageKey = (kind) => 'workbench-' + kind + '-v1'
  let saveTimer = null

  function uid() {
    return (
      crypto.randomUUID?.().slice(0, 8) ||
      Math.random().toString(36).slice(2, 10)
    )
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes)) return ''
    if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB'
    return (bytes / 1024 / 1024).toFixed(1) + ' MB'
  }

  function loadDraft(kind, options) {
    const blank = kind === 'pitch' ? C.pitchBlank() : C.investBlank()
    let loaded = null
    try {
      const raw = JSON.parse(solarStore.getItem(storageKey(kind)) || 'null')
      if (raw?.data && typeof raw.data === 'object') loaded = raw
    } catch {}
    if (!loaded) {
      if (kind === 'pitch' && options.theme != null) blank.theme = options.theme
      return blank
    }
    const draft = {
      ...blank,
      ...loaded,
      data: { ...blank.data, ...loaded.data },
      attachments: Array.isArray(loaded.attachments) ? loaded.attachments : [],
    }
    const steps = kind === 'pitch' ? C.PITCH_STEPS : C.INVEST_STEPS
    draft.step = Math.min(
      Math.max(Number.isInteger(draft.step) ? draft.step : 0, 0),
      steps.length - 1,
    )
    if (kind === 'pitch' && options.theme != null) draft.theme = options.theme
    if (kind === 'invest') draft.theme = 6
    return draft
  }

  async function compressImage(file) {
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = () => reject(Error('图片无法读取'))
        image.src = url
      })
      const sourceW = image.naturalWidth || image.width
      const sourceH = image.naturalHeight || image.height
      if (!sourceW || !sourceH) throw Error('图片尺寸无效')
      const maxSide = 1440
      const scale = Math.min(1, maxSide / Math.max(sourceW, sourceH))
      const width = Math.max(1, Math.round(sourceW * scale))
      const height = Math.max(1, Math.round(sourceH * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw Error('浏览器无法处理该图片')
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, width, height)
      context.drawImage(image, 0, 0, width, height)
      const data = canvas.toDataURL('image/jpeg', 0.8)
      if (!data.startsWith('data:image/jpeg')) throw Error('图片格式不受支持')
      return {
        id: uid(),
        kind: 'image',
        name: file.name,
        bytes: file.size,
        width,
        height,
        ratio: width / height,
        data,
      }
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  function pitchDeckFromDraft(draft) {
    const deck = pitch(C.pitchValues(draft.data), draft.theme)
    const photoSlots = [1, 3, 4, 6]
    deck.photos = {}
    deck.source = '销售工作台 · 制作宣讲'
    deck.workflow = { kind: 'pitch', demo: !!draft.demo }
    const images = draft.attachments.filter(
      (item) => item.kind === 'image' && item.data,
    )
    images.slice(0, MAX_IMAGES).forEach((item, index) => {
      const key = 'user-photo-' + item.id
      const picture = { data: item.data, ratio: item.width / item.height }
      truckPics[key] = picture
      deck.photos[key] = picture
      const target = deck.pages[photoSlots[index]]
      if (target) {
        target.photo = key
        target.customPhoto = true
      }
    })
    const docs = draft.attachments.filter((item) => item.kind === 'file')
    if (docs.length) {
      const last = deck.pages[deck.pages.length - 1]
      last.notes =
        (last.notes || '') +
        '\n\n本次携带的参考资料（仅登记清单，未嵌入正文）：' +
        docs.map((item) => item.name).join('、') +
        '。'
    }
    return deck
  }

  function open(kind, options = {}) {
    clearTimeout(saveTimer)
    const isPitch = kind === 'pitch'
    const guides = isPitch ? C.PITCH_STEPS : C.INVEST_STEPS
    const last = guides.length - 1
    let draft = loadDraft(kind, options)
    let step = draft.step
    let reached = Math.max(step, Number(draft.reached) || 0)
    let dirty = false
    let processing = false
    let openDetails = !isPitch && !!draft.data.advanced
    const wrap = frame('home')
    wrap.classList.add('wfWrap')
    const meta = isPitch
      ? {
          cls: 'pitch',
          tag: '固定工作流 01　·　客户交流',
          title: '制作宣讲',
          sub: '从对象到方案，6 步完成一份可讲、可改的客户宣讲稿。',
          example: '载入示例',
        }
      : {
          cls: 'invest',
          tag: '固定工作流 02　·　内部投决',
          title: '进入测算',
          sub: '先建框架，再补数字，8 步完成单站投资初筛。',
          example: '载入示例数据',
        }
    wrap.innerHTML = `<div class="wf wf-${meta.cls}">
 <header class="wfHead">
  <div class="wfHeadMain"><button type="button" class="wfBack" id="wfBack">←　返回销售工作台</button><div class="wfHeadTitle"><span>${meta.tag}</span><h1>${meta.title}</h1><p>${meta.sub}</p></div></div>
  <div class="wfHeadActions"><button type="button" class="secondary" id="wfExample">${meta.example}</button><button type="button" class="secondary" id="wfReset">新项目</button></div>
 </header>
 <div class="wfSteps" id="wfSteps" aria-label="工作流进度"></div>
 <div class="wfGrid">
  <section class="wfCard" aria-live="polite">
   <div class="wfCardHead"><span id="wfKicker"></span><h2 id="wfTitle"></h2><p id="wfDesc"></p></div>
   <div id="wfDemo"></div>
   <div class="wfBody" id="wfBody"></div>
   <div class="wfError" id="wfError" role="alert"></div>
   <div class="wfCardFoot"><button type="button" class="secondary" id="wfPrev">←　上一步</button><span id="wfSaved">草稿保存在当前本机</span><button type="button" class="primary" id="wfNext">下一步　→</button></div>
  </section>
  <div class="wfSide" id="wfSide"></div>
 </div>
</div>`
    const bodyEl = document.querySelector('#wfBody')
    const errorEl = document.querySelector('#wfError')
    const savedEl = document.querySelector('#wfSaved')
    const previewEl = document.querySelector('#wfNext')
    const titleEl = document.querySelector('#wfTitle')
    const descEl = document.querySelector('#wfDesc')
    const kickerEl = document.querySelector('#wfKicker')
    const demoEl = document.querySelector('#wfDemo')
    const sideEl = document.querySelector('#wfSide')
    const stepsEl = document.querySelector('#wfSteps')

    function saveDraft() {
      try {
        draft.updatedAt = Date.now()
        solarStore.setItem(storageKey(kind), JSON.stringify(draft))
        savedEl.textContent = '✓ 草稿已自动保存到本机'
      } catch {
        savedEl.textContent = '图片较大，刷新前请先生成作品'
      }
    }
    function scheduleSave() {
      savedEl.textContent = '正在保存草稿…'
      clearTimeout(saveTimer)
      saveTimer = setTimeout(saveDraft, 280)
    }
    function issueAt(index) {
      return isPitch
        ? C.pitchIssue(draft.data, index)
        : C.investIssue(draft.data, index)
    }
    function showError(message) {
      errorEl.innerHTML = message
        ? '<span>' +
          glyph('shield') +
          '</span><p>' +
          esc(message) +
          '</p>'
        : ''
    }
    function setStep(next) {
      step = Math.min(last, Math.max(0, next))
      draft.step = step
      reached = Math.max(reached, step)
      draft.reached = reached
      if (!isPitch && guides[step].id === 'revenue')
        openDetails = !!draft.data.advanced
      renderStep()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    function renderSteps() {
      stepsEl.innerHTML = guides
        .map((guide, index) => {
          const ok =
            index <= reached && index !== step && issueAt(index) === ''
          return `<button type="button" data-go="${index}" class="${index === step ? 'current' : ''} ${ok ? 'done' : ''}" ${index === step ? 'aria-current="step"' : ''}><span>${ok ? glyph('check') : pad2(index + 1)}</span><b>${guide.label}</b></button>`
        })
        .join('')
    }
    function demandCallout() {
      const daily = C.pitchDaily(draft.data)
      if (!daily)
        return `<div class="wfCalcIcon">${glyph('bolt')}</div><div><small>日补能需求</small><b>填入车次和单次补能后自动计算</b></div>`
      return `<div class="wfCalcIcon">${glyph('bolt')}</div><div><small>换算后的日补能需求</small><b>${fmt(daily, 1)} <i>度 / 日</i></b><p>${fmt(draft.data.fleetTrips, 0)} 车次 × ${fmt(draft.data.charge, 1)} 度/车次</p></div>`
    }
    function revenueCallout() {
      const d = draft.data,
        mid = C.investValues({ ...d, advanced: false }).mid
      if (!mid)
        return `<div class="wfCalcIcon">${glyph('bolt')}</div><div><small>基准日需求</small><b>填入车次和单次补能后自动计算</b></div>`
      const margin =
        filledValue(d.fee) && filledValue(d.variable)
          ? Number(d.fee) - Number(d.variable)
          : null
      return `<div class="wfCalcIcon">${glyph('bolt')}</div><div><small>基准日需求</small><b>${fmt(mid, 1)} <i>度 / 日</i></b><p>${fmt(d.trips, 0)} 车次 × ${fmt(d.unit, 1)} 度/车次${margin == null ? '' : '　·　扣变动成本后约 ' + fmt(margin, 3) + ' 元/度'}</p></div>`
    }
    function filledValue(value) {
      return (
        value !== '' && value != null && Number.isFinite(Number(value))
      )
    }
    function updateComputed() {
      const guide = guides[step]
      if (isPitch && guide.id === 'demand') {
        const box = document.querySelector('#wfDemandOut')
        if (box) box.innerHTML = demandCallout()
      }
      if (!isPitch && guide.id === 'revenue') {
        const box = document.querySelector('#wfRevenueOut')
        if (box) box.innerHTML = revenueCallout()
      }
      if (!isPitch && guide.id === 'capex') {
        const total = document.querySelector('#wfCapexTotal')
        if (total) total.textContent = money(C.investCapexTotal(draft.data))
      }
      if (!isPitch && guide.id === 'opex') {
        const total = document.querySelector('#wfOpexTotal')
        if (total) total.textContent = money(C.investOpexTotal(draft.data))
      }
    }
    function sideRow(label, value, tone = '') {
      return `<div class="wfSideRow ${tone}"><span>${label}</span><b>${value || '待填写'}</b></div>`
    }
    function renderSide() {
      const d = draft.data
      const done = guides
        .slice(0, last)
        .filter((_, index) => index <= reached && issueAt(index) === '').length
      if (isPitch) {
        const role = C.pitchRoles.find((item) => item.id === d.role)
        const preset = C.pitchPreset(d.configKey)
        const daily = C.pitchDaily(d)
        const images = draft.attachments.filter(
          (item) => item.kind === 'image',
        ).length
        const configLabel = preset
          ? preset.name + ' · ' + preset.guns + ' 枪 × ' + preset.kw + ' kW'
          : d.configKey === 'custom' && filledValue(d.guns) && filledValue(d.kw)
            ? '自定义 · ' + fmt(d.guns, 0) + ' 枪 × ' + fmt(d.kw, 0) + ' kW'
            : '待选择'
        sideEl.innerHTML = `<div class="wfSidePanel"><div class="wfSideHead"><div><small>方案雏形</small><b>${done} / ${last} 项已就绪</b></div><div class="wfRing" style="--p:${Math.round((done / last) * 100)}"><span>${Math.round((done / last) * 100)}%</span></div></div>
 <div class="wfSummary">
  ${sideRow('客户 / 项目', esc(d.client || ''))}
  ${sideRow('听众角色', esc(d.role || ''))}
  ${sideRow('运营场景', esc(d.scenario || ''))}
  ${sideRow('日补能需求', daily ? fmt(daily, 0) + ' 度 / 日' : '', daily ? 'accent' : '')}
  ${sideRow('起步配置', esc(configLabel))}
  ${sideRow('项目图片', images ? '已关联 ' + images + ' 张' : '', images ? 'accent' : '')}
 </div>
 <div class="wfSideTip"><span>${glyph('bolt')}</span><div><b>${role ? '本次沟通的主线' : '为什么先问听众？'}</b><p>${role ? esc(role.desc) + '。后面的页面和讲稿会围绕这个角色组织。' : '同一套设备，对园区业主、车队负责人和场站运营商要讲的重点不同。选定角色后，方案会自动换一套说服逻辑。'}</p></div></div>
 <div class="wfSideFootnote">最终生成 9 页可编辑宣讲稿，含逐页讲稿备注。</div></div>`
        return
      }
      const values = C.investValues(d)
      const capexReady = issueAt(4) === '' && issueAt(5) === ''
      const revenueReady = issueAt(3) === ''
      let model = null
      if (capexReady && revenueReady) {
        try {
          model = calcStation(values)
        } catch {}
      }
      const cap = C.investCapexTotal(d)
      const ebitda =
        model && Number.isFinite(model.base.earn) ? fmt(model.base.earn, 1) + ' 万' : ''
      const payback =
        model && model.base.period != null
          ? periodLabel(model.base.period)
          : ''
        sideEl.innerHTML = `<div class="wfSidePanel"><div class="wfSideHead"><div><small>测算快照</small><b>${done} / ${last} 项已就绪</b></div><div class="wfRing" style="--p:${Math.round((done / last) * 100)}"><span>${Math.round((done / last) * 100)}%</span></div></div>
 <div class="wfSummary">
  ${sideRow('项目', esc(d.name || ''))}
  ${sideRow('一期总投资', cap > 0 ? money(cap) + ' 万元' : '', cap > 0 ? 'accent' : '')}
  ${sideRow('年固定费用', C.investOpexTotal(d) > 0 ? money(C.investOpexTotal(d)) + ' 万元' : '')}
  ${sideRow('基准年 EBITDA', ebitda, ebitda ? 'accent' : '')}
  ${sideRow('静态回收期', payback, payback ? 'accent' : '')}
 </div>
 <div class="wfSideTip"><span>${glyph('shield')}</span><div><b>先粗后细，不急着一次填完</b><p>${guides[step].id === 'result' ? '当前结果按稳态经营测算。需要看 IRR、现金流、融资和税费时，可另开独立的详细财务模型。' : '每一步只处理一个主题。技术、投资和收入假设都可以返回修改，右侧结论会跟着重算。'}</p></div></div>
 <div class="wfSideFootnote">初筛未计税费、融资、爬坡与设备更新，不替代正式可研。</div></div>`
    }

    function textField(
      label,
      name,
      {
        placeholder = '',
        maxlength = 40,
        required = false,
        hint = '',
        wide = false,
      } = {},
    ) {
      return `<label class="wfField ${wide ? 'wide' : ''}"><span class="wfFieldLabel">${label}${required ? '<em>必填</em>' : '<em class="optional">可选</em>'}</span><div class="wfControl"><input data-field="${name}" value="${escAttr(draft.data[name] ?? '')}" placeholder="${escAttr(placeholder)}" maxlength="${maxlength}" autocomplete="off"></div>${hint ? `<small>${hint}</small>` : ''}</label>`
    }
    function textareaField(
      label,
      name,
      {
        placeholder = '',
        maxlength = 80,
        required = false,
        hint = '',
      } = {},
    ) {
      return `<label class="wfField"><span class="wfFieldLabel">${label}${required ? '<em>必填</em>' : '<em class="optional">可选</em>'}</span><div class="wfControl"><textarea rows="2" data-field="${name}" placeholder="${escAttr(placeholder)}" maxlength="${maxlength}">${esc(draft.data[name] ?? '')}</textarea></div>${hint ? `<small>${hint}</small>` : ''}</label>`
    }
    function numberField(
      label,
      name,
      {
        unit = '',
        placeholder = '',
        min = 0,
        step = 'any',
        required = true,
        hint = '',
        symbol = '',
      } = {},
    ) {
      return `<label class="wfField"><span class="wfFieldLabel">${label}${required ? '<em>必填</em>' : '<em class="optional">可选</em>'}</span><div class="wfControl">${symbol ? `<i class="wfPrefix">${symbol}</i>` : ''}<input type="number" inputmode="decimal" data-field="${name}" value="${escAttr(draft.data[name] ?? '')}" placeholder="${escAttr(placeholder)}" min="${min}" step="${step}">${unit ? `<span class="wfUnit">${unit}</span>` : ''}</div>${hint ? `<small>${hint}</small>` : ''}</label>`
    }
    function chips(field, values) {
      const current = String(draft.data[field] ?? '').trim()
      return (
        '<div class="wfChips">' +
        values
          .map(
            (value) =>
              `<button type="button" class="${current === value ? 'on' : ''}" data-set-field="${field}" data-set-value="${escAttr(value)}">${esc(value)}</button>`,
          )
          .join('') +
        '</div>'
      )
    }

    function pitchBody(index) {
      const d = draft.data,
        guide = guides[index]
      if (guide.id === 'audience') {
        return `<div class="wfSectionLabel"><span>听众角色</span><small>单选，决定整份方案的讲述主线</small></div>
 <div class="wfRoleGrid">${C.pitchRoles
   .map(
     (role) =>
       `<button type="button" class="wfRole ${d.role === role.id ? 'on' : ''}" data-set="role" data-value="${role.id}"><span class="wfRoleIcon">${glyph(role.icon)}</span><span class="wfRoleText"><small>${role.tag}</small><b>${role.id}</b><em>${role.desc}</em></span><i class="wfChoiceCheck">${glyph('check')}</i></button>`,
   )
   .join('')}</div>
 <div class="wfFieldGrid two">${textField('客户 / 项目名称', 'client', { placeholder: '例如：临港物流园', maxlength: 24, required: true, hint: '会出现在封面与方案标题' })}${textField('汇报单位 / 姓名', 'speaker', { placeholder: '例如：华东区销售团队', maxlength: 24, required: true, hint: '会出现在封面署名位置' })}</div>`
      }
      if (guide.id === 'context') {
        const pains =
          C.pitchPainSuggestions[d.role] ||
          C.pitchPainSuggestions['园区业主']
        return `<div class="wfSectionLabel"><span>运营场景</span><small>选最接近的一种</small></div>
 <div class="wfScenarioGrid">${C.pitchScenarios
   .map(
     (scene) =>
       `<button type="button" class="wfScenario ${d.scenario === scene.id ? 'on' : ''}" data-set="scenario" data-value="${scene.id}"><b>${scene.id}</b><small>${scene.desc}</small><i>${glyph('check')}</i></button>`,
   )
   .join('')}</div>
 <div class="wfPromptBlock"><div class="wfSectionLabel"><span>客户现在最关心什么？</span><small>点选常见问题，或直接写成自己的话</small></div>${textareaField('客户痛点 / 当前问题', 'pain', { placeholder: '例如：晚高峰车辆集中回场，现有枪位排队严重', maxlength: 70, required: true })}${chips('pain', pains)}</div>
 <div class="wfPromptBlock"><div class="wfSectionLabel"><span>这次沟通希望推动什么？</span><small>写一个具体、可推进的小目标</small></div>${textareaField('本次拜访目标', 'goal', { placeholder: '例如：约定下周现场踏勘，并确认首批进入场站的车队', maxlength: 70, required: true })}${chips('goal', C.pitchGoalSuggestions)}</div>`
      }
      if (guide.id === 'demand') {
        return `<div class="wfBigNumbers two">
 <label class="wfBigNumber"><span class="wfBigIcon">${glyph('truck')}</span><span class="wfFieldLabel">平均每天来补能的重卡<em>必填</em></span><div><input type="number" inputmode="numeric" data-field="fleetTrips" value="${escAttr(d.fleetTrips)}" placeholder="例如 60" min="1" step="1"><i>车次 / 日</i></div><small>指实际进站补电的车次，不是车队名册上的车辆总数。</small></label>
 <label class="wfBigNumber"><span class="wfBigIcon">${glyph('bolt')}</span><span class="wfFieldLabel">每辆车单次大约补多少电<em>必填</em></span><div><input type="number" inputmode="decimal" data-field="charge" value="${escAttr(d.charge)}" placeholder="例如 300" min="1" step="any"><i>度 / 车次</i></div><small>重卡常见单次补能在 200–400 度之间，可按线路实际估算。</small></label>
 </div>
 <div class="wfQuickPick"><span>快速填入日均车次</span><div>${[20, 40, 60, 100].map((value) => `<button type="button" class="${String(d.fleetTrips) === String(value) ? 'on' : ''}" data-set-field="fleetTrips" data-set-value="${value}">${value} 车次</button>`).join('')}</div></div>
 <div class="wfQuickPick"><span>快速填入单次补能</span><div>${[200, 300, 400].map((value) => `<button type="button" class="${String(d.charge) === String(value) ? 'on' : ''}" data-set-field="charge" data-set-value="${value}">${value} 度</button>`).join('')}</div></div>
 <div class="wfCalcCallout" id="wfDemandOut">${demandCallout()}</div>
 <p class="wfInlineNote">这只是把车流换算成电量需求。实际交付还要受到充电枪功率、同时充电车辆数和有效服务时长限制。</p>`
      }
      if (guide.id === 'solution') {
        const custom = d.configKey === 'custom'
        const preset = C.pitchPreset(d.configKey)
        return `<div class="wfFieldGrid two">${textField('主推产品 / 品牌 / 型号', 'brand', { placeholder: '例如：大功率直流充电系统', maxlength: 26, required: true })}</div>
 <div class="wfPromptBlock"><div class="wfSectionLabel"><span>可以拿出来讲的卖点</span><small>只写已经核实的事实或可兑现的服务</small></div>${textareaField('已核实的卖点或服务承诺', 'selling', { placeholder: '例如：按车辆到站节奏分配功率，支持分期扩容', maxlength: 70, required: true })}${chips('selling', ['按车辆到站节奏分配功率', '支持分期扩容', '大功率快充缩短停留时间', '设备运行数据可远程查看'])}</div>
 <div class="wfSectionLabel"><span>起步配置</span><small>还没有正式选型？先选最接近的一档，踏勘后再调整</small></div>
 <button type="button" class="wfTextBtn" data-action="recommendConfig">${glyph('bolt')}不知道选哪个？按当前日需求推荐</button>
 <div class="wfPresetGrid">${C.pitchPresets
   .map(
     (item) =>
       `<button type="button" class="wfPreset ${d.configKey === item.id ? 'on' : ''}" data-config="${item.id}"><span><small>${item.tag}</small><i>${glyph('check')}</i></span><b>${item.name}</b><em>${item.desc}</em><div><strong>${item.bays}</strong> 泊位　·　<strong>${item.guns}</strong> 枪　·　单枪 <strong>${item.kw}</strong> kW　·　并发 <strong>${fmt(item.pool, 0)}</strong> kW</div></button>`,
   )
   .join('')}<button type="button" class="wfPreset ${custom ? 'on' : ''}" data-config="custom"><span><small>自己填</small><i>${glyph('check')}</i></span><b>自定义配置</b><em>已经有效果图或设备清单时使用</em><div class="wfPresetRule">泊位、枪数、单枪功率与整站并发都由你决定</div></button></div>
 ${custom ? `<div class="wfCustomConfig"><div class="wfSectionLabel"><span>自定义配置</span><small>整站并发不能超过全部充电枪的额定功率之和</small></div><div class="wfFieldGrid four">${numberField('泊位数', 'bays', { unit: '个', placeholder: '8', min: 1, step: 1 })}${numberField('充电枪', 'guns', { unit: '把', placeholder: '8', min: 1, step: 1 })}${numberField('单枪额定功率', 'kw', { unit: 'kW', placeholder: '240', min: 0.01 })}${numberField('整站并发功率', 'pool', { unit: 'kW', placeholder: '1440', min: 0.01 })}</div></div>` : preset ? `<div class="wfChosenSpec"><span>${glyph('check')}</span><div><b>已选：${preset.name}</b><p>${preset.bays} 个泊位 · ${preset.guns} 把枪 · 单枪 ${preset.kw} kW · 整站并发 ${fmt(preset.pool, 0)} kW</p></div></div>` : ''}`
      }
      if (guide.id === 'materials') return materialsHtml('pitch')
      return pitchPreviewHtml()
    }

    function moneyRow(label, desc, attr, value) {
      return `<label class="wfMoneyRow"><span class="wfMoneyIcon">${glyph('bolt')}</span><span class="wfMoneyText"><b>${label}</b><small>${desc}</small></span><span class="wfMoneyInput">${attr.startsWith('money:') ? `<input type="number" inputmode="decimal" data-money="${attr.slice(6)}" value="${escAttr(value ?? '')}" placeholder="0" min="0" step="any">` : `<input type="number" inputmode="decimal" data-field="${attr}" value="${escAttr(value ?? '')}" placeholder="0" min="0" step="any">`}<i>万元</i></span></label>`
    }

    function materialsHtml(mode) {
      const images = draft.attachments.filter((item) => item.kind === 'image')
      const imageOrder = new Map(images.map((item, index) => [item.id, index]))
      const cards = draft.attachments
        .map((item) => {
          if (item.kind === 'image') {
            const label = mode === 'pitch'
              ? PITCH_IMAGE_SLOTS[imageOrder.get(item.id)] || '备用图片'
              : '现场 / 依据图片'
            return `<div class="wfAttCard image"><img src="${item.data}" alt="${escAttr(item.name)}"><div><b title="${escAttr(item.name)}">${esc(item.name)}</b><small>${item.width} × ${item.height}　·　${formatBytes(item.bytes)}</small><span>${label}</span></div><button type="button" data-remove-att="${item.id}" aria-label="移除 ${escAttr(item.name)}">×</button></div>`
          }
          const ext = (item.name.split('.').pop() || 'FILE').toUpperCase()
          return `<div class="wfAttCard file"><span class="wfFileIcon">${ext}<i>${glyph('file')}</i></span><div><b title="${escAttr(item.name)}">${esc(item.name)}</b><small>${formatBytes(item.bytes)}　·　参考文件</small><span>${mode === 'pitch' ? '登记名称，不嵌入正文' : '登记为复核依据'}</span></div><button type="button" data-remove-att="${item.id}" aria-label="移除 ${escAttr(item.name)}">×</button></div>`
        })
        .join('')
      return `<div class="wfUploadIntro"><div class="wfUploadBadge">${glyph('upload')}</div><div><b>${mode === 'pitch' ? '把客户现场的真实素材放进来' : '把现场与报价依据留在这里'}</b><p>${mode === 'pitch' ? '最多 4 张图片会依次替换方案第 2、4、5、7 页的示意配图；未上传的位置继续使用内置示意图。' : '图片和文件用于集中留存与复核，不会自动识别图片文字或金额；测算仍以你填写的数值为准。'}</p></div></div>
 <input id="wfFiles" type="file" hidden multiple accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv">
 <label class="wfDrop ${processing ? 'busy' : ''}" for="wfFiles" id="wfDrop"><span>${glyph('upload')}</span><b>${processing ? '正在处理图片，请稍候…' : '点击添加资料，或把文件拖到这里'}</b><small>支持现场照片、平面图、设备图，以及 PDF / Word / Excel / PPT 参考文件</small><em>单张图片不超过 25 MB，单个文件不超过 40 MB　·　最多 ${MAX_FILES} 份</em></label>
 ${cards ? `<div class="wfAttList"><div class="wfSectionLabel"><span>已添加 ${draft.attachments.length} 份资料</span><small>${mode === 'pitch' ? '按图片添加顺序自动匹配页面' : '可选，不影响生成'}</small></div><div class="wfAttGrid">${cards}</div></div>` : ''}
 <p class="wfPrivacy">${glyph('shield')} 文件只在当前浏览器本机处理，不会上传到服务器。图片会压缩后保存在草稿中；其他参考文件只登记名称与大小。</p>`
    }

    function pitchPreviewHtml() {
      const deck = pitchDeckFromDraft(draft)
      const d = draft.data
      const images = draft.attachments.filter((item) => item.kind === 'image')
      const docs = draft.attachments.filter((item) => item.kind === 'file')
      const daily = C.pitchDaily(d)
      const theme = C.pitchThemes.find((item) => item.id === draft.theme)
      return `<div class="wfThemePicker"><div><span>宣讲风格</span><small>只改变视觉主题，不改变已经填写的方案内容</small></div><div class="wfThemeOptions">${C.pitchThemes
        .map(
          (item) =>
            `<button type="button" class="${draft.theme === item.id ? 'on' : ''}" data-theme="${item.id}"><i class="wfThemeDot t${item.id}"></i><span><b>${item.name}</b><small>${item.desc}</small></span>${draft.theme === item.id ? `<em>${glyph('check')}</em>` : ''}</button>`,
        )
        .join('')}</div></div>
 <div class="wfPreviewFrame">${slide(deck, 0)}</div>
 <div class="wfReviewGrid">
  <div><small>客户 / 项目</small><b>${esc(d.client)}</b></div>
  <div><small>听众与场景</small><b>${esc(d.role)} · ${esc(d.scenario)}</b></div>
  <div><small>日补能需求</small><b>${fmt(daily, 0)} 度 / 日</b></div>
  <div><small>所选视觉</small><b>${theme ? theme.name : '能源红白'}</b></div>
 </div>
 <div class="wfOutline"><div class="wfSectionLabel"><span>生成的 9 页结构</span><small>生成后仍可改字、换版式、让 AI 修改</small></div><div class="wfOutlineGrid">${deck.pages.map((page, index) => `<div><i>${pad2(index + 1)}</i><b>${esc(page.v[0])}</b></div>`).join('')}</div></div>
 <div class="wfAssetNote"><span>${glyph('shield')}</span><p>${images.length ? `已关联 ${images.length} 张项目图片，将替换对应页面的示意配图。` : '未上传项目图片，本次使用内置示意配图。'}${docs.length ? `另有 ${docs.length} 份参考文件已登记在讲稿备注中。` : ''}外发前请再次核对产品参数、案例授权与数据口径。</p></div>`
    }

    function investBody(index) {
      const d = draft.data,
        guide = guides[index]
      if (guide.id === 'project')
        return `<div class="wfLeadLine"><span>${glyph('building')}</span><p>先写项目名片，方便之后区分不同站点。名称、位置和负责人都可以随时回来修改。</p></div>
 <div class="wfFieldGrid two">${textField('项目 / 站点名称', 'name', { placeholder: '例如：松江车亭重卡充电站', maxlength: 24, required: true, wide: true, hint: '建议用“地点 + 场站类型”命名，便于在作品列表里辨认' })}${textField('站点位置', 'place', { placeholder: '例如：上海松江车亭公路旁', maxlength: 38, required: true, wide: true, hint: '填到足以让团队知道是哪个场地即可，后续踏勘再补精确地址' })}${textField('汇报人 / 负责团队', 'owner', { placeholder: '例如：重卡补能项目组', maxlength: 26, required: true, hint: '会出现在投决材料封面' })}${textField('数据依据 / 日期', 'source', { placeholder: '例如：2026-12 初筛，待询价', maxlength: 38, required: false, hint: '可选，用来提醒自己和审阅人这些数字来自哪里' })}</div>`
      if (guide.id === 'site')
        return `<div class="wfLeadLine"><span>${glyph('building')}</span><p>这一步只问两个边界条件。数字不确定时可以先估一个范围，后面拿到实测或供电答复再回来更新。</p></div>
 <div class="wfBigNumbers two">
  <label class="wfBigNumber"><span class="wfBigIcon">${glyph('building')}</span><span class="wfFieldLabel">可用场地面积<em>必填</em></span><div><input type="number" inputmode="decimal" data-field="area" value="${escAttr(d.area)}" placeholder="例如 2800" min="1" step="any"><i>㎡</i></div><small>含充电车位、设备摆放及必要通道的场地范围。</small></label>
  <label class="wfBigNumber"><span class="wfBigIcon">${glyph('bolt')}</span><span class="wfFieldLabel">拟接入电网容量<em>必填</em></span><div><input type="number" inputmode="decimal" data-field="power" value="${escAttr(d.power)}" placeholder="例如 1800" min="1" step="any"><i>kVA</i></div><small>按初步向供电部门申请或现有变压器可用的容量填写。</small></label>
 </div>
 <p class="wfInlineNote">这里填的是“打算申请多少容量”，不是设备总额定功率。最终以供电方案、变压器容量和现场条件为准。</p>`
      if (guide.id === 'build')
        return `<div class="wfLeadLine"><span>${glyph('bolt')}</span><p>先按一期初步设想填写。设备功率和配电容量是后面判断“一天最多能交付多少电”的基础。</p></div>
 <div class="wfFormSection"><div class="wfFormSectionHead"><b>车位与充电设备</b><small>先写一个接近的方案，不必等最终报价</small></div><div class="wfFieldGrid two">${numberField('充电泊位数', 'bays', { unit: '个', placeholder: '8', min: 1, step: 1, hint: '重卡能同时停靠补电的车位数量' })}${numberField('充电枪数量', 'guns', { unit: '把', placeholder: '8', min: 1, step: 1, hint: '一期计划投入使用的充电终端 / 枪数' })}${numberField('单枪额定功率', 'kw', { unit: 'kW', placeholder: '240', min: 0.01, hint: '设备铭牌上的单枪最大输出功率' })}${numberField('整站并发功率', 'pool', { unit: 'kW', placeholder: '1440', min: 0.01, hint: '所有车辆同时充电时，场站实际可分配的最大功率' })}</div><button type="button" class="wfTextBtn" data-action="suggestPool">${glyph('bolt')}没有准确并发数？按枪数 × 单枪功率 × 75% 估算</button></div>
 <div class="wfFormSection"><div class="wfFormSectionHead"><b>运营时间假设</b><small>已有默认值，可按项目调整</small></div><div class="wfFieldGrid two">${numberField('日等效满功率时长', 'hours', { unit: '小时 / 日', placeholder: '17', min: 0.01, hint: '把一天实际交付电量折算成满功率运行的小时数' })}${numberField('年有效运营天数', 'days', { unit: '天 / 年', placeholder: '330', min: 1, step: 1, hint: '扣除检修、极端天气和低负荷日后，真正有收入的运营天数' })}</div></div>`
      if (guide.id === 'revenue') {
        const values = C.investValues(d)
        return `<div class="wfLeadLine"><span>${glyph('truck')}</span><p>只填三个基准判断：一天来多少车、每车补多少电、每度收多少服务费。保守和乐观情景会先按比例自动生成。</p></div>
 <div class="wfBigNumbers three">
  <label class="wfBigNumber"><span class="wfBigIcon">${glyph('truck')}</span><span class="wfFieldLabel">日均补能车次<em>必填</em></span><div><input type="number" inputmode="numeric" data-field="trips" value="${escAttr(d.trips)}" placeholder="例如 150" min="1" step="1"><i>车次 / 日</i></div><small>稳态运营后预计每天实际进站补电的重卡车次。</small></label>
  <label class="wfBigNumber"><span class="wfBigIcon">${glyph('bolt')}</span><span class="wfFieldLabel">单次补能<em>必填</em></span><div><input type="number" inputmode="decimal" data-field="unit" value="${escAttr(d.unit)}" placeholder="例如 300" min="0.01" step="any"><i>度 / 车次</i></div><small>重卡单次补电常见 200、300、400 度，按线路实际估算。</small></label>
  <label class="wfBigNumber"><span class="wfBigIcon">${glyph('money')}</span><span class="wfFieldLabel">服务费<em>必填</em></span><div><input type="number" inputmode="decimal" data-field="fee" value="${escAttr(d.fee)}" placeholder="例如 0.30" min="0" step="0.01"><i>元 / 度</i></div><small>只算向客户收取的服务费；购电电费默认按原价转给客户。</small></label>
 </div>
 <div class="wfCalcCallout" id="wfRevenueOut">${revenueCallout()}</div>
 <div class="wfFormSection subtle"><div class="wfFormSectionHead"><b>测算假设</b><small>以下两项是常用默认值，已预填，可按项目修改</small></div><div class="wfFieldGrid two">${numberField('目标回收期', 'years', { unit: '年', placeholder: '5', min: 0.1, step: 0.5, hint: '用来反推需要的日均车次，并作为投决判断目标' })}${numberField('线损及支付等变动成本', 'variable', { unit: '元 / 度', placeholder: '0.05', min: 0, hint: '包含线损、平台支付、运维耗材等随电量变化的成本' })}</div></div>
 <details class="wfDetails" data-details="revenue" ${openDetails ? 'open' : ''}><summary><span>进阶：分别设置保守、基准、乐观三档情景</span><small>${d.advanced ? '已开启，可单独调整保守与乐观档' : '默认：保守需求 × 70%，乐观需求 × 130%'}</small></summary>
 <label class="wfSwitch"><input type="checkbox" id="wfAdvanced" ${d.advanced ? 'checked' : ''}><span><b>我要单独调整保守与乐观情景</b><small>不开也可以直接生成，系统会按基准自动推算</small></span></label>
 ${d.advanced ? `<div class="wfFieldGrid two wfScenarioInputs">${numberField('保守日需求', 'low', { unit: '度 / 日', placeholder: '例如 7000', min: 0.01 })}${numberField('保守服务费', 'lowFee', { unit: '元 / 度', placeholder: '例如 0.30', min: 0 })}${numberField('乐观日需求', 'high', { unit: '度 / 日', placeholder: '例如 13000', min: 0.01 })}${numberField('乐观服务费', 'highFee', { unit: '元 / 度', placeholder: '例如 0.30', min: 0 })}</div>` : `<p class="wfDetailsHint">当前会自动使用 ${fmt(values.low, 0)} / ${fmt(values.mid, 0)} / ${fmt(values.high, 0)} 度/日的三档需求，服务费与基准相同。</p>`}
 </details>`
      }
      if (guide.id === 'capex') {
        const groups = C.investCapexGroups(d)
        const detail = !!d.capexDetail
        return `<div class="wfMoneyHead"><div><span>一期建设投资</span><small>单位：万元；只填项目建设支出</small></div><div class="wfTotalPill">测算合计 <b id="wfCapexTotal">${money(C.investCapexTotal(d))}</b> 万元</div></div>
 <div class="wfMoneyList">${detail
   ? [
       ['equipment', '充电设备', '充电主机、终端、枪线及配套'],
       ['grid', '配电设备', '变压器、高低压配电柜、开关及电缆'],
       ['line', '外线接入', '外部电源接入、线路敷设及供电配套'],
       ['ground', '地面硬化', '场地平整、基层处理与重载地面'],
       ['roof', '雨棚排水', '充电区雨棚、排水与照明'],
       ['other', '消防配套', '消防设施、监控及安全配套'],
       ['design', '前期及系统', '设计、报装、系统及不可预见费用'],
     ]
       .map(([key, label, desc]) => moneyRow(label, desc, key, d[key]))
       .join('')
   : [
       ['equipment', '充电设备', '充电主机、终端、枪线及配套'],
       ['power', '配电与接入', '配电设备、变压器增容、外线接入'],
       ['civil', '土建与配套', '地面硬化、雨棚排水、消防与监控'],
       ['pre', '前期及其他', '设计、报装、系统及不可预见费用'],
     ]
       .map(([key, label, desc]) => moneyRow(label, desc, 'money:' + key, groups[key]))
       .join('')}</div>
 <button type="button" class="wfTextBtn" data-action="toggleCapex">${detail ? '收起到四项汇总' : '手上有报价单？展开为七项明细'}　${detail ? '↑' : '→'}</button>
 <p class="wfInlineNote">${detail ? '当前按七项报价明细汇总。未发生的科目请明确填 0，不要留空。' : '现在按四个大项估算即可。需要更细的设备、配电、土建拆分时再展开。'}</p>`
      }
      if (guide.id === 'opex')
        return `<div class="wfMoneyHead"><div><span>年度固定费用</span><small>单位：万元 / 年；不随充电量直接变化</small></div><div class="wfTotalPill">测算合计 <b id="wfOpexTotal">${money(C.investOpexTotal(d))}</b> 万元 / 年</div></div>
 <div class="wfMoneyList">${moneyRow('基本电费', '容量或需量电费；若当地免收或由其他主体承担，可填 0', 'basic', d.basic)}${moneyRow('场地租金', '土地或场地租金。例如 5 万元 / 年就填 5', 'rent', d.rent)}${moneyRow('运维与备件', '日常巡检、维修、备品备件与平台服务', 'service', d.service)}${moneyRow('人工与管理', '站长、运维、保洁及管理费用', 'pay', d.pay)}</div>
 <p class="wfInlineNote">电量电费默认按原价转嫁，不在这里重复填写。折旧、税费和融资利息也不计入经营固定费用。</p>`
      if (guide.id === 'evidence')
        return `<div class="wfLeadLine"><span>${glyph('shield')}</span><p>下面都是可选项。填了会让报告里的风险判断更贴近实际；没拿到资料也可以先生成，报告会自动标记“待核实”。</p></div>
 <div class="wfFormSection"><div class="wfFormSectionHead"><b>订单与竞争</b><small>可选 · 用文字记下你知道的情况</small></div><div class="wfFieldGrid two">${numberField('已签日保底电量', 'contract', { unit: '度 / 日', placeholder: '没有签约可留空', min: 0, required: false, hint: '只有已签合同里的保底量才填；意向或预测不要填进来' })}${textField('货源节点及距离', 'near', { placeholder: '例如：距高速口 2 km，临近物流园', maxlength: 38, required: false })}${textareaField('车队与合作状态', 'fleet', { placeholder: '例如：已与 3 家车队沟通，首批可进入 40 台，尚未签约', maxlength: 60, required: false })}${textareaField('周边竞站情况', 'compete', { placeholder: '例如：3 km 内 2 座竞站，服务费约 0.30 元/度', maxlength: 60, required: false })}</div></div>
 ${materialsHtml('invest')}`
      if (guide.id === 'result') return investResultHtml()
      return ''
    }

    function investResultHtml() {
      const values = C.investValues(draft.data)
      const model = calcStation(values)
      const vehicles =
        model.trips == null ? null : Math.ceil(model.trips / 2 - 1e-9)
      const docs = draft.attachments.length
      return `<div class="wfResultHead"><span class="wfResultSeal">${glyph('check')}</span><div><b>初筛已生成</b><p>基准服务费 ${fmt(values.midFee, 2)} 元/度 · 目标回收期 ${fmt(values.years, 1)} 年 · 车辆绑定按 2.0 次/车/日折算</p></div></div>
 <div class="wfTargetStrip"><div><small>目标静态回收期</small><b>${fmt(values.years, 1)} 年</b></div><div><small>达标需日均车次</small><b>${model.trips == null ? '无法达到' : fmt(model.trips, 0) + ' 车次 / 日'}</b></div><div class="highlight"><small>对应需要绑定车辆</small><b>${vehicles == null ? '—' : fmt(vehicles, 0) + ' 辆重卡'}</b><span>按 2.0 次 / 车 / 日</span></div></div>
 <div class="wfInvestResult">${stationPreview(values, model)}</div>
 <div class="wfResultActions"><button type="button" class="secondary" id="wbViewOnline">生成在线可编辑预览稿</button><button type="button" class="secondary" id="wbDeepFinance">另开详细财务模型 ↗</button></div>
 <p class="wfInlineNote">详细财务模型是独立工具，初筛草稿不会自动带入；打开后可按其中的模板、示例或 Excel 继续测算。</p>
 <div class="wfAssetNote"><span>${glyph('shield')}</span><p>${docs ? `已登记 ${docs} 份现场或报价资料，复核时可在草稿中查看清单。` : '尚未添加现场或报价资料，可在上一步补充。'}当前结果基于你填写的假设自动计算，仅用于内部初筛，不构成报价、担保或投资承诺。</p></div>`
    }

    function renderStep() {
      const guide = guides[step]
      kickerEl.textContent = `第 ${pad2(step + 1)} 步　/　共 ${pad2(guides.length)} 步`
      titleEl.textContent = guide.title
      descEl.textContent = guide.desc
      demoEl.innerHTML = draft.demo
        ? `<div class="wfDemoBanner"><span>示例数据</span><p>当前内容用于体验完整流程和查看示例结果。制作正式材料时，请点右上角“新项目”重新填写。</p></div>`
        : ''
      bodyEl.innerHTML = isPitch ? pitchBody(step) : investBody(step)
      showError('')
      document.querySelector('#wfPrev').disabled = step === 0
      previewEl.textContent =
        step === last
          ? isPitch
            ? '生成 9 页宣讲稿　→'
            : '生成 12 页投决 PPTX　→'
          : '下一步　→'
      previewEl.classList.toggle('wfFinish', step === last)
      renderSteps()
      renderSide()
      updateComputed()
    }

    function refresh() {
      renderSide()
      renderSteps()
      updateComputed()
    }

    function setMoney(group, value) {
      const d = draft.data
      if (group === 'equipment') d.equipment = value
      else if (group === 'power') {
        d.grid = value
        d.line = value === '' ? '' : 0
      } else if (group === 'civil') {
        d.ground = value
        d.roof = value === '' ? '' : 0
        d.other = value === '' ? '' : 0
      } else if (group === 'pre') d.design = value
    }

    function applyPitchPreset(key) {
      const d = draft.data
      d.configKey = key
      const preset = C.pitchPreset(key)
      if (preset) {
        d.bays = preset.bays
        d.guns = preset.guns
        d.kw = preset.kw
        d.pool = preset.pool
      }
      dirty = true
    }

    async function addFiles(fileList) {
      if (processing) return
      const files = Array.from(fileList || [])
      if (!files.length) return
      processing = true
      renderStep()
      const rejected = []
      let added = 0
      for (const file of files) {
        if (draft.attachments.length >= MAX_FILES) {
          rejected.push('最多添加 ' + MAX_FILES + ' 份资料')
          break
        }
        const ext = (file.name.split('.').pop() || '').toLowerCase()
        const imageByExt = /^(png|jpe?g|webp|gif|bmp)$/i.test(ext)
        const isImage = file.type.startsWith('image/') || imageByExt
        if (isImage) {
          if (
            draft.attachments.filter((item) => item.kind === 'image').length >=
            MAX_IMAGES
          ) {
            rejected.push(`图片最多 ${MAX_IMAGES} 张，${file.name} 未添加`)
            continue
          }
          if (file.size > MAX_IMAGE_BYTES) {
            rejected.push(`${file.name} 超过 25 MB，未添加`)
            continue
          }
          try {
            const image = await compressImage(file)
            draft.attachments.push(image)
            added++
          } catch (error) {
            rejected.push(`${file.name} 无法读取：${error.message}`)
          }
          continue
        }
        if (!DOC_EXTENSIONS.has(ext)) {
          rejected.push(`${file.name} 不是支持的图片或参考文件格式`)
          continue
        }
        if (file.size > MAX_DOC_BYTES) {
          rejected.push(`${file.name} 超过 40 MB，未添加`)
          continue
        }
        draft.attachments.push({
          id: uid(),
          kind: 'file',
          name: file.name,
          bytes: file.size,
          ext,
        })
        added++
      }
      processing = false
      dirty = dirty || added > 0
      renderStep()
      if (added) scheduleSave()
      if (rejected.length) notify(rejected.slice(0, 3).join('；'))
    }

    async function finishInvest(preview) {
      const issue = issueAt(last)
      if (issue) {
        showError(issue)
        return
      }
      const button = preview
        ? document.querySelector('#wbViewOnline')
        : previewEl
      if (!button || button.disabled) return
      const label = button.textContent
      button.disabled = true
      button.textContent = preview ? '正在整理在线稿…' : '正在生成投决材料…'
      try {
        const values = C.investValues(draft.data)
        const model = calcStation(values)
        const file = await decisionFile(values, model, !!draft.demo)
        saveDraft()
        if (preview) {
          const parsed = await parseOffice(
            await JSZip.loadAsync(file),
            file.name,
          )
          await prepareOfficeLayouts(parsed)
          const deck = officeOnline.convert(parsed, {
            mode: 'preserve',
            theme: 6,
            id: crypto.randomUUID(),
            now: new Date().toISOString(),
          })
          edit(deck)
          notify('已生成在线可编辑预览稿。修改测算数值时请返回工作台。')
        } else {
          saveBlob(file, file.name.slice(0, -5))
          notify('投决 PPTX 已生成，正在下载。')
        }
      } catch (error) {
        console.error(error)
        showError('生成失败：' + error.message)
        notify('生成失败：' + error.message)
      } finally {
        if (button.isConnected) {
          button.disabled = false
          button.textContent = label
        }
      }
    }

    stepsEl.onclick = (event) => {
      const button = event.target.closest('[data-go]')
      if (!button) return
      dirty = true
      setStep(Number(button.dataset.go))
      scheduleSave()
    }
    document.querySelector('#wfBack').onclick = () => home()
    document.querySelector('#wfPrev').onclick = () => {
      if (step <= 0) return
      dirty = true
      setStep(step - 1)
      scheduleSave()
    }
    previewEl.onclick = async () => {
      if (step < last) {
        const issue = issueAt(step)
        if (issue) {
          showError(issue)
          return
        }
        dirty = true
        setStep(step + 1)
        scheduleSave()
        return
      }
      for (let index = 0; index < last; index++) {
        const issue = issueAt(index)
        if (issue) {
          setStep(index)
          showError(issue)
          return
        }
      }
      if (isPitch) {
        dirty = false
        saveDraft()
        edit(pitchDeckFromDraft(draft))
      } else await finishInvest(false)
    }
    document.querySelector('#wfExample').onclick = () => {
      if (dirty && !confirm('载入示例会替换当前草稿，继续吗？')) return
      draft = isPitch ? C.pitchSample() : C.investSample()
      if (isPitch && options.theme != null) draft.theme = options.theme
      if (!isPitch) draft.theme = 6
      draft.step = 0
      draft.reached = 0
      step = 0
      reached = 0
      dirty = false
      openDetails = !isPitch && !!draft.data.advanced
      renderStep()
      saveDraft()
      savedEl.textContent = '✓ 示例草稿已载入并保存在本机'
    }
    document.querySelector('#wfReset').onclick = () => {
      if (
        (dirty || draft.step > 0) &&
        !confirm('将清空当前草稿并从第一步重新开始，继续吗？')
      )
        return
      draft = isPitch ? C.pitchBlank() : C.investBlank()
      if (isPitch && options.theme != null) draft.theme = options.theme
      if (!isPitch) draft.theme = 6
      draft.step = 0
      draft.reached = 0
      step = 0
      reached = 0
      dirty = false
      openDetails = false
      renderStep()
      saveDraft()
      savedEl.textContent = '✓ 已新建空白草稿'
    }

    bodyEl.addEventListener('input', (event) => {
      const input = event.target.closest('[data-field],[data-money]')
      if (!input || input.type === 'checkbox') return
      if (input.dataset.money) setMoney(input.dataset.money, input.value)
      else draft.data[input.dataset.field] = input.value
      dirty = true
      showError('')
      refresh()
      scheduleSave()
    })
    bodyEl.addEventListener('change', (event) => {
      const target = event.target
      if (target.id === 'wfFiles') {
        const files = Array.from(target.files || [])
        target.value = ''
        addFiles(files)
        return
      }
      if (target.id === 'wfAdvanced') {
        const d = draft.data
        d.advanced = target.checked
        openDetails = target.checked
        if (target.checked) {
          const defaults = C.investValues({ ...d, advanced: false })
          d.low = Math.round(defaults.low)
          d.lowFee = d.fee
          d.high = Math.round(defaults.high)
          d.highFee = d.fee
        }
        dirty = true
        renderStep()
        scheduleSave()
      }
    })
    bodyEl.addEventListener('click', (event) => {
      const set = event.target.closest('[data-set]')
      if (set) {
        draft.data[set.dataset.set] = set.dataset.value
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      const chip = event.target.closest('[data-set-field]')
      if (chip) {
        draft.data[chip.dataset.setField] = chip.dataset.setValue
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      const config = event.target.closest('[data-config]')
      if (config) {
        applyPitchPreset(config.dataset.config)
        renderStep()
        scheduleSave()
        return
      }
      const theme = event.target.closest('[data-theme]')
      if (theme) {
        draft.theme = Number(theme.dataset.theme)
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      const remove = event.target.closest('[data-remove-att]')
      if (remove) {
        draft.attachments = draft.attachments.filter(
          (item) => item.id !== remove.dataset.removeAtt,
        )
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      const action = event.target.closest('[data-action]')
      if (action?.dataset.action === 'recommendConfig') {
        const daily = C.pitchDaily(draft.data)
        const key = C.recommendPitchConfig(draft.data)
        applyPitchPreset(key)
        notify(
          (daily
            ? '已按当前日需求推荐并选中：'
            : '尚未填写日需求，先为你选中：') + C.pitchPreset(key).name,
        )
        renderStep()
        scheduleSave()
        return
      }
      if (action?.dataset.action === 'suggestPool') {
        const d = draft.data
        if (!positiveValue(d.guns) || !positiveValue(d.kw)) {
          notify('请先填写充电枪数量和单枪额定功率')
          return
        }
        d.pool = Math.round(Number(d.guns) * Number(d.kw) * 0.75)
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      if (action?.dataset.action === 'toggleCapex') {
        draft.data.capexDetail = !draft.data.capexDetail
        dirty = true
        renderStep()
        scheduleSave()
        return
      }
      if (event.target.closest('#wbDeepFinance')) {
        finance.open()
        notify('已打开独立的详细财务模型；本次初筛草稿不会自动带入。')
        return
      }
      if (event.target.closest('#wbViewOnline')) finishInvest(true)
    })
    function positiveValue(value) {
      return (
        value !== '' &&
        value != null &&
        Number.isFinite(Number(value)) &&
        Number(value) > 0
      )
    }
    bodyEl.addEventListener('dragover', (event) => {
      const zone = event.target.closest('#wfDrop')
      if (!zone || processing) return
      event.preventDefault()
      zone.classList.add('drag')
    })
    bodyEl.addEventListener('dragleave', (event) => {
      const zone = event.target.closest('#wfDrop')
      if (zone) zone.classList.remove('drag')
    })
    bodyEl.addEventListener('drop', (event) => {
      const zone = event.target.closest('#wfDrop')
      if (!zone) return
      event.preventDefault()
      zone.classList.remove('drag')
      addFiles(event.dataTransfer?.files)
    })
    draft.step = step
    draft.reached = reached
    renderStep()
  }

  return { open }
})()

function guidedWorkflow(kind = 'pitch', options = {}) {
  return workbench.open(kind === 'invest' ? 'invest' : 'pitch', options)
}
