import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const solar = new URL('../solar/', import.meta.url)
function load(files, expose) {
  const context = vm.createContext({
    structuredClone,
    console,
    esc: (value) =>
      String(value)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('"', '&quot;'),
  })
  for (const file of files)
    vm.runInContext(readFileSync(new URL(file, solar), 'utf8'), context, {
      filename: file,
    })
  vm.runInContext(expose, context)
  return context
}
const text = (value, extra = {}) => ({
  original: value,
  value,
  ...extra,
})
function slide(values, notes = '') {
  const items = values.map((value, id) =>
    text(typeof value === 'string' ? value : value.value, {
      id,
      ...(typeof value === 'string' ? {} : value),
    }),
  )
  return { items, heading: items[0], notes }
}
const strip = (s) => s.replace(/\s+/g, '')

test('导入文字转为在线页：封面和要点沿用版式，长文分页且不丢内容', () => {
  const context = load(
    ['layouts.js', 'convert.js'],
    'globalThis.api = { officeOnline, fieldMax, scene };',
  )
  const { officeOnline, fieldMax, scene } = context.api
  const long = '本页用于核对一期建设的投资边界、电力接入与土地条件，所有结论须回到原始依据。'.repeat(13) +
    '最后一条结论必须完整保留。'
  const points = Array.from({ length: 20 }, (_, i) => `第 ${i + 1} 项：核对流量、价格、场地与回收假设。`)
  const source = {
    fileName: '重卡充电站_投资评估.pptx',
    slides: [
      slide(['重卡充电站投资评估', '一期建设方案汇报', '项目组 · 2026年12月'], '封面备注'),
      slide(['核心投资判断', '总投资与建设范围待正式询价确认。', '两项收入假设须经业务确认。', '测算结果仅作内部初筛。']),
      slide(['投资边界与核查依据', ...points, long, '页脚说明'], '请核对原文口径。'),
      slide([{ value: '2 / 4', counter: '2 / 4' }]),
    ],
  }
  const deck = officeOnline.convert(source, {
    id: '11111111-1111-4111-8111-111111111111',
    theme: 3,
    now: '2026-12-22T00:00:00.000Z',
  })
  assert.equal(deck.id, '11111111-1111-4111-8111-111111111111')
  assert.equal(deck.theme, 3)
  assert.equal(deck.exportName, '重卡充电站_投资评估')
  assert.equal(deck.origin.type, 'pptx')
  assert.equal(deck.origin.originalPages, 4)
  assert.equal(deck.pages[0].kind, 'cover')
  assert.deepEqual(Array.from(deck.pages[0].v), [
    '重卡充电站投资评估',
    '一期建设方案汇报',
    '项目组 · 2026年12月',
  ])
  assert.equal(deck.pages[0].notes, '封面备注')
  assert.equal(deck.pages[1].kind, 'list')
  assert.equal(deck.pages[1].v.length, 4)
  const bullets = deck.pages.filter((p) => p.kind === 'bullets')
  assert.ok(bullets.length >= 3, '长文和多条要点应分到多个在线页')
  assert.deepEqual(Array.from(deck.origin.placeholders), [4])
  assert.match(deck.pages.at(-1).v[0], /未识别到文字/)
  assert.equal(deck.pages.at(-1).importedEmpty, true)
  for (const [i, page] of deck.pages.entries()) {
    assert.ok(['cover', 'list', 'bullets'].includes(page.kind), page.kind)
    page.v.forEach((value, field) => {
      assert.equal(typeof value, 'string')
      assert.ok(Array.from(value).length <= fieldMax(page.kind, field), `第 ${i + 1} 页字段 ${field} 超长`)
      if (page.kind === 'bullets' && field) assert.ok(Array.from(value).length <= 300)
    })
    if (page.kind === 'bullets') assert.ok(page.v.length <= 25)
  }
  // Every source paragraph is either a native semantic field or a body row.
  const generated = bullets.flatMap((p) => p.v.slice(1)).join('')
  const actual = strip(points.join('') + long + '页脚说明')
  assert.equal(strip(generated), actual)
  assert.match(bullets[0].notes, /核对原文口径/)
  assert.ok(bullets.slice(1).every((p) => !p.notes))
  // The renderer keeps every paragraph addressable as an editable field.
  for (const page of bullets) {
    const index = deck.pages.indexOf(page)
    const parts = scene(deck, index).filter((part) => part.type === 'text')
    for (let k = 1; k < page.v.length; k++) {
      const part = parts.find((item) => item.key === k)
      assert.ok(part, `第 ${index + 1} 页正文 ${k} 没有渲染`)
      assert.ok(part.size >= 12)
      assert.ok(part.y + part.h <= 495, `第 ${index + 1} 页正文 ${k} 超出画布`)
    }
  }
})

