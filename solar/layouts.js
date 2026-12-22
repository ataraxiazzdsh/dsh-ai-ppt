const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const reportTheme = 6
function art(t, cover) {
  if (t === reportTheme)
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="#fff"/></svg>'
  const base = bases[t]
  const drawings = [
    () =>
      '<defs><linearGradient id="wave" x2="1" y2=".35"><stop stop-color="#3a4df5"/><stop offset=".55" stop-color="#a688ff"/><stop offset="1" stop-color="#5968ff"/></linearGradient></defs>' +
      repeat(
        86,
        (i) =>
          `<path d="M${110 + i * 3} 630 C${800 - i * 3} 480 ${430 + i * 5} ${-180 + i * 6} 1080 ${140 + i * 4}" stroke="url(#wave)" stroke-width="2" fill="none"/>`,
      ),
    () =>
      '<circle cx="767" cy="215" r="164" fill="#ff7038"/>' +
      repeat(
        6,
        (i) =>
          `<g transform="translate(${386 + 109 * i} ${501 - i * 58})"><path d="M0 0 108 -54 218 0 109 55Z" fill="#ffcf91"/><path d="M0 0 109 55V420H0Z" fill="#ff9355"/><path d="M109 55 218 0V420H109Z" fill="#eb4c1a"/></g>`,
      ),
    () =>
      '<circle cx="757" cy="167" r="82" fill="#fff9d9"/>' +
      ['#aed8ca', '#79bba8', '#429582', '#247668', '#12584d']
        .map(
          (c, i) =>
            `<path fill="${c}" d="M-10 ${400 + i * 48} Q200 ${290 + i * 70} 410 ${370 + i * 40} T770 ${252 + i * 48} Q920 ${110 + i * 85} 1020 ${160 + i * 64}V580H-10Z"/>`,
        )
        .join(''),
    ...extraArt,
  ]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 562.5" width="1600" height="900"><rect width="1000" height="563" fill="${base}"/>${cover ? drawings[t]() : `<rect x="70" y="49" width="50" height="8" fill="${accents[t]}"/>`}</svg>`
}

