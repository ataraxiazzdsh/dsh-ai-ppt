const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const reportTheme = 6
const REPORT_LAYOUT = 'report'
const SOLAR_LAYOUT_VERSION = 2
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
  '能源红白',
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
// Native pages keep their original geometry. These palettes recolor their
// text, accents, surfaces and background while leaving pictures untouched.
// Theme 6 is the reusable red-and-white visual palette. Page structure is
// controlled separately by the fixed template's layout family.
const nativePalettes = [
  {
    base: bases[0],
    text: colors[0],
    accent: accents[0],
    panel: panels[0],
    line: '#343a6b',
    muted: '#b8b9df',
    onAccent: '#101231',
  },
  {
    base: bases[1],
    text: colors[1],
    accent: accents[1],
    panel: panels[1],
    line: '#ead1c2',
    muted: '#7d5b4b',
    onAccent: '#ffffff',
  },
  {
    base: bases[2],
    text: colors[2],
    accent: accents[2],
    panel: panels[2],
    line: '#c1dfd5',
    muted: '#3b7168',
    onAccent: '#ffffff',
  },
  {
    base: bases[3],
    text: colors[3],
    accent: accents[3],
    panel: panels[3],
    line: '#c9d8f6',
    muted: '#48659d',
    onAccent: '#ffffff',
  },
  {
    base: bases[4],
    text: colors[4],
    accent: accents[4],
    panel: panels[4],
    line: '#4a504a',
    muted: '#c2b79f',
    onAccent: bases[4],
  },
  {
    base: bases[5],
    text: colors[5],
    accent: accents[5],
    panel: panels[5],
    line: '#edc7bb',
    muted: '#8d5263',
    onAccent: '#ffffff',
  },
  {
    base: bases[6],
    text: colors[6],
    accent: accents[6],
    panel: panels[6],
    line: '#d9dde2',
    muted: '#60636a',
    onAccent: '#ffffff',
  },
]
const nativeSourceColors = {
  '#ffffff': 'white',
  '#f3f5f7': 'panel',
  '#d9dde2': 'line',
  '#c00000': 'accent',
  '#1d1d1a': 'text',
  '#333333': 'text',
  '#60636a': 'muted',
}
function nativePaletteFor(d) {
  const theme = Number.isInteger(d.nativeTheme)
    ? d.nativeTheme
    : d.manualTheme
      ? d.theme
      : null
  return nativePalettes[theme] || null
}
function nativePaint(color, palette, role = 'text') {
  if (!palette || !color) return color
  const normalized = String(color).toLowerCase()
  const source = nativeSourceColors[normalized]
  const mapped = {
    accent: 'accent',
    panel: 'panel',
    line: 'line',
    muted: 'muted',
    text: 'text',
    white: role === 'fill' ? 'panel' : 'onAccent',
  }
  if (source) return palette[mapped[source]]
  const hex = /^#([\da-f]{6})$/i.exec(normalized)?.[1]
  if (!hex) return color
  const [r, g, b] = hex.match(/../g).map((v) => parseInt(v, 16))
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    chroma = (max - min) / 255,
    lightness = (max + min) / 510
  if (role === 'line') return palette.line
  if (role === 'fill') {
    if (chroma < 0.12)
      return lightness > 0.92
        ? palette.panel
        : lightness > 0.77
          ? palette.line
          : palette.panel
    return palette.accent
  }
  if (chroma < 0.12) {
    if (lightness > 0.9) return palette.onAccent
    if (lightness < 0.38) return palette.text
    return palette.muted
  }
  if (lightness < 0.22) return palette.text
  return palette.accent
}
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
// Imported slides can contain many paragraphs or table cells. Unlike the
// creative layouts above, online long-form pages keep a variable text list.
layouts.bullets = ['导入长文页', '标题', '正文段落']
// PPTX pages converted without reflow keep their original geometry in
// page.layout. Every paragraph stays a normal, editable text field.
layouts.original = ['原版式页', '文字内容']
const bulletLimits = { title: 80, body: 300, items: 24 }
const originalLimits = { fields: 400, text: 3000 }
function page(kind, ...v) {
  if (kind === 'bullets') return { kind, v: v.map((s) => s ?? '') }
  return { kind, v: layouts[kind].slice(1).map((_, i) => v[i] ?? '') }
}
function pageLabel(kind, key) {
  if (kind === 'bullets') return key ? '正文 ' + key : '标题'
  if (kind === 'original') return key ? '文字 ' + (key + 1) : '标题'
  return layouts[kind]?.[key + 1] || '内容'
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
function styleTemplates() {
  return themes.map((name, theme) => ({
    name,
    theme,
    layoutFamily: 'standard',
    layoutVersion: SOLAR_LAYOUT_VERSION,
    pages: [
      page(
        'cover',
        name,
        '纯视觉主题   /   ' + padded(theme + 1),
        '重卡充电站   ·   视觉主题',
      ),
    ],
    info: '仅切换配色与背景',
  }))
}
function fixedTemplates() {
  const sitePages = siteTemplate.snapshot({
    template: 'site',
    data: siteTemplate.demoData(),
  }).pages
  return [
    {
      ...reportExample(),
      name: '数字能源汇报',
      info: '9 页固定模板 · 封面 / 章节 / 图文 / 指标 / 图表 / 对比 / 卡片 / 步骤 / 结束',
    },
    {
      template: 'site',
      name: '重卡充电场站 · 选址评估',
      info: '区位 / 车流 / 竞争 / 建设 / 投资门槛 / 风险行动',
      theme: reportTheme,
      layoutFamily: REPORT_LAYOUT,
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages: sitePages,
    },
    ...presets,
    ...(typeof userFixedTemplates === 'undefined' ? [] : userFixedTemplates),
  ]
}
function normalizeLayout(d) {
  if (d.layoutVersion == null) {
    if (d.layoutFamily == null)
      d.layoutFamily = d.theme === reportTheme ? REPORT_LAYOUT : 'standard'
    d.layoutVersion = SOLAR_LAYOUT_VERSION
  } else if (d.layoutFamily == null) {
    d.layoutFamily = d.pages.some((p) => p?.scene === REPORT_LAYOUT)
      ? REPORT_LAYOUT
      : 'standard'
  }
  return d
}
function isReportPage(d, i) {
  const p = d.pages[i]
  return p?.scene === REPORT_LAYOUT || (!p?.scene && d.layoutFamily === REPORT_LAYOUT)
}
const padded = (n) => String(n).padStart(2, '0')
function fieldMax(kind, k) {
  if (kind === 'bullets')
    return k === 0 ? bulletLimits.title : bulletLimits.body
  if (kind === 'original') return originalLimits.text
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
  if (d.pages[i]?.kind === 'original') return originalScene(d, i)
  const parts = pageScene(d, i)
  if (isReportPage(d, i) && truckPics.huaweiLogo)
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
  if (kind === 'bullets')
    return bulletScene({ d, i, parts, text, rect })
  const report = isReportPage(d, i)
  if (report || kind === 'section' || kind === 'closing') {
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
  if (!report) {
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
      const y = (report ? 126 : 158) + r * 82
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
          r === 0 ? nativePalettes[t].onAccent : c,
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
      text(
        d.pages[i].customPhoto ? '项目资料 · 用户提供' : '资料配图 · 非项目实景',
        510,
        472,
        300,
        30,
        14,
        false,
        a,
      )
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
  if (d.pages[i]?.kind === 'original')
    return originalSlide(d, i, interactive)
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
          ? ` data-key="${o.key}" title="点击修改${pageLabel(d.pages[i].kind, o.key)}"`
          : ''
      return `<div class="txt"${attrs} style="${pos}color:${o.color};font-size:${o.size / 10}cqw;font-weight:${o.bold ? 700 : 400}">${esc(o.str)}</div>`
    })
    .join('')
  return `<div class="slide">${art(d.theme, cover)}${html}</div>`
}

// The fidelity online page is built from a small, serializable model captured
// while the PPTX is open. Geometry uses the same 1000 × 562.5 units as scene().
function nativeColor(fill) {
  if (!fill?.color) return 'transparent'
  if (fill.opacity == null || fill.opacity >= 1) return fill.color
  const hex = /^#([\da-f]{6})$/i.exec(fill.color)?.[1]
  if (!hex) return fill.color
  const [r, g, b] = hex.match(/../g).map((v) => parseInt(v, 16))
  return `rgba(${r},${g},${b},${Math.max(0, Math.min(1, fill.opacity))})`
}
function nativePosition(o) {
  return `left:${o.x / 10}%;top:${o.y / 10}cqw;width:${o.w / 10}%;height:${o.h / 10}cqw;`
}
function originalScene(d, i) {
  const page = d.pages[i],
    model = page.layout || { parts: [] },
    assets = d.assets || {},
    palette = nativePaletteFor(d),
    parts = []
  for (const item of model.parts || []) {
    const box = { x: item.x, y: item.y, w: item.w, h: item.h }
    if (item.type === 'rect')
      parts.push({
        type: 'rect',
        ...box,
        color: nativePaint(item.fill?.color || '#ffffff', palette, 'fill'),
        opacity: item.fill?.opacity,
      })
    else if (item.type === 'image')
      parts.push({
        type: 'nativeImage',
        ...box,
        asset: item.asset,
        src: assets[item.asset] || '',
      })
    else if (item.type === 'table') {
      parts.push({ type: 'nativeTable', ...box })
    } else if (item.type === 'textbox') {
      if (item.fill)
        parts.push({
          type: 'rect',
          ...box,
          color: nativePaint(item.fill.color, palette, 'fill'),
          opacity: item.fill.opacity,
        })
      const pad = item.padding || {}
      for (const text of item.items || []) {
        const str =
          text.key == null ? text.text || '' : page.v[text.key] || ''
        parts.push({
          type: 'nativeText',
          key: text.key,
          str,
          x: item.x + (pad.left || 0),
          y: item.y + (pad.top || 0),
          w: Math.max(0, item.w - (pad.left || 0) - (pad.right || 0)),
          h: Math.max(0, item.h - (pad.top || 0) - (pad.bottom || 0)),
          size: text.size,
          pt: text.pt,
          bold: !!text.bold,
          italic: !!text.italic,
          color: nativePaint(text.color || '#1d1d1a', palette, 'text'),
          align: text.align || 'left',
          font: text.font,
          bullet: text.bullet,
        })
      }
    }
  }
  return parts
}
const nativeChartFallback = [
  '#4472c4',
  '#ed7d31',
  '#a5a5a5',
  '#ffc000',
  '#5b9bd5',
  '#70ad47',
]
function nativeChartNumber(value) {
  return Number.isFinite(value) ? String(Math.round(value * 1e6) / 1e6) : ''
}
function nativeChartLabel(value, options) {
  if (!Number.isFinite(value)) return ''
  const percent = options.showPercent && !options.showValue
  return nativeChartNumber(percent ? value : value) + (percent ? '%' : '')
}
// Native charts are ordinary SVG text and shapes inside the same slide box.
// They follow the theme palette without flattening the chart into a bitmap.
function originalChart(part, palette) {
  const width = Math.max(1, Number(part.w) || 1),
    height = Math.max(1, Number(part.h) || 1),
    horizontal = part.chartType === 'bar',
    grouping = part.grouping || 'clustered',
    stacked = ['stacked', 'percentStacked'].includes(grouping),
    percent = grouping === 'percentStacked',
    series = (part.series || []).filter((item) => item?.values?.length),
    categories = part.categories?.length
      ? part.categories.slice()
      : Array.from(
          { length: Math.max(0, ...series.map((item) => item.values.length)) },
          (_, index) => String(index + 1),
        ),
    seriesColors = series.map(
      (item, index) => item.color || nativeChartFallback[index % 6],
    ),
    values = series.map((item) =>
      categories.map((_, index) => {
        const value = Number(item.values[index])
        return item.values[index] != null && Number.isFinite(value) ? value : null
      }),
    ),
    marks = []
  if (percent)
    categories.forEach((_, column) => {
      const total = values.reduce(
        (sum, row) => sum + Math.abs(row[column] || 0),
        0,
      )
      if (total)
        values.forEach((row) => {
          if (row[column] != null) row[column] = (Math.abs(row[column]) / total) * 100
        })
    })
  const all = values.flat().filter(Number.isFinite),
    axis = part.valueAxis || {},
    min = Number.isFinite(axis.min)
      ? axis.min
      : percent
        ? 0
        : Math.min(0, ...all),
    maxValue = percent ? 100 : Math.max(0, ...all),
    max = Number.isFinite(axis.max) ? Math.max(axis.max, maxValue) : maxValue,
    topValue = max === min ? min + 1 : max,
    titleSize = 15 * 1.04167,
    legendShown = !!part.legend?.show,
    valueAxisShown = !!part.valueAxis && !part.valueAxis.hidden,
    categoryAxisShown = !part.categoryAxis?.hidden,
    categorySize = (part.categoryAxis?.fontSize || 16) * 1.04167,
    valueSize = (part.valueAxis?.fontSize || 12) * 1.04167,
    top = part.title ? 32 : 22,
    bottom =
      (horizontal ? (valueAxisShown ? 28 : 20) : 34) +
      (legendShown ? 22 : 0),
    left = horizontal
      ? Math.min(
          width * 0.42,
          Math.max(
            56,
            Math.max(
              0,
              ...categories.map((label) =>
                Array.from(String(label)).reduce(
                  (sum, char) => sum + (char.charCodeAt(0) < 128 ? 0.58 : 1),
                  0,
                ),
              ),
            ) *
              categorySize *
              0.98 +
              14,
          ),
        )
      : valueAxisShown
        ? valueSize * 3.2 + 12
        : 18,
    right = 18,
    plot = {
      x: left,
      y: top,
      w: Math.max(1, width - left - right),
      h: Math.max(1, height - top - bottom),
    },
    span = Math.max(1e-9, topValue - min),
    ratio = (value) => Math.max(0, Math.min(1, (value - min) / span)),
    svg = []
  if (part.background) {
    const fill = nativePaint(part.background.color, palette, 'fill')
    svg.push(
      `<rect x="0" y="0" width="${width}" height="${height}" fill="${nativeColor({ ...part.background, color: fill })}"/>`,
    )
  }
  if (part.plotBackground) {
    const fill = nativePaint(part.plotBackground.color, palette, 'fill')
    svg.push(
      `<rect x="${plot.x}" y="${plot.y}" width="${plot.w}" height="${plot.h}" fill="${nativeColor({ ...part.plotBackground, color: fill })}"/>`,
    )
  }
  if (part.title)
    svg.push(
      `<text x="${width / 2}" y="21" text-anchor="middle" font-size="${titleSize}" font-family="Microsoft YaHei" font-weight="700" fill="${nativePaint(part.valueAxis?.color || '#1d1d1a', palette, 'text')}">${esc(part.title)}</text>`,
    )
  const zero =
      horizontal
        ? plot.x + ratio(0) * plot.w
        : plot.y + (1 - ratio(0)) * plot.h,
    gridColor = palette?.line || part.valueAxis?.line || '#d9dde2'
  if (valueAxisShown && part.valueAxis?.gridlines)
    for (let tick = 0; tick <= 4; tick++) {
      const value = min + ((topValue - min) * tick) / 4,
        coordinate = horizontal
          ? plot.x + ratio(value) * plot.w
          : plot.y + (1 - ratio(value)) * plot.h
      svg.push(
        horizontal
          ? `<line x1="${coordinate}" y1="${plot.y}" x2="${coordinate}" y2="${plot.y + plot.h}" stroke="${gridColor}" stroke-width="0.8" opacity=".72"/>`
          : `<line x1="${plot.x}" y1="${coordinate}" x2="${plot.x + plot.w}" y2="${coordinate}" stroke="${gridColor}" stroke-width="0.8" opacity=".72"/>`,
      )
    }
  if (valueAxisShown && part.valueAxis?.line)
    svg.push(
      horizontal
        ? `<line x1="${zero}" y1="${plot.y}" x2="${zero}" y2="${plot.y + plot.h}" stroke="${nativePaint(part.valueAxis.line, palette, 'line')}" stroke-width="0.9"/>`
        : `<line x1="${plot.x}" y1="${zero}" x2="${plot.x + plot.w}" y2="${zero}" stroke="${nativePaint(part.valueAxis.line, palette, 'line')}" stroke-width="0.9"/>`,
    )
  if (categoryAxisShown && part.categoryAxis?.line)
    svg.push(
      horizontal
        ? `<line x1="${plot.x}" y1="${plot.y + plot.h}" x2="${plot.x + plot.w}" y2="${plot.y + plot.h}" stroke="${nativePaint(part.categoryAxis.line, palette, 'line')}" stroke-width="0.9"/>`
        : `<line x1="${plot.x}" y1="${plot.y + plot.h}" x2="${plot.x + plot.w}" y2="${plot.y + plot.h}" stroke="${nativePaint(part.categoryAxis.line, palette, 'line')}" stroke-width="0.9"/>`,
    )
  function addLabel(category, categoryIndex, seriesIndex, value, x, y, baseline, anchor, position) {
    const style = series[seriesIndex].dataLabels || part.dataLabels || {}
    if (!style.showValue && !style.showPercent && !style.showCategory && !style.showSeries)
      return
    let text = ''
    if (style.showValue || style.showPercent)
      text += nativeChartLabel(value, style)
    if (style.showCategory && category) text += (text ? ' ' : '') + category
    if (style.showSeries) text += (text ? ' ' : '') + (series[seriesIndex].name || '')
    if (!text) return
    const color = nativePaint(
        style.color || seriesColors[seriesIndex],
        palette,
        'accent',
      ),
      size = (style.fontSize || 12) * 1.04167
    svg.push(
      `<text x="${x}" y="${position === 'inside' ? y + size * 0.35 : y}" text-anchor="${anchor}" font-size="${size}" font-family="${esc(style.font || 'Arial')}" font-weight="${style.bold ? 700 : 400}" fill="${color}">${esc(text)}</text>`,
    )
  }
  const itemCount = categories.length,
    band = (horizontal ? plot.h : plot.w) / Math.max(1, itemCount),
    gap = Math.max(0, Number(part.gapWidth) || 0) / 100
  if (stacked) {
    const thickness = Math.max(2, band / (1 + gap))
    categories.forEach((category, column) => {
      let positive = 0,
        negative = 0
      const center = (horizontal ? plot.y : plot.x) + band * (column + 0.5),
        base = horizontal ? plot.x + ratio(0) * plot.w : plot.y + (1 - ratio(0)) * plot.h
      series.forEach((item, row) => {
        const value = values[row][column]
        if (value == null) return
        const positiveValue = value >= 0,
          start = positiveValue ? positive : negative,
          end = start + value
        if (positiveValue) positive = end
        else negative = end
        const endPoint = ratio(end),
          startPoint = ratio(start)
        if (horizontal) {
          const x = plot.x + Math.min(endPoint, startPoint) * plot.w,
            w = Math.max(0.6, Math.abs(endPoint - startPoint) * plot.w)
          svg.push(
            `<rect x="${x}" y="${center - thickness / 2}" width="${w}" height="${thickness}" fill="${nativePaint(seriesColors[row], palette, 'accent')}"/>`,
          )
          addLabel(category, column, row, value, x + w + 4, center + valueSize * 0.3, center, 'start')
        } else {
          const y = plot.y + (1 - Math.max(endPoint, startPoint)) * plot.h,
            h = Math.max(0.6, Math.abs(endPoint - startPoint) * plot.h)
          svg.push(
            `<rect x="${center - thickness / 2}" y="${y}" width="${thickness}" height="${h}" fill="${nativePaint(seriesColors[row], palette, 'accent')}"/>`,
          )
          addLabel(category, column, row, value, center, y + h + (value >= 0 ? 5 : 4 + valueSize), y, 'middle')
        }
      })
    })
  } else {
    const count = Math.max(1, series.length),
      thickness = band / (count + gap + Math.max(0, count - 1) * 0.12),
      groupWidth = thickness * count + thickness * 0.12 * Math.max(0, count - 1)
    categories.forEach((category, column) => {
      const center = (horizontal ? plot.y : plot.x) + band * (column + 0.5),
        start = center - groupWidth / 2
      series.forEach((item, row) => {
        const value = values[row][column]
        if (value == null) return
        const point = item.pointColors?.[column] || seriesColors[row],
          pointRatio = ratio(value),
          offset = start + row * thickness * 1.12,
          style = item.dataLabels || part.dataLabels || {},
          labelStyle = style
        if (horizontal) {
          const w = Math.max(0.6, Math.abs(pointRatio - ratio(0)) * plot.w),
            x = value >= 0 ? plot.x + ratio(0) * plot.w : plot.x + ratio(0) * plot.w - w,
            y = offset
          svg.push(
            `<rect x="${x}" y="${y}" width="${w}" height="${thickness}" fill="${nativePaint(point, palette, 'accent')}"/>`,
          )
          addLabel(
            category,
            column,
            row,
            value,
            value >= 0 ? x + w + 5 : x - 5,
            y + thickness / 2 + valueSize * 0.34,
            y,
            value >= 0 ? 'start' : 'end',
          )
        } else {
          const h = Math.max(0.6, Math.abs(ratio(value) - ratio(0)) * plot.h),
            x = offset,
            y = plot.y + (1 - Math.max(ratio(value), ratio(0))) * plot.h
          svg.push(
            `<rect x="${x}" y="${y}" width="${thickness}" height="${h}" fill="${nativePaint(point, palette, 'accent')}"/>`,
          )
          addLabel(
            category,
            column,
            row,
            value,
            x + thickness / 2,
            value >= 0 ? y - 5 : y + h + valueSize + 1,
            y,
            'middle',
          )
        }
      })
    })
  }
  if (categoryAxisShown)
    categories.forEach((category, index) => {
      const center = (horizontal ? plot.y : plot.x) + band * (index + 0.5),
        color = nativePaint(
          part.categoryAxis?.color || '#1d1d1a',
          palette,
          'text',
        )
      if (horizontal)
        svg.push(
          `<text x="${plot.x - 8}" y="${center + categorySize * 0.34}" text-anchor="end" font-size="${categorySize}" font-family="${esc(part.categoryAxis?.font || 'Microsoft YaHei')}" font-weight="${part.categoryAxis?.bold ? 700 : 400}" fill="${color}">${esc(category)}</text>`,
        )
      else
        svg.push(
          `<text x="${center}" y="${plot.y + plot.h + categorySize + 2}" text-anchor="middle" font-size="${categorySize}" font-family="${esc(part.categoryAxis?.font || 'Microsoft YaHei')}" font-weight="${part.categoryAxis?.bold ? 700 : 400}" fill="${color}">${esc(category)}</text>`,
        )
    })
  if (valueAxisShown)
    for (let tick = 0; tick <= 4; tick++) {
      const value = min + ((topValue - min) * tick) / 4,
        color = nativePaint(
          part.valueAxis?.color || '#60636a',
          palette,
          'text',
        )
      if (horizontal) {
        const x = plot.x + ratio(value) * plot.w
        svg.push(
          `<text x="${x}" y="${plot.y + plot.h + valueSize + 4}" text-anchor="middle" font-size="${valueSize}" font-family="${esc(part.valueAxis?.font || 'Arial')}" font-weight="${part.valueAxis?.bold ? 700 : 400}" fill="${color}">${esc(nativeChartNumber(value))}</text>`,
        )
      } else {
        const y = plot.y + (1 - ratio(value)) * plot.h
        svg.push(
          `<text x="${plot.x - 7}" y="${y + valueSize * 0.32}" text-anchor="end" font-size="${valueSize}" font-family="${esc(part.valueAxis?.font || 'Arial')}" font-weight="${part.valueAxis?.bold ? 700 : 400}" fill="${color}">${esc(nativeChartNumber(value))}</text>`,
        )
      }
    }
  if (legendShown) {
    const legendSize = 12 * 1.04167,
      total = series.length
    series.forEach((item, index) => {
      const x = width / 2 + (index - total / 2) * Math.min(160, width / Math.max(1, total + 0.5))
      svg.push(
        `<rect x="${x}" y="${height - 14}" width="9" height="9" fill="${nativePaint(seriesColors[index], palette, 'accent')}"/><text x="${x + 13}" y="${height - 6}" font-size="${legendSize}" font-family="Microsoft YaHei" fill="${nativePaint('#1d1d1a', palette, 'text')}">${esc(item.name || '')}</text>`,
      )
    })
  }
  return `<svg class="nativeChart" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(part.title || '图表')}" data-chart-type="${esc(part.chartType)}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" style="${nativePosition(part)}">${svg.join('')}</svg>`
}
function originalSlide(d, i, interactive) {
  const page = d.pages[i],
    model = page.layout || { parts: [] },
    assets = d.assets || {},
    palette = nativePaletteFor(d),
    paint = (fill, role = 'fill') =>
      fill
        ? {
            ...fill,
            color: nativePaint(fill.color, palette, role),
          }
        : fill
  const background = model.background || { color: '#ffffff' }
  const backdrop = palette
    ? `<div class="nativeRect" style="left:0;top:0;width:100%;height:100%;background:${palette.base}"></div>`
    : background.asset && assets[background.asset]
      ? `<img class="nativeImage" alt="" style="left:0;top:0;width:100%;height:100%" src="${esc(assets[background.asset])}">`
      : `<div class="nativeRect" style="left:0;top:0;width:100%;height:100%;background:${nativeColor({ color: background.color || '#ffffff' })}"></div>`
  const field = (text) => {
    const key = text.key
    const value =
      key == null
        ? text.text || ''
        : page.v[key] == null
          ? ''
          : String(page.v[key])
    const attrs =
      interactive && key != null
        ? ` data-key="${key}" title="点击修改${pageLabel('original', key)}"`
        : ''
    const bullet = text.bullet ? ` data-bullet="${esc(text.bullet)}"` : ''
    const style =
      `font-size:${Number(text.size || 18) / 10}cqw;` +
      `line-height:${Number(text.lineHeight || 1.17)};` +
      `color:${nativePaint(text.color || '#1d1d1a', palette, 'text')};` +
      `text-align:${['left', 'center', 'right', 'justify'].includes(text.align) ? text.align : 'left'};` +
      `font-weight:${text.bold ? 700 : 400};` +
      (text.italic ? 'font-style:italic;' : '') +
      (text.underline ? 'text-decoration:underline;' : '') +
      (text.font ? `font-family:'${text.font}',Microsoft YaHei,sans-serif;` : '')
    return `<div class="nativeField"${attrs}${bullet} style="${style}">${esc(value)}</div>`
  }
  const content = (model.parts || [])
    .map((part) => {
      const position = nativePosition(part)
      if (part.type === 'chart') return originalChart(part, palette)
      if (part.type === 'rect')
        return `<div class="nativeRect" style="${position}background:${nativeColor(paint(part.fill))};${part.radius ? `border-radius:${part.radius};` : ''}"></div>`
      if (part.type === 'image') {
        const src = assets[part.asset]
        return src
          ? `<img class="nativeImage" alt="" style="${position}" src="${esc(src)}">`
          : ''
      }
      if (part.type === 'textbox') {
        const pad = part.padding || {}
        const anchor =
          part.anchor === 'ctr'
            ? 'center'
            : part.anchor === 'b'
              ? 'flex-end'
              : 'flex-start'
        return `<div class="nativeTextBox" style="${position}justify-content:${anchor};padding:${(pad.top || 0) / 10}cqw ${(pad.right || 0) / 10}cqw ${(pad.bottom || 0) / 10}cqw ${(pad.left || 0) / 10}cqw;${part.fill ? `background:${nativeColor(paint(part.fill))};` : ''}">${(part.items || []).map(field).join('')}</div>`
      }
      if (part.type === 'table') {
        const cols = (part.colWidths || [])
          .map((w) => `<col style="width:${(100 * w) / part.w}%">`)
          .join('')
        const rowHeights = part.rowHeights || []
        const rows = (part.rows || [])
          .map(
            (row, i) =>
              `<tr${rowHeights[i] ? ` style="height:${rowHeights[i] / 10}cqw"` : ''}>${row
                .map((cell) => {
                  const align =
                    cell.anchor === 'ctr'
                      ? 'middle'
                      : cell.anchor === 'b'
                        ? 'bottom'
                        : 'top'
                  const border = cell.border
                    ? `${cell.borderWidth || 0.1}cqw solid ${nativePaint(cell.border, palette, 'line')}`
                    : 'none'
                  return `<td style="background:${nativeColor(paint(cell.fill))};vertical-align:${align};text-align:${cell.align || 'left'};border:${border};padding:${(cell.padding || 0) / 10}cqw;">${(cell.items || []).map(field).join('')}</td>`
                })
                .join('')}</tr>`,
          )
          .join('')
        return `<table class="nativeTable" style="${position}"><colgroup>${cols}</colgroup><tbody>${rows}</tbody></table>`
      }
      return ''
    })
    .join('')
  return `<div class="slide nativeSlide">${backdrop}${content}</div>`
}

// Online pages created from an imported PPTX can contain any number of
// paragraphs. Keep every paragraph as its own editable field and fit the
// typography to the page. The native exporter consumes these same text parts.
function bulletScene({ d, i, parts, text, rect }) {
  const { v, kind } = d.pages[i],
    t = d.theme,
    report = isReportPage(d, i),
    c = colors[t],
    a = accents[t],
    p = panels[t],
    style = nativePalettes[t],
    muted = report ? style.muted : c,
    light = report ? style.line : p
  if (report) {
    text(0, 46, 35, 910, 50, 31, true, c)
    rect(48, 94, 905, 1.3, light)
    rect(48, 92, 70, 4, a)
    rect(48, 511, 905, 1, light)
    const label = d.pages[i].footerLabel || d.pages[0]?.v?.[0]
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
  } else {
    text(0, 68, 55, 864, 64, 38, true, c)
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
  const x = report ? 72 : 96,
    mark = report ? 58 : 79,
    width = report ? 850 : 812,
    top = report ? 137 : 143,
    available = report ? 342 : 337
  const rows = v
    .slice(1)
    .map((value, index) => ({ value, key: index + 1 }))
    .filter(({ value }) => value.trim())
  rect(report ? 48 : 68, report ? 124 : 126, report ? 905 : 864, report ? 372 : 354, p)
  rect(report ? 48 : 68, report ? 124 : 126, 4, report ? 372 : 354, a)
  if (!rows.length) {
    text('本页没有正文，可在右侧添加文字。', x, top + 8, width, 42, 18, false, muted)
    return parts
  }
  const weights = (value) =>
    value.split('\n').map((line) =>
      Array.from(line).reduce(
        (sum, ch) => sum + (ch.codePointAt(0) < 128 ? 0.57 : 1),
        0,
      ),
    )
  const measured = (size) =>
    rows.map((row) => {
      const lines = weights(row.value).reduce(
        (sum, units) => sum + Math.max(1, Math.ceil(units / (width / size))),
        0,
      )
      return { ...row, lines, height: lines * size * 1.32 }
    })
  let size = 22,
    boxes
  while (size >= 12) {
    boxes = measured(size)
    const needed = boxes.reduce((sum, box) => sum + box.height, 0)
    const gaps = Math.max(0, boxes.length - 1) * Math.min(7, size * 0.32)
    if (needed + gaps <= available) break
    size--
  }
  size = Math.max(12, size)
  boxes = measured(size)
  const total = boxes.reduce((sum, box) => sum + box.height, 0)
  const gap =
    boxes.length > 1
      ? Math.max(
          Math.min(4, size * 0.18),
          Math.min(10, (available - total) / (boxes.length - 1)),
        )
      : 0
  const contentHeight = total + gap * Math.max(0, boxes.length - 1)
  let y = top + Math.max(0, (available - contentHeight) * 0.2)
  for (const box of boxes) {
    rect(mark, y + size * 0.52, 4.5, 4.5, a)
    text(box.key, x, y, width, box.height + 1, size, false, c)
    y += box.height + gap
  }
  return parts
}

// A shared scene keeps browser, slide show and exported geometry in sync.
const cachedPictures = new Map()
function hydratePhotoAssets(d) {
  if (d?.photos)
    for (const [key, value] of Object.entries(d.photos))
      if (key.startsWith('user-photo-') && value?.data)
        truckPics[key] = { data: value.data, ratio: value.ratio || 16 / 9 }
  return d
}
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
    style = nativePalettes[t],
    a = style.accent,
    c = style.text,
    panel = style.panel,
    light = style.line,
    muted = style.muted,
    onAccent = style.onAccent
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
    rect(48, 373, 905, 89, panel)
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
      text(
        d.pages[i].customPhoto ? '项目资料 · 用户提供' : '资料配图 · 非项目实景',
        49,
        303 + h / 2,
        461,
        25,
        13,
        false,
        muted,
      )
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
      rect(x, 148, step - 23, 56, panel)
      rect(x, 148, 4, 56, a)
      text(padded(j + 1), x + 16, 157, 110, 44, 27, true, onAccent)
    }
    text(j + 1, x + 3, 231, step - 33, 226, 22, false, c)
  }
  return true
}
function reportExample() {
  return {
    template: 'energy-report',
    theme: reportTheme,
    layoutFamily: REPORT_LAYOUT,
    layoutVersion: SOLAR_LAYOUT_VERSION,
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
    ].map((page) => ({ ...page, scene: REPORT_LAYOUT })),
  }
}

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
    const pages = rawPages.map((p, index) => ({
      ...p,
      scene: REPORT_LAYOUT,
      footerLabel,
      notes: notes[index],
    }))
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
        $('#siteSlide').innerHTML = slide({
          theme: reportTheme,
          layoutFamily: REPORT_LAYOUT,
          layoutVersion: SOLAR_LAYOUT_VERSION,
          pages: view.pages,
        }, selected)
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
      edit({
        theme: reportTheme,
        layoutFamily: REPORT_LAYOUT,
        layoutVersion: SOLAR_LAYOUT_VERSION,
        pages,
        modelInputs: next,
      })
      notify('已生成选址评估 PPT，可在编辑器中继续修改')
    }
    if (down) down.onclick = async () => {
      if (!view || down.disabled) return
      down.disabled = true
      try {
        remember()
        await download({
          theme: reportTheme,
          layoutFamily: REPORT_LAYOUT,
          layoutVersion: SOLAR_LAYOUT_VERSION,
          pages: structuredClone(view.pages),
          exportName: view.pages[0].v[0] + '-选址评估',
        })
      } finally {
        if (down.isConnected) down.disabled = false
      }
    }
    renderFields()
    refresh()
  }
  return { open, snapshot, fields, demoData, blankData, storageKey }
})()