test('超长标题不截断原文；续页标题仍符合字段限制', () => {
  const context = load(['layouts.js', 'convert.js'], 'globalThis.api = officeOnline;')
  const title = '这是一个用于验证超长标题处理方式的段落'.repeat(5)
  assert.ok(Array.from(title).length > 80)
  const body = Array.from({ length: 22 }, (_, i) => `第${i + 1}条：保留原文和标点。`)
  const deck = context.api.convert({
    fileName: '标题测试.pptx',
    slides: [slide([title, ...body])],
  }, { id: '22222222-2222-4222-8222-222222222222', theme: 6 })
  assert.ok(deck.pages.length >= 2)
  assert.ok(deck.pages.every((p) => p.kind === 'bullets'))
  const first = deck.pages[0]
  assert.equal(Array.from(first.v[0]).length, 80)
  assert.match(first.v[0], /…$/)
  assert.equal(first.v[1], title, '标题原文完整进入正文，不截断')
  for (const page of deck.pages) {
    assert.ok(Array.from(page.v[0]).length <= 80)
    assert.ok(page.v.every((value) => value.length <= 300))
  }
})

test('表格按行整理成可编辑内容，相邻短标签合并但不丢单元格', () => {
  const context = load(
    ['layouts.js', 'finance-model.js', 'finance.js', 'convert.js', 'actions.js'],
    'globalThis.api = { officeOnline, solarActions };',
  )
  const { officeOnline, solarActions } = context.api
  const tbl = { localName: 'tbl' }
  const tc = { localName: 'tc', parentElement: tbl }
  const cells = [
    ['项目', '现状', '备注'],
    ['站点地址', '示例物流园区', '待实地核验'],
    ['电力条件', '拟接入 1,000 kVA', '正式接入待确认'],
  ]
  const tableItems = cells.flatMap((row, r) =>
    row.map((value, c) => ({
      value,
      label: `表格 ${r + 1} 行 ${c + 1} 列`,
      parent: tc,
    })),
  )
  const deck = officeOnline.convert(
    {
      fileName: '表格测试.pptx',
      slides: [
        slide([
          '投资数据',
          '站点概况',
          '1,200 kW',
          '项目总投资',
          '240 万元',
          ...tableItems,
        ]),
      ],
    },
    { id: '44444444-4444-4444-8444-444444444444', theme: 3 },
  )
  assert.equal(deck.pages.length, 1, '一个普通表格应留在一张在线页中')
  const page = deck.pages[0]
  assert.equal(page.kind, 'bullets')
  assert.equal(page.v[1], '站点概况 · 1,200 kW · 项目总投资 · 240 万元')
  assert.equal(page.v[2], '项目｜现状｜备注')
  assert.equal(page.v[3], '项目：站点地址；现状：示例物流园区；备注：待实地核验')
  assert.equal(page.v[4], '项目：电力条件；现状：拟接入 1,000 kVA；备注：正式接入待确认')
  // Cell wording and headings are all present in the semantic rows.
  for (const row of cells) {
    for (const cell of row) assert.ok(page.v.slice(1).join('').includes(cell), cell)
  }
  // The compacted line stays a normal editable text field.
  const view = solarActions.describe(deck, 0)
  assert.equal(view.pages[0].labels.length, page.v.length)
  assert.equal(view.origin.fileName, '表格测试.pptx')
  assert.equal(view.origin.originalPages, 1)
})