const themes = [
  '未来科技',
  '活力商务',
  '自然清新',
  '极简蓝白',
  '墨金典雅',
  '莓果杂志',
  '数字能源汇报',
]
const bases = [
  '#101231',
  '#fff0df',
  '#e1f2eb',
  '#eef4ff',
  '#1a201f',
  '#fceedf',
  '#ffffff',
]
const colors = [
  '#ffffff',
  '#392316',
  '#133f39',
  '#102665',
  '#f4ecdc',
  '#581931',
  '#1d1d1a',
]
const accents = [
  '#abaaFF',
  '#ce430e',
  '#137560',
  '#255ded',
  '#dfbe80',
  '#ba2455',
  '#c00000',
]
const panels = [
  '#22264c',
  '#fffafa',
  '#f8fffc',
  '#ffffff',
  '#303432',
  '#fff9f5',
  '#f3f5f7',
]
const extraArt = [
  () =>
    repeat(
      12,
      (i) =>
        `<path d="M${540 + i * 40} 570 890 0h${20 + i * 3}L${565 + i * 40} 570" fill="hsl(220 92% ${77 - i * 3}%)"/>`,
    ),
  () =>
    repeat(
      30,
      (i) =>
        `<ellipse cx="830" cy="282" rx="185" ry="340" transform="rotate(${i * 4} 830 282)" fill="none" stroke="#daba7c" stroke-width="1.4"/>`,
    ),
  () =>
    repeat(
      11,
      (i) =>
        `<circle cx="880" cy="200" r="${310 - i * 26}" fill="${['#ffb3b4', '#f86d89', '#ce1851', '#981348'][i % 4]}"/>`,
    ),
]
const layouts = {
  cover: ['封面', '标题', '副标题', '署名 / 日期'],
  list: ['要点列表', '标题', '要点一', '要点二', '要点三'],
  cards: ['三栏卡片', '标题', '左栏', '中栏', '右栏'],
  steps: ['行动步骤', '标题', '第一步', '第二步', '第三步'],
  compare: [
    '对比表格',
    '标题',
    '维度列名',
    '左列名称',
    '右列名称',
    ...['一', '二', '三'].flatMap((n) => [
      '维度' + n,
      '左侧内容' + n,
      '右侧内容' + n,
    ]),
  ],
  metrics: [
    '关键指标',
    '标题',
    '指标一',
    '数值一',
    '指标二',
    '数值二',
    '指标三',
    '数值三',
    '结论',
  ],
  chart: [
    '柱状图',
    '标题',
    '类别一',
    '数据一',
    '类别二',
    '数据二',
    '类别三',
    '数据三',
    '类别四',
    '数据四',
    '结论',
  ],
}
layouts.section = ['章节过渡', '章节标题', '章节编号', '本章要点']
layouts.closing = ['结束页', '结束语', '下一步', '联系人']
function page(kind, ...v) {
  return { kind, v: layouts[kind].slice(1).map((_, i) => v[i] ?? '') }
}
const presets = [
  {
    theme: 3,
    name: '季度经营分析',
    info: '指标 · 柱状图 · 计划',
    pages: [
      page(
        'cover',
        '季度经营分析',
        '业务增长与渠道表现',
        '市场部   /   2026 Q3',
      ),
      page(
        'metrics',
        '核心经营指标',
        '营业收入',
        '386 万',
        '新增客户',
        '1,280',
        '续约率',
        '86%',
        '老客户续约是本季度收入增长的主要来源。',
      ),
      page(
        'chart',
        '各渠道收入（万元）',
        '直营网点',
        '158',
        '线上商城',
        '112',
        '合作伙伴',
        '76',
        '其他',
        '40',
        '直营网点贡献最高，线上商城仍有增长空间。',
      ),
      page(
        'cards',
        '重点工作复盘',
        '为重点客户建立续约日历，提前一个月沟通需求。',
        '针对线上商城的弃单用户，简化结算路径。',
        '在三个新城市开展联合活动，评估合作伙伴的获客成本。',
      ),
      page(
        'steps',
        '下季度行动计划',
        '十月完成客户分层，确定每个团队的续约目标。',
        '十一月上线新版结算页，对比改版前后的下单率。',
        '十二月复盘获客成本，重新分配渠道预算。',
      ),
    ],
  },
  {
    theme: 1,
    name: '项目进度汇报',
    info: '里程碑 · 风险 · 对策',
    pages: [
      page(
        'cover',
        '项目进度汇报',
        '移动端改版项目',
        '产品设计组   /   第 12 周',
      ),
      page(
        'metrics',
        '项目概览',
        '整体进度',
        '75%',
        '已完成任务',
        '36 项',
        '待解决风险',
        '2 项',
        '核心流程开发完成，接下来安排小范围试用。',
      ),
      page(
        'steps',
        '交付里程碑',
        '需求确认｜与一线团队核对核心场景。',
        '原型验证｜邀请首批客户完成下单任务。',
        '上线验收｜按优先级处理反馈，安排灰度发布。',
      ),
      page(
        'list',
        '待协调事项',
        '确认接口联调的时间和负责人。',
        '补齐不同屏幕尺寸的测试设备。',
        '与客服团队约定上线首日的响应安排。',
      ),
    ],
  },
  {
    theme: 2,
    name: '课程教学设计',
    info: '学习目标 · 讲解 · 练习',
    pages: [
      page('cover', '课程教学设计', '从种子到森林', '自然科学   /   第一课'),
      page(
        'cards',
        '学习目标',
        '认识种子的主要结构，指出胚芽和胚根。',
        '观察发芽过程，记录每一天的变化。',
        '比较不同水分条件下的发芽情况。',
      ),
      page(
        'list',
        '观察与思考',
        '种子从哪个位置开始长出根？',
        '根和芽的生长方向有什么不同？',
        '怎样区分水分和光照带来的影响？',
      ),
      page(
        'steps',
        '课堂实验',
        '准备两个相同的透明杯，每杯放入五粒绿豆。',
        '保持光照和温度一致，只给其中一杯加水。',
        '连续记录七天，比较两组种子的发芽数量。',
      ),
    ],
  },
]
const padded = (n) => String(n).padStart(2, '0')
function fieldMax(kind, k) {
  if (!k) return kind === 'cover' ? 40 : 32
  if (kind === 'cover' || kind === 'closing' || kind === 'section')
    return kind === 'section' && k === 1 ? 4 : 40
  if (kind === 'compare') return k <= 3 ? 12 : k % 3 === 1 ? 14 : 34
  if (kind === 'metrics' && k < 7) return 14
  if (kind === 'chart' && k < 9) return 10
  return 90
}
function numeric(kind, k) {
  return kind === 'chart' && [2, 4, 6, 8].includes(k)
}
function validNumber(value) {
  return /^\d{1,8}(\.\d{1,4})?$/.test(value)
}
// 1000 × 562.5 units. Use the same geometry for the editor and PowerPoint.
const reportLogo = { x: 836.3, y: 518.5, w: 104.1, h: (104.1 * 68) / 309 }
function scene(d, i) {
  const parts = pageScene(d, i)
  if (d.theme === reportTheme && truckPics.huaweiLogo)
    parts.push({
      type: 'photo',
      photo: 'huaweiLogo',
      ...reportLogo,
      color: '#ffffff',
    })
  return parts
}
function pageScene(d, i) {
  const { kind, v } = d.pages[i],
    t = d.theme,
    c = colors[t],
    a = accents[t],
    p = panels[t],
    parts = []
  const rect = (x, y, w, h, color) =>
    parts.push({ type: 'rect', x, y, w, h, color })
  function text(k, x, y, w, h, size, bold = false, color = c) {
    const str = typeof k === 'number' ? v[k] : k
    const lengths = str
      .split('\n')
      .map((line) =>
        Array.from(line).reduce(
          (r, ch) => r + (ch.charCodeAt(0) < 128 ? 0.62 : 1),
          0,
        ),
      )
    const lineCount = () =>
      lengths.reduce(
        (sum, n) =>
          sum + Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / size)))),
        0,
      )
    while (size > 10 && lineCount() * size * 1.32 > h) size -= 0.5
    parts.push({
      type: 'text',
      key: typeof k === 'number' ? k : null,
      str,
      x,
      y,
      w,
      h,
      size,
      bold,
      color,
    })
  }
  const slots = Math.max(
    1,
    v.findLastIndex((value) => value.trim()),
  )
  const photo = d.pages[i].photo
  if (t === reportTheme || kind === 'section' || kind === 'closing') {
    if (reportScene({ d, i, parts, text, rect, slots })) return parts
  }
  if (kind === 'cover' && photo === 'truck') {
    parts.push({
      type: 'photo',
      photo,
      x: 0,
      y: 0,
      w: 1000,
      h: 562.5,
      color: '#ffffff',
    })
    parts.push({
      type: 'shade',
      x: 0,
      y: 0,
      w: 1000,
      h: 562.5,
      color: '#06192e',
    })
    text(1, 63, 88, 615, 68, 24, true, '#7ae2df')
    text(0, 59, 184, 550, 210, 57, true, '#ffffff')
    text(2, 63, 451, 600, 63, 20, false, '#ffffff')
    return parts
  }
  if (kind === 'cover') {
    text(1, 68, 87, 510, 60, 23, true)
    text(0, 64, 169, 535, 204, 63, true)
    text(2, 70, 448, 440, 68, 19, false, t === 2 ? '#fff' : c)
    return parts
  }
  if (t !== reportTheme) {
    if (d.pages[i].financeLabel)
      text(d.pages[i].financeLabel, 70, 501, 749, 28, 15, false, c)
    text(0, 68, 74, 878, 70, 43, true)
    text(
      padded(i + 1) + '  /  ' + padded(d.pages.length),
      838,
      497,
      120,
      33,
      17,
      true,
      a,
    )
  }
  if (kind === 'compare') {
    const start = parts.length
    for (let r = 0; r < 4; r++) {
      const y = (t === reportTheme ? 126 : 158) + r * 82
      for (let col = 0; col < 3; col++) {
        const x = [70, 250, 590][col],
          w = col ? 340 : 180
        rect(x, y, w - 2, 80, r === 0 ? a : p)
        text(
          1 + r * 3 + col,
          x + 12,
          y + 10,
          w - 23,
          64,
          20,
          r === 0 || col === 0,
          r === 0 ? bases[t] : c,
        )
      }
    }
    for (const part of parts.slice(start)) part.tableCell = true
    return parts
  }
  if (kind === 'list' && photo && Object.hasOwn(truckPics, photo)) {
    const h = Math.min(296, 426 / truckPics[photo].ratio),
      w = h * truckPics[photo].ratio
    parts.push({
      type: 'photo',
      photo,
      x: 499 + (426 - w) / 2,
      y: 168 + (296 - h) / 2,
      w,
      h,
      color: c,
    })
    for (let j = 0; j < 3; j++) {
      if (j >= slots) break
      text(padded(j + 1), 70, 177 + 100 * j, 55, 42, 22, true, a)
      text(j + 1, 120, 177 + 100 * j, 359, 92, 20)
    }
    text('资料配图 · 非项目实景', 510, 472, 300, 30, 14, false, a)
  } else if (kind === 'list') {
    for (let j = 0; j < 3; j++) {
      if (j >= slots) break
      const y = 181 + j * 108 + (3 - slots) * 44
      rect(70, y - 18, 860, 1.5, p)
      text(padded(j + 1), 70, y, 64, 60, 31, true, a)
      text(j + 1, 146, y, 775, 84, 24)
    }
  } else if (kind === 'cards' || kind === 'steps' || kind === 'metrics') {
    const metric = kind === 'metrics'
    if (kind === 'steps' && slots > 1) rect(80, 211, 835, 2, a)
    for (let j = 0; j < 3; j++) {
      if (!metric && j >= slots) break
      const step = metric ? 293 : 879 / slots
      const x = 70 + j * step
      if (kind !== 'steps') rect(x, 168, step - 21, metric ? 189 : 291, p)
      if (metric) {
        text(1 + 2 * j, x + 19, 197, 234, 45, 22, true)
        text(2 + 2 * j, x + 18, 252, 237, 82, 49, true, a)
      } else {
        if (kind === 'steps') rect(x, 181, 75, 58, a)
        text(
          padded(j + 1),
          x + 17,
          187,
          70,
          57,
          33,
          true,
          kind === 'steps' ? bases[t] : a,
        )
        text(j + 1, x + 14, 264, step - 50, 180, 22, kind === 'steps')
      }
    }
    if (metric) text(7, 70, 402, 863, 77, 23, true)
  } else if (kind === 'chart') {
    const values = [2, 4, 6, 8].map((k) =>
      validNumber(v[k]) ? Number(v[k]) : 0,
    )
    const max = Math.max(...values) || 1
    parts.push({
      type: 'chart',
      x: 74,
      y: 151,
      w: 851,
      h: 238,
      values,
      labels: [1, 3, 5, 7].map((k) => v[k]),
      color: a,
      max,
    })
    for (let j = 0; j < 4; j++) {
      const h = (171 * values[j]) / max,
        x = 82 + j * 213
      parts.push({ type: 'bar', x: x + 43, y: 351 - h, w: 111, h, color: a })
      text(2 + j * 2, x + 43, 314 - h, 145, 36, 24, true, a)
      text(1 + j * 2, x + 43, 360, 160, 38, 19)
    }
    text(9, 70, 423, 861, 71, 22, true)
  }
  return parts
}
function slide(d, i, interactive = false) {
  const cover = d.pages[i].kind === 'cover'
  const html = scene(d, i)
    .map((o) => {
      const pos = `left:${o.x / 10}%;top:${o.y / 10}cqw;width:${o.w / 10}%;height:${o.h / 10}cqw;`
      if (o.type === 'photo')
        return (
          '<img class="shape" alt="' +
          (o.photo === 'huaweiLogo' ? '华为 HUAWEI' : '') +
          '" style="' +
          pos +
          '" src="' +
          localPicture(o.photo) +
          '">'
        )
      if (o.type === 'shade')
        return (
          '<div class="shape" style="' +
          pos +
          'background:linear-gradient(90deg,#06192ee6,#06192e88 55%,transparent)"></div>'
        )
      if (o.type === 'chart') return ''
      if (o.type !== 'text')
        return `<div class="shape" style="${pos}background:${o.color}"></div>`
      const attrs =
        interactive && o.key !== null
          ? ` data-key="${o.key}" title="点击修改${layouts[d.pages[i].kind][o.key + 1]}"`
          : ''
      return `<div class="txt"${attrs} style="${pos}color:${o.color};font-size:${o.size / 10}cqw;font-weight:${o.bold ? 700 : 400}">${esc(o.str)}</div>`
    })
    .join('')
  return `<div class="slide">${art(d.theme, cover)}${html}</div>`
}