test('AI 可逐段修改、一次重排或新增长文页，原稿保持不变', () => {
  const context = load(
    ['layouts.js', 'finance-model.js', 'finance.js', 'actions.js'],
    'globalThis.api = solarActions;',
  )
  const actions = context.api
  const source = {
    id: '33333333-3333-4333-8333-333333333333',
    theme: 3,
    pages: [
      { kind: 'cover', v: ['导入的演示稿', '副标题', '项目组'] },
      { kind: 'bullets', v: ['原页面标题', '第一段原文。', '第二段原文。', '第三段原文。'], notes: '原有备注' },
    ],
  }
  const view = actions.describe(source, 1)
  assert.equal(view.layouts.bullets[0], '导入长文页')
  assert.deepEqual(Array.from(view.pages[1].labels), ['标题', '正文 1', '正文 2', '正文 3'])
  assert.deepEqual(Array.from(view.pages[1].v), source.pages[1].v)
  const plan = actions.propose(source, 1, [
    { op: 'set', page: 2, field: 1, text: '第一段已由 AI 改写。' },
    { op: 'set', page: 1, field: 0, text: '封面新标题' },
    { op: 'set', page: 1, field: 1, text: '新的副标题' },
    { op: 'set', page: 1, field: 2, text: '新的署名' },
    { op: 'add', after: 2, kind: 'bullets', values: ['新增的长文页', '正文一', '正文二', '正文三'] },
  ])
  assert.equal(plan.deck.pages[1].v[1], '第一段已由 AI 改写。')
  assert.equal(plan.deck.pages[1].notes, '原有备注')
  assert.equal(plan.deck.pages[1].v[3], '第三段原文。')
  assert.deepEqual(Array.from(plan.deck.pages[0].v), ['封面新标题', '新的副标题', '新的署名'])
  assert.equal(plan.deck.pages[2].kind, 'bullets')
  assert.equal(plan.deck.pages[2].v.length, 4)
  assert.equal(source.pages[1].v[1], '第一段原文。', '提案不能修改原稿引用')
  assert.equal(source.pages.length, 2)
  const cleared = actions.propose(source, 1, [{ op: 'set', page: 2, field: 2, text: '' }])
  assert.equal(cleared.deck.pages[1].v[2], '')
  assert.ok(!cleared.deck.pages[1].v.includes(undefined))
  // Manual edits are protected and reported like the existing semantic pages.
  const edited = structuredClone(source)
  edited.pages[1].manual = [1]
  const overwrite = actions.propose(edited, 1, [{ op: 'bullets', page: 2, values: ['新标题', '新正文'] }])
  assert.ok(overwrite.warnings.includes('覆盖手动修改'))
  assert.equal(overwrite.deck.pages[1].v.length, 2)
  assert.ok(actions.propose(source, 1, [{ op: 'theme', theme: 6 }]))
  assert.throws(
    () => actions.propose(source, 1, [{ op: 'set', page: 2, field: 1, text: '长'.repeat(301) }]),
    /文字过长/,
  )
  assert.throws(
    () => actions.propose(source, 1, [{ op: 'set', page: 2, field: 4, text: '不存在的字段' }]),
    /指令不符合/,
  )
  assert.throws(
    () => actions.propose(source, 1, [{ op: 'add', after: 2, kind: 'bullets', values: ['标题', ...Array(25).fill('正文')] }]),
    /指令不符合/,
  )
  assert.throws(
    () => actions.propose(source, 1, [{ op: 'bullets', page: 1, values: ['不能重排封面'] }]),
    /仅导入的长文页/,
  )
})

test('保留原版式转换：背景、形状、字体、图片与表格进入在线稿', () => {
  const context = load(
    ['layouts.js', 'convert.js'],
    'globalThis.api = { officeOnline, slide };',
  )
  const { officeOnline, slide } = context.api
  const fields = ['原稿标题', '表格中的说明', '页脚备注']
  const model = {
    background: { color: '#ffffff', asset: 'a1' },
    fields,
    warnings: [],
    parts: [
      { type: 'image', asset: 'a1', x: 0, y: 0, w: 1000, h: 562.5 },
      {
        type: 'rect',
        x: 48,
        y: 92,
        w: 70,
        h: 4,
        fill: { color: '#c00000', opacity: 1 },
      },
      {
        type: 'textbox',
        x: 46,
        y: 35,
        w: 910,
        h: 50,
        anchor: 't',
        padding: { left: 0, top: 0, right: 0, bottom: 0 },
        fill: null,
        items: [
          {
            key: 0,
            size: 30.03,
            pt: 28.83,
            bold: true,
            italic: false,
            color: '#1d1d1a',
            align: 'left',
            font: 'Microsoft YaHei',
            bullet: null,
          },
        ],
      },
      {
        type: 'table',
        x: 70,
        y: 148,
        w: 860,
        h: 82,
        colWidths: [180, 340, 340],
        rowHeights: [82],
        rows: [
          [
            {
              fill: { color: '#f3f5f7', opacity: 1 },
              border: '#d9dde2',
              borderWidth: 0.1,
              padding: 6.75,
              anchor: 'ctr',
              items: [
                {
                  key: 1,
                  size: 17.7,
                  pt: 17,
                  bold: false,
                  italic: false,
                  color: '#1d1d1a',
                  align: 'center',
                  font: 'Microsoft YaHei',
                },
              ],
            },
          ],
        ],
      },
      {
        type: 'textbox',
        x: 48,
        y: 521,
        w: 90,
        h: 24,
        anchor: 't',
        padding: { left: 0, top: 0, right: 0, bottom: 0 },
        items: [
          {
            key: null,
            text: '01 / 01',
            size: 13.02,
            pt: 13.02,
            color: '#60636a',
          },
        ],
      },
    ],
  }
  const source = {
    fileName: '版式保留测试.pptx',
    assets: { a1: 'data:image/png;base64,AAAA' },
    slides: [{ onlineLayout: model, notes: '原有演讲备注', items: [] }],
  }
  const deck = officeOnline.convert(source, {
    mode: 'preserve',
    id: '55555555-5555-4555-8555-555555555555',
    now: '2026-12-22T00:00:00.000Z',
  })
  assert.equal(deck.pages.length, 1)
  assert.equal(deck.pages[0].kind, 'original')
  assert.deepEqual(Array.from(deck.pages[0].v), fields)
  assert.equal(deck.pages[0].notes, '原有演讲备注')
  assert.equal(deck.origin.mode, 'preserve')
  assert.equal(deck.origin.originalPages, 1)
  assert.equal(deck.assets.a1, 'data:image/png;base64,AAAA')
  assert.deepEqual(deck.pages[0].layout.parts, model.parts)
  const html = slide(deck, 0, true)
  assert.match(html, /class="slide nativeSlide"/)
  assert.match(html, /class="nativeImage"/)
  assert.match(html, /background:#c00000/)
  assert.match(html, /font-size:3\.003cqw/)
  assert.match(html, /font-weight:700/)
  assert.match(html, /data-key="0"/)
  assert.match(html, /data-key="1"/)
  assert.match(html, /<table class="nativeTable"/)
  assert.match(html, /<tr style="height:8\.2cqw">/)
  assert.match(html, /padding:0\.675cqw/)
  assert.ok(!html.includes('padding:6.75cqw'), '单元格内边距与页面单位保持同一尺度')
  assert.match(html, /01 \/ 01/)
  assert.ok(!html.includes('data-key="2"'), '自动页码保留为静态文字')
  assert.match(html, /原稿标题/)
})

test('原版式在线稿切换全局风格：只重绘配色与背景，保留几何、图片和可编辑文字', () => {
  const context = load(
    ['layouts.js', 'convert.js'],
    'globalThis.api = { officeOnline, slide, nativePaletteFor, nativePalettes };',
  )
  const { officeOnline, slide, nativePaletteFor, nativePalettes } = context.api
  const model = {
    background: { color: '#ffffff', asset: 'paper' },
    fields: ['经营结论', '比较维度', '6泊位起步'],
    warnings: [],
    parts: [
      {
        type: 'image',
        asset: 'logo',
        x: 836,
        y: 518,
        w: 104,
        h: 23,
      },
      {
        type: 'rect',
        x: 48,
        y: 92,
        w: 70,
        h: 4,
        fill: { color: '#c00000', opacity: 1 },
      },
      {
        type: 'textbox',
        x: 46,
        y: 35,
        w: 910,
        h: 50,
        items: [
          {
            key: 0,
            size: 30,
            bold: true,
            color: '#1d1d1a',
            align: 'left',
          },
          {
            key: null,
            text: '页脚说明',
            size: 13,
            color: '#60636a',
          },
        ],
      },
      {
        type: 'table',
        x: 70,
        y: 148,
        w: 860,
        h: 164,
        colWidths: [180, 340, 340],
        rowHeights: [82, 82],
        rows: [
          [
            {
              fill: { color: '#c00000', opacity: 1 },
              border: '#d9dde2',
              padding: 6.75,
              anchor: 'ctr',
              items: [{ key: 1, size: 18, color: '#ffffff' }],
            },
          ],
          [
            {
              fill: { color: '#f3f5f7', opacity: 1 },
              border: '#d9dde2',
              padding: 6.75,
              anchor: 't',
              items: [{ key: 2, size: 18, color: '#1d1d1a' }],
            },
          ],
        ],
      },
    ],
  }
  const source = {
    fileName: '全局风格验证.pptx',
    assets: {
      paper: 'data:image/png;base64,UEFQRVI=',
      logo: 'data:image/png;base64,TE9HTw==',
    },
    slides: [{ onlineLayout: model, notes: '', items: [] }],
  }
  const original = officeOnline.convert(source, {
    mode: 'preserve',
    id: '77777777-7777-4777-8777-777777777777',
  })
  assert.equal(original.theme, 6, '未手动换肤时以数字能源汇报作为新增页面的默认风格')
  assert.equal(nativePaletteFor(original), null, '默认仍保持原稿外观')
  const raw = slide(original, 0, true)
  assert.equal((raw.match(/class="nativeImage"/g) || []).length, 2)
  assert.match(raw, /background:#c00000/)
  assert.match(raw, /background:#f3f5f7/)
  assert.match(raw, /data:image\/png;base64,UEFQRVI=/)

  for (const theme of [0, 1, 2, 3, 4, 5, 6]) {
    const restyled = slide({ ...original, theme, nativeTheme: theme }, 0, true)
    assert.ok(
      restyled.includes(`background:${nativePalettes[theme].base}`),
      `主题 ${theme} 的背景生效`,
    )
    assert.match(restyled, /data-key="0"/)
    assert.match(restyled, /data-key="2"/)
    assert.ok(
      restyled.includes('data:image/png;base64,TE9HTw=='),
      'Logo 图片不随配色改动',
    )
  }

  const fresh = slide({ ...original, theme: 2, nativeTheme: 2 }, 0, true)
  assert.match(fresh, /background:#e1f2eb/)
  assert.match(fresh, /background:#137560/)
  assert.match(fresh, /background:#f8fffc/)
  assert.match(fresh, /color:#133f39/)
  assert.match(fresh, /color:#3b7168/)
  assert.match(fresh, /color:#ffffff/, '表头白字保持对比')
  assert.ok(!fresh.includes('#c00000'), '原稿红色强调已换为当前主题强调色')
  assert.ok(!fresh.includes('#f3f5f7'), '原稿浅灰底面已换为当前主题面板色')
  assert.ok(!fresh.includes('UEFQRVI='), '换肤后使用主题背景，不再叠加原纯色位图')
  assert.equal((fresh.match(/class="nativeImage"/g) || []).length, 1)

  const dark = slide({ ...original, theme: 0, nativeTheme: 0 }, 0, true)
  assert.match(dark, /color:#ffffff/)
  assert.match(dark, /color:#101231/, '深色主题的表头使用深色文字')
  assert.match(dark, /background:#22264c/)

  const savedBeforeUpgrade = { ...original, theme: 2, manualTheme: true }
  assert.equal(nativePaletteFor(savedBeforeUpgrade), nativePalettes[2])
  assert.match(slide(savedBeforeUpgrade, 0, true), /background:#e1f2eb/)
  assert.deepEqual(model.parts[1].fill, { color: '#c00000', opacity: 1 })
  assert.equal(model.parts[2].items[0].color, '#1d1d1a', '重绘不修改原稿模型')
})

test('保真在线稿可由 AI 原位改写，样式结构保持不变', () => {
  const context = load(
    ['layouts.js', 'finance-model.js', 'finance.js', 'actions.js'],
    'globalThis.api = solarActions;',
  )
  const actions = context.api
  const source = {
    id: '66666666-6666-4666-8666-666666666666',
    theme: 3,
    assets: { a1: 'data:image/png;base64,AAAA' },
    pages: [
      {
        kind: 'original',
        v: ['原标题', '第一段正文', '第二段正文'],
        layout: {
          background: { color: '#ffffff', asset: 'a1' },
          parts: [
            {
              type: 'textbox',
              x: 46,
              y: 35,
              w: 910,
              h: 50,
              items: [{ key: 0, size: 30, bold: true, color: '#1d1d1a' }],
            },
            {
              type: 'textbox',
              x: 72,
              y: 160,
              w: 850,
              h: 160,
              items: [
                { key: 1, size: 21, color: '#1d1d1a' },
                { key: 2, size: 21, color: '#1d1d1a' },
              ],
            },
          ],
        },
      },
    ],
  }
  const before = structuredClone(source.pages[0].layout)
  const view = actions.describe(source, 0)
  assert.equal(view.pages[0].kind, 'original')
  assert.deepEqual(Array.from(view.pages[0].labels), ['标题', '文字 2', '文字 3'])
  const plan = actions.propose(source, 0, [
    { op: 'set', page: 1, field: 0, text: 'AI 改写后的标题' },
    { op: 'set', page: 1, field: 2, text: '' },
  ])
  assert.deepEqual(Array.from(plan.deck.pages[0].v), [
    'AI 改写后的标题',
    '第一段正文',
    '',
  ])
  assert.deepEqual(plan.deck.pages[0].layout, before)
  assert.deepEqual(plan.deck.assets, source.assets)
  assert.equal(source.pages[0].v[0], '原标题', '提案不修改原稿引用')
  assert.throws(
    () =>
      actions.propose(source, 0, [
        {
          op: 'add',
          after: 1,
          kind: 'original',
          values: ['不能凭空新增没有版式的原版页'],
        },
      ]),
    /指令不符合/,
  )
  assert.throws(
    () =>
      actions.propose(source, 0, [
        { op: 'layout', page: 1, kind: 'cards' },
      ]),
    /指令不符合/,
  )
  const restyled = actions.propose(source, 0, [{ op: 'theme', theme: 4 }])
  assert.equal(restyled.deck.theme, 4)
  assert.equal(restyled.deck.nativeTheme, 4, 'AI 换风格也重绘原版式页')
  assert.deepEqual(restyled.deck.pages[0].layout, before)
  assert.deepEqual(restyled.deck.pages[0].v, source.pages[0].v)
  assert.match(restyled.changes.join('\n'), /切换风格 · 墨金典雅/)
})

test('保真 PPTX 导出使用当前全局风格，图片和可编辑对象不丢失', () => {
  const context = load(
    ['layouts.js', 'export.js'],
    'globalThis.api = { drawOriginalNative, nativePalettes };',
  )
  const { drawOriginalNative, nativePalettes } = context.api
  const layout = {
    background: { color: '#ffffff', asset: 'paper' },
    parts: [
      { type: 'image', asset: 'logo', x: 836, y: 518, w: 104, h: 23 },
      {
        type: 'rect',
        x: 48,
        y: 92,
        w: 70,
        h: 4,
        fill: { color: '#c00000', opacity: 1 },
      },
      {
        type: 'textbox',
        x: 46,
        y: 35,
        w: 910,
        h: 50,
        items: [{ key: 0, size: 30, pt: 28.8, bold: true, color: '#1d1d1a' }],
      },
      {
        type: 'table',
        x: 70,
        y: 148,
        w: 860,
        h: 164,
        colWidths: [520, 340],
        rowHeights: [82, 82],
        rows: [
          [
            {
              fill: { color: '#c00000', opacity: 1 },
              border: '#d9dde2',
              padding: 6.75,
              anchor: 'ctr',
              items: [{ key: 1, size: 18, color: '#ffffff' }],
            },
          ],
          [
            {
              fill: { color: '#f3f5f7', opacity: 1 },
              border: '#d9dde2',
              padding: 6.75,
              anchor: 't',
              items: [{ key: 2, size: 18, color: '#1d1d1a' }],
            },
          ],
        ],
      },
    ],
  }
  const deck = {
    theme: 2,
    nativeTheme: 2,
    assets: {
      paper: 'data:image/png;base64,UEFQRVI=',
      logo: 'data:image/png;base64,TE9HTw==',
    },
    pages: [{ kind: 'original', v: ['经营结论', '比较维度', '6泊位起步'], layout }],
  }
  const render = (source) => {
    const calls = { shapes: [], images: [], texts: [], tables: [] }
    const sheet = {
      addShape: (shape, options) => calls.shapes.push({ shape, options }),
      addImage: (options) => calls.images.push(options),
      addText: (text, options) => calls.texts.push({ text, options }),
      addTable: (cells, options) => calls.tables.push({ cells, options }),
    }
    drawOriginalNative({ ShapeType: { rect: 'rect' } }, sheet, source, 0, 13.333333, 7.5)
    return calls
  }
  const themed = render(deck)
  assert.equal(themed.shapes.length, 1)
  assert.equal(themed.shapes[0].options.fill.color, '137560')
  assert.equal(themed.images.length, 1)
  assert.equal(themed.images[0].data, deck.assets.logo)
  assert.equal(themed.texts.length, 1)
  assert.equal(themed.texts[0].text, '经营结论')
  assert.equal(themed.texts[0].options.color, '133F39')
  assert.equal(themed.tables.length, 1)
  const table = themed.tables[0]
  assert.equal(table.cells[0][0].options.fill.color, '137560')
  assert.equal(table.cells[0][0].options.color, 'FFFFFF')
  assert.equal(table.cells[1][0].options.fill.color, 'F8FFFC')
  assert.equal(table.cells[1][0].options.color, '133F39')
  assert.equal(table.options.border.color, nativePalettes[2].line.replace('#', '').toUpperCase())
  assert.deepEqual(layout.parts[1].fill, { color: '#c00000', opacity: 1 })

  const report = render({ ...deck, theme: 6, nativeTheme: 6 })
  assert.equal(report.shapes[0].options.fill.color, 'C00000')
  assert.equal(report.tables[0].cells[0][0].options.fill.color, 'C00000')
  assert.equal(report.tables[0].cells[1][0].options.fill.color, 'F3F5F7')
  assert.equal(report.texts[0].options.color, '1D1D1A')
})

const reportChart = {
  type: 'chart',
  x: 74,
  y: 151,
  w: 851,
  h: 238,
  chartType: 'column',
  grouping: 'clustered',
  categories: ['充电设备', '配电与接入', '土建工程', '前期及其他'],
  series: [
    {
      name: '一期投资构成：设备、配电接入、土建与前期',
      color: '#c00000',
      values: [176, 92, 55, 24.5],
      dataLabels: {
        showValue: true,
        color: '#c00000',
        fontSize: 12,
        font: 'Arial',
        bold: false,
        format: 'General',
      },
    },
  ],
  title: null,
  legend: { show: false, position: 'b' },
  gapWidth: 150,
  overlap: 0,
  categoryAxis: {
    hidden: false,
    line: null,
    color: '#1d1d1a',
    fontSize: 16,
    font: 'Microsoft YaHei',
  },
  valueAxis: { hidden: true, min: 0, max: 221.76, gridlines: false, line: null },
  background: null,
  plotBackground: null,
}

test('原版式柱状图转在线稿：绘制柱形、数值和类别标签，并随全局风格换色', () => {
  const context = load(['layouts.js'], 'globalThis.api = { slide };')
  const { slide } = context.api
  const source = structuredClone(reportChart)
  const deck = {
    theme: 6,
    pages: [
      {
        kind: 'original',
        v: [],
        layout: { background: { color: '#ffffff' }, parts: [reportChart] },
      },
    ],
  }
  const original = slide(deck, 0)
  assert.match(original, /<svg class="nativeChart"[^>]*data-chart-type="column"/)
  assert.match(original, /viewBox="0 0 851 238"/)
  assert.equal((original.match(/<rect /g) || []).length, 4, '四个数据柱而非空白占位')
  assert.match(original, /fill="#c00000"/)
  assert.equal((original.match(/fill="#c00000">176<\/text>/g) || []).length, 1)
  for (const value of ['176', '92', '55', '24.5'])
    assert.match(original, new RegExp(`fill="#c00000">${value.replace('.', '\\.')}<\\/text>`))
  for (const category of reportChart.categories)
    assert.match(original, new RegExp(`>${category}<\\/text>`))
  assert.match(original, /fill="#1d1d1a">充电设备<\/text>/)
  assert.ok(!original.includes('暂未支持'))

  const dark = slide({ ...deck, theme: 0, nativeTheme: 0 }, 0)
  assert.equal((dark.match(/<rect /g) || []).length, 4)
  assert.match(dark, /fill="#abaaFF"/)
  assert.match(dark, /fill="#abaaFF">176<\/text>/)
  assert.match(dark, /fill="#ffffff">充电设备<\/text>/)
  assert.ok(!dark.includes('#c00000'), '柱形和数值标签随主题替换原红色')

  const fresh = slide({ ...deck, theme: 2, nativeTheme: 2 }, 0)
  assert.match(fresh, /fill="#137560"/)
  assert.match(fresh, /fill="#133f39">充电设备<\/text>/)
  assert.deepEqual(reportChart, source, '图表重绘不修改捕获的数据模型')
})

test('保真 PPTX 导出把原稿柱状图写为当前主题的可编辑图表', () => {
  const context = load(
    ['layouts.js', 'export.js'],
    'globalThis.api = { drawOriginalNative };',
  )
  const { drawOriginalNative } = context.api
  const render = (deck) => {
    const charts = []
    const sheet = {
      addChart: (type, data, options) => charts.push({ type, data, options }),
      addShape() {},
      addImage() {},
      addText() {},
      addTable() {},
    }
    drawOriginalNative(
      { ChartType: { bar: 'bar' }, ShapeType: { rect: 'rect' } },
      sheet,
      deck,
      0,
      13.333333,
      7.5,
    )
    return charts
  }
  const base = {
    assets: {},
    pages: [
      {
        kind: 'original',
        v: [],
        layout: { background: { color: '#ffffff' }, parts: [reportChart] },
      },
    ],
  }
  const dark = render({ ...base, theme: 0, nativeTheme: 0 })[0]
  assert.equal(dark.type, 'bar')
  assert.equal(dark.data.length, 1)
  assert.equal(dark.data[0].name, reportChart.series[0].name)
  assert.deepEqual(Array.from(dark.data[0].labels), reportChart.categories)
  assert.deepEqual(Array.from(dark.data[0].values), [176, 92, 55, 24.5])
  assert.equal(dark.options.barDir, 'col')
  assert.equal(dark.options.barGrouping, 'clustered')
  assert.deepEqual(Array.from(dark.options.chartColors), ['ABAAFF'])
  assert.equal(dark.options.dataLabelColor, 'ABAAFF')
  assert.equal(dark.options.catAxisLabelColor, 'FFFFFF')
  assert.equal(dark.options.valAxisHidden, true)
  assert.equal(dark.options.valAxisMaxVal, 221.76)
  assert.equal(dark.options.showTitle, false)
  assert.equal(dark.options.showLegend, false)
  assert.ok(dark.options.x > 0.98 && dark.options.x < 1)
  assert.ok(dark.options.w > 11.3 && dark.options.w < 11.4)

  const report = render({ ...base, theme: 6, nativeTheme: 6 })[0]
  assert.deepEqual(Array.from(report.options.chartColors), ['C00000'])
  assert.equal(report.options.dataLabelColor, 'C00000')
  assert.equal(report.options.catAxisLabelColor, '1D1D1A')
})