// A shared scene keeps browser, slide show and exported geometry in sync.
const cachedPictures = new Map()
function localPicture(key) {
  if (!cachedPictures.has(key)) {
    const [prefix, bytes] = truckPics[key].data.split(',')
    const content = Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))
    cachedPictures.set(
      key,
      URL.createObjectURL(new Blob([content], { type: prefix.slice(5, -7) })),
    )
  }
  return cachedPictures.get(key)
}
function reportScene({ d, i, parts, text, rect, slots }) {
  const { kind, photo, v } = d.pages[i],
    t = d.theme,
    a = accents[t],
    c = colors[t],
    light = '#d9dde2',
    muted = '#60636a'
  function picture(key, x = 0, y = 0, w = 1000, h = 562.5) {
    if (truckPics[key])
      parts.push({ type: 'photo', photo: key, x, y, w, h, color: '#ffffff' })
  }
  if (kind === 'cover' || kind === 'closing') {
    if (t === reportTheme) picture('energyCover')
    const lines = v[0].length > 9
    text(
      0,
      54,
      lines ? 100 : 153,
      421,
      lines ? 119 : 68,
      lines ? 40 : 44,
      true,
      a,
    )
    rect(56, 235, 64, 4, a)
    text(1, 55, 260, 416, 79, 21, true, c)
    text(2, 55, 345, 405, 50, 16, false, c)
    return true
  }
  if (kind === 'section') {
    if (t === reportTheme) picture('energySection')
    text(1, 209, 206, 195, 135, 94, true, a)
    rect(565, 226, 62, 4, a)
    text(0, 562, 114, 406, 106, 38, true, c)
    text(2, 565, 263, 387, 146, 21, false, c)
    return true
  }
  text(0, 46, 35, 910, 50, 31, true, c)
  rect(48, 94, 905, 1.3, light)
  rect(48, 92, 70, 4, a)
  rect(48, 511, 905, 1, light)
  const label =
    d.pages[i].footerLabel ||
    d.pages[i].financeLabel ||
    d.pages[0]?.v?.[0]
  if (label) text(label, 143, 522, 664, 24, 13, false, muted)
  text(
    padded(i + 1) + '  /  ' + padded(d.pages.length),
    48,
    521,
    90,
    24,
    14,
    true,
    muted,
  )
  if (kind === 'compare' || kind === 'chart') return false
  if (kind === 'metrics') {
    for (let j = 0; j < 3; j++) {
      const x = 48 + j * 310
      if (j) rect(x - 18, 170, 1.3, 138, light)
      text(1 + j * 2, x + 9, 171, 267, 55, 21, true, c)
      text(2 + j * 2, x + 6, 231, 272, 82, 40, true, a)
    }
    rect(48, 373, 905, 89, '#f3f5f7')
    rect(48, 373, 5, 89, a)
    text(7, 72, 391, 858, 64, 21, true, c)
    return true
  }
  if (kind === 'list') {
    const image = truckPics[photo]
    if (image) {
      const h = Math.min(319, 461 / image.ratio),
        w = h * image.ratio
      picture(photo, 49 + (461 - w) / 2, 292 - h / 2, w, h)
      text('资料配图 · 非项目实景', 49, 303 + h / 2, 461, 25, 13, false, muted)
    }
    const x = image ? 540 : 49,
      width = image ? 408 : 900,
      step = 354 / slots
    for (let j = 0; j < slots; j++) {
      const y = 129 + step * j + (step - 110) / 2
      if (j) rect(x, y - 13 - (step - 110) / 2, width, 1, light)
      text(padded(j + 1), x, y + 9, 58, 60, image ? 25 : 31, true, a)
      text(
        j + 1,
        x + (image ? 51 : 79),
        y + 15,
        width - (image ? 51 : 79),
        82,
        image ? 18 : 22,
        false,
        c,
      )
    }
    return true
  }
  const step = 928 / slots
  for (let j = 0; j < slots; j++) {
    const x = 48 + j * step
    if (kind === 'steps') {
      rect(x, 197, step - 23, 2, light)
      rect(x, 197, 62, 4, a)
      text(padded(j + 1), x, 133, 105, 59, 38, true, a)
    } else {
      rect(x, 148, step - 23, 56, '#f3f5f7')
      rect(x, 148, 4, 56, a)
      text(padded(j + 1), x + 16, 157, 110, 44, 27, true, a)
    }
    text(j + 1, x + 3, 231, step - 33, 226, 22, false, c)
  }
  return true
}
function reportExample() {
  return {
    theme: reportTheme,
    pages: [
      page(
        'cover',
        '重卡充电站建设方案',
        '园区车队补能需求与分期建设建议',
        '项目组　·　交流示例',
      ),
      page('section', '车队补能需求', '01', '从车辆班次确定站点规模'),
      {
        ...page(
          'list',
          '场站布局要留足重卡转弯和等候空间',
          '沿实际行车路线测量门宽、转弯半径和道路净高。',
          '在装卸区外设置等候车位，避免排队车辆堵住货运通道。',
          '用最长的在运车型试停，核对充电口与枪线的位置。',
        ),
        photo: 'site',
      },
      page(
        'metrics',
        '按每天 60 车次估算，日补能需求为 1.2 万度',
        '每日补能车次',
        '60 车次',
        '单次补能量',
        '200 度',
        '每日补能量',
        '12,000 度',
        '示例测算按每车次 200 度计算。定容前还需核对到站时段和车辆受电能力。',
      ),
      page(
        'chart',
        '夜班回场时段的补能需求最高',
        '早班',
        '2400',
        '午间',
        '1800',
        '晚班',
        '3000',
        '夜班',
        '4800',
        '示例数据，单位为度。夜班占全天需求的 40%，应优先核对夜间并发能力。',
      ),
      page(
        'compare',
        '自用站与对外开放站的运营差异',
        '比较维度',
        '车队自用',
        '对外开放',
        '服务车辆',
        '固定线路和签约车队',
        '园区车辆及临时进站车辆',
        '调度方式',
        '按发车时间预约枪位',
        '高峰时段为签约车队预留枪位',
        '结算方式',
        '按车队账户汇总月结',
        '区分协议客户和临时订单',
      ),
      page(
        'cards',
        '试运营期间重点记录三项指标',
        '交付电量\n\n对比计划与实际充电量，查明订单未完成的原因。',
        '车辆周转\n\n记录到站与离场时间，分开统计等待和充电耗时。',
        '服务成本\n\n核对电费与结算记录，按实际电量计算服务成本。',
      ),
      page(
        'steps',
        '先试跑一条线路，再确定扩建规模',
        '现场踏勘\n\n车队提供车辆清单和班次，园区确认用地与供电条件。',
        '设备试充\n\n测量主力车型的充电曲线，记录多车补电时的功率。',
        '规模复核\n\n根据试运行记录确认首期枪位、配电容量和扩建条件。',
      ),
      page(
        'closing',
        '感谢交流',
        '共同确认踏勘日期和试跑线路。',
        '重卡补能项目组',
      ),
    ],
  }
}
