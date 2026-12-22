const addKinds = ['list', 'cards', 'steps', 'compare']
function officeContext(s) {
  const content = s.items.filter(
    (item) => item !== s.heading && !item.counter && item.value.trim(),
  )
  const numbered =
    content.length >= 4 &&
    content.length % 2 === 0 &&
    content.every((it, i) => i % 2 || it.value === padded(i / 2 + 1))
  const lines = numbered ? content.filter((_, i) => i % 2) : content
  const labels = numbered ? content.filter((_, i) => !(i % 2)) : []
  const complex =
    !!firstXML(s.xml, 'graphicFrame', presNS) || !!firstXML(s.xml, 'tbl')
  return {
    kind: 'list',
    v: [s.heading?.value || '未命名页', ...lines.map((it) => it.value)],
    lines,
    labels,
    complex,
    theme: officeTheme(s),
  }
}
function officeTheme(s) {
  const bg = rgb(firstXML(s.xml, 'bgPr', presNS))
  if (bg) {
    const exact = bases.findIndex((c) => c.toLowerCase() === bg.toLowerCase())
    if (exact >= 0 && exact !== reportTheme) return exact
    const [r, g, b] = bg
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16))
    if (r + g + b < 330) return b > r ? 0 : 4
  }
  return 3
}
async function prepareOfficeSlide(deck, p, at, t) {
  const { slides, width, height, zip } = deck
  const ppt = new PptxGenJS()
  ppt.defineLayout({
    name: 'Imported',
    width: width / 914400,
    height: height / 914400,
  })
  ppt.layout = 'Imported'
  const sheet = ppt.addSlide()
  sheet.background = { color: bases[t].slice(1) }
  sheet.addShape(ppt.ShapeType.rect, {
    x: (width * 0.07) / 914400,
    y: (height * 0.088) / 914400,
    w: (width * 0.05) / 914400,
    h: 0.07,
    fill: { color: accents[t].slice(1) },
    line: { transparency: 100 },
  })
  const pages = Array(slides.length + 1)
  pages[at] = p
  drawNative(
    ppt,
    sheet,
    { theme: t, pages },
    at,
    width / 914400,
    height / 914400,
  )
  const one = await JSZip.loadAsync(await ppt.write({ outputType: 'blob' }))
  const xml = await readXML(one.file('ppt/slides/slide1.xml'))
  xml.documentElement.setAttribute('showMasterSp', '0')
  const source = slides[Math.max(0, at - 1)]
  const layout =
    source.layout ||
    [...(await relations(zip, source.name)).values()].find((n) =>
      n.startsWith('ppt/slideLayouts/'),
    ) ||
    zip.file(/^ppt\/slideLayouts\/slideLayout\d+\.xml$/)[0]?.name
  if (!layout || !zip.file(layout)) throw Error('没有找到可用母版，未更改原稿')
  let id = 1
  while (
    zip.file('ppt/slides/slide' + id + '.xml') ||
    slides.some((s) => s.name === 'ppt/slides/slide' + id + '.xml')
  )
    id++
  const added = indexOfficeSlide(
    deck,
    'ppt/slides/slide' + id + '.xml',
    xml,
    at,
  )
  added.added = true
  added.layout = layout
  return added
}
async function registerInsertedSlides(deck, output) {
  const name = 'ppt/presentation.xml',
    relFile = relpath(name),
    typeFile = '[Content_Types].xml'
  const pres = await readXML(deck.zip.file(name)),
    rels = await readXML(deck.zip.file(relFile)),
    types = await readXML(deck.zip.file(typeFile))
  const list = firstXML(pres, 'sldIdLst', presNS)
  const ids = [...list.children].filter((n) => n.localName === 'sldId')
  let next =
    Math.max(255, ...ids.map((el) => Number(el.getAttribute('id')))) + 1
  const used = new Set(
    [...rels.documentElement.children].map((el) => el.getAttribute('Id')),
  )
  const write = (n, xml) =>
    output.file(n, new XMLSerializer().serializeToString(xml))
  const append = (doc, tag, attrs) => {
    const el = doc.createElementNS(doc.documentElement.namespaceURI, tag)
    for (const [key, value] of Object.entries(attrs))
      el.setAttribute(key, value)
    doc.documentElement.appendChild(el)
  }
  let rid = 1
  for (const [i, s] of deck.slides.entries()) {
    if (!s.added) continue
    while (used.has('rId' + rid)) rid++
    const id = 'rId' + rid++
    const node = pres.createElementNS(presNS, 'p:sldId')
    node.setAttribute('id', String(next++))
    node.setAttributeNS(relNS, 'r:id', id)
    const following = deck.slides.slice(i + 1).find((page) => !page.added)
    list.insertBefore(node, following ? ids[following.originalIndex] : null)
    append(rels, 'Relationship', {
      Id: id,
      Type: relNS + '/slide',
      Target: s.name.slice(4),
    })
    append(types, 'Override', {
      PartName: '/' + s.name,
      ContentType:
        'application/vnd.openxmlformats-officedocument.presentationml.slide+xml',
    })
    const link = document.implementation.createDocument(
      rels.documentElement.namespaceURI,
      'Relationships',
    )
    append(link, 'Relationship', {
      Id: 'rId1',
      Type: relNS + '/slideLayout',
      Target: '../' + s.layout.slice(4),
    })
    write(relpath(s.name), link)
  }
  write(name, pres)
  write(relFile, rels)
  write(typeFile, types)
  const app = 'docProps/app.xml'
  if (output.file(app)) {
    const doc = await readXML(output.file(app))
    const count = doc.getElementsByTagNameNS('*', 'Slides')[0]
    if (count) {
      count.textContent = String(deck.slides.length)
      write(app, doc)
    }
  }
}
function readPageNumber(raw) {
  if (/^\d+$/.test(raw)) return Number(raw)
  const digits = '零一二三四五六七八九'
  let total = 0,
    part = 0
  for (const c of raw.replaceAll('两', '二')) {
    if (c === '十' || c === '百') {
      total += (part || 1) * (c === '十' ? 10 : 100)
      part = 0
    } else part = digits.indexOf(c)
  }
  return total + part
}
function chatRequest(str, count, current, previous) {
  str = str.normalize('NFKC')
  const split =
    /拆(?:分)?(?:成|为|到)?\s*(?:2|二|两)\s*页|拆分(?:这|本|当前|第)|拆分$/.test(
      str,
    )
  const pos =
    str.match(
      /第\s*([0-9一二三四五六七八九十零百两]+)\s*页\s*(?:的)?(之?前|之?后|上方|下方)?/,
    ) ||
    str.match(
      /([0-9一二三四五六七八九十零百两]+)\s*页\s*(?:的)?(之?前|之?后|上方|下方)/,
    )
  const number = pos ? readPageNumber(pos[1]) : null
  if (number !== null && (number < 1 || number > count))
    throw Error('共 ' + count + ' 页，请指定 1 至 ' + count + ' 之间的页码。')
  const end = /最后|末尾|结尾|末页|尾页/.test(str)
  const target =
    number !== null
      ? number - 1
      : end
        ? count - 1
        : /本页|这页|当前页/.test(str)
          ? current
          : previous
  let at = target + 1
  if (
    !split &&
    (/前|上方/.test(pos?.[2]) ||
      /(?:本页|当前页|这页|最后一页|末页|尾页)\s*之?前/.test(str))
  )
    at--
  if (at === 0) throw Error('封面保留在首页，请选择封面之后的位置。')
  const kind = /表格|对比表|比较表|用表|敏感性/.test(str)
    ? 'compare'
    : /三栏|卡片/.test(str)
      ? 'cards'
      : /步骤|流程|时间线|里程碑/.test(str)
        ? 'steps'
        : /列表|要点/.test(str)
          ? 'list'
          : /对比|比较|区别/.test(str)
            ? 'compare'
            : null
  return { split, target, at, kind }
}
function splitSlide(p, office) {
  if (!standard.includes(p.kind) || p.kind === 'cover')
    throw Error('此页含图表、指标或封面。请先选择正文页再拆分。')
  if (
    office &&
    (p.complex ||
      p.lines.length > 6 ||
      p.lines.some(
        (it) => it.parent.localName === 'tc' || it.value.length > 90,
      ))
  )
    throw Error(
      '图表、表格或长段落不适合自动拆分。可以改为“补充一页本页内容摘要”。',
    )
  const body = p.v.slice(1).filter(Boolean)
  if (body.length < 2 || body.length > 6)
    throw Error('拆分需要至少两段独立正文。')
  const cut = Math.ceil(body.length / 2)
  const first = page(p.kind, p.v[0], ...body.slice(0, cut))
  first.notes = p.notes || ''
  if (p.photo) first.photo = p.photo
  const second = page(
    p.kind,
    p.v[0].slice(0, 28) + '（续）',
    ...body.slice(cut),
  )
  return {
    created: [first, second],
    moved: office ? [...p.lines.slice(cut), ...p.labels.slice(cut)] : [],
  }
}
function referenceTable(pages, request) {
  if (
    /敏感性/.test(request) &&
    !/[0-9]/.test(request.replace(/第?\s*\d+\s*页/g, ''))
  ) {
    for (const p of pages) {
      const index = p.v.indexOf('较基准变化')
      if (index < 0) continue
      const cells = p.v.slice(index + 1, index + 13)
      if (cells.length !== 12 || !cells[0].includes('基准')) continue
      return {
        row: [
          '投资回报敏感性分析',
          '情景',
          '静态回收期',
          '年 EBITDA',
          ...cells.filter((s, i) => i % 4 !== 3),
        ],
        source:
          '摘自第 ' +
          (pages.indexOf(p) + 1) +
          ' 页单因素测算表，保留原始数值。',
      }
    }
  }
  if (
    /重卡/.test(request) &&
    /乘用车/.test(request) &&
    !/[0-9]|成本|投资|价格|回收期|服务费|品牌|强调|侧重|重点|突出/.test(
      request.replace(/第?\s*\d+\s*页/g, ''),
    )
  )
    return {
      row: [
        '重卡与乘用车充电站对比',
        '比较维度',
        '重卡充电站',
        '乘用车充电站',
        '动线规划',
        '核查车长、转弯半径和候车空间',
        '结合车位尺寸规划进出及泊车',
        '补能窗口',
        '对照运输班次和装卸间隙',
        '结合购物、通勤等停留时间',
        '设备选型',
        '按车队车型和高峰并发核算',
        '按车型分布和停车时长匹配',
      ],
      source: '采用内置场站对比文案，未假设效率或额定功率。',
    }
  return null
}
function briefFor(pages, target) {
  const pageText = (i) => pages[i]?.v.filter(Boolean).join('；') || ''
  return [
    '演示标题：' + pageText(0).slice(0, 90),
    '当前参考页：' + pageText(target).slice(0, 350),
    '相邻页：' +
      pageText(target - 1).slice(0, 70) +
      '；' +
      pageText(target + 1).slice(0, 70),
    '全稿目录：' +
      pages
        .map((p) => p.v[0])
        .join('、')
        .slice(0, 270),
  ]
    .join('\n')
    .slice(0, 845)
}

function numberTokens(text) {
  return (
    text
      .normalize('NFKC')
      .replace(/第?\s*\d+\s*页/g, '')
      .replaceAll('−', '-')
      .match(
        /[+-]?\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:%|万元|万|元|年|个月|小时|分钟|台|辆|度|千瓦时|千瓦|kwh|kw|mw|kva))?/gi,
      )
      ?.map((m) => m.toLowerCase().replace(/[,\s]/g, '')) || []
  )
}
function openSlideChat({
  pages,
  current,
  theme,
  layoutFamily,
  layoutVersion,
  office = false,
  apply,
  modelInputs,
}) {
  const count = pages.length
  let result = null,
    history = [],
    running = false,
    failed = false
  const prompts = [
    '引用财务模型的投资回报',
    '补充一页合作建议',
    '增加一页重卡与乘用车充电站对比表',
    '新增一页投资回报敏感性分析，用表格展示',
    '把当前页拆成两页',
  ]
  modal(
    '对话加页',
    `<div class="aiBox"><div class="chatStack">
 <div class="chatHead">当前第 ${current + 1} 页　·　${esc(pages[current].v[0].slice(0, 38))}</div>
 <div id="dialogue" aria-live="polite"><p class="answer">想补充什么内容？默认插在当前页后，也可以说“在第 3 页后增加一页液冷超充的优势”。</p></div>
 <div class="chatPrompts">${prompts.map((p) => `<button>${p}</button>`).join('')}</div>
 <textarea id="chatInput" maxlength="320" rows="3" placeholder="输入要求，Enter 发送，Shift + Enter 换行" aria-label="加页要求"></textarea>
 <div class="row"><small>DSH 生成 · 确认后写入</small><button class="primary" id="chatSend">生成预览 ↑</button></div></div>
 <div class="chatProof"><div class="row"><b>新页预览</b><select id="chatKind" aria-label="版式"><option value="">自动选择版式</option>${addKinds.map((k) => `<option value="${k}">${layouts[k][0]}</option>`).join('')}</select></div>
 <div id="chatPreview"><div class="proofEmpty">${icon('page')}<b>等待生成</b><p>可以继续对话调整，再插入演示文稿</p></div></div>
 <div class="row chatFoot"><select id="chatAt" aria-label="插入位置">${pages.map((p, i) => `<option value="${i + 1}">第 ${i + 1} 页后${i === count - 1 ? '（末尾）' : ''}</option>`).join('')}</select><button class="primary" id="chatApply" disabled>插入此页</button></div>
 <p id="chatInfo">新增内容可编辑，支持撤销。${office ? '导入稿按原尺寸新增，版式和配色为近似预览。' : ''}</p></div></div>`,
  )
  const dialog = $('dialog'),
    input = $('#chatInput'),
    log = $('#dialogue'),
    send = $('#chatSend'),
    confirm = $('#chatApply'),
    layout = $('#chatKind'),
    position = $('#chatAt'),
    proof = $('#chatPreview'),
    info = $('#chatInfo')
  dialog.classList.add('chatDialog')
  dialog.onclose = () => {
    dialog.classList.remove('chatDialog')
    dialog.onclose = null
  }
  position.value = current + 1
  function message(text, role = 'answer') {
    const el = document.createElement('p')
    el.className = role
    el.textContent = text
    log.append(el)
    log.scrollTop = log.scrollHeight
  }
  function lock(b) {
    running = b
    send.disabled = b
    input.disabled = b
    confirm.disabled = b || !result || failed
    layout.disabled = b || !!result?.split
    position.disabled = b || !!result?.split
    send.textContent = b ? '正在生成…' : result ? '继续调整 ↑' : '生成预览 ↑'
  }
  function render() {
    if (!result) return
    const { created, split, at } = result
    const temp = pages.slice()
    temp.splice(at, split ? 1 : 0, ...created)
    proof.innerHTML = created
      .map((p, j) => slide({
        theme: result.theme,
        layoutFamily,
        layoutVersion,
        pages: temp,
      }, at + j))
      .join('')
    confirm.textContent = split
      ? '确认拆成两页'
      : '确认插入第 ' + (at + 1) + ' 页'
    position.value = split ? at + 1 : at
    info.textContent = split
      ? '将保留原文，后半部分移到下一页。可撤销。'
      : result.source
  }
  position.onchange = () => {
    if (result) {
      result.at = +position.value
      result.theme = pages[result.at - 1].theme ?? theme
      render()
    }
  }
  layout.onchange = () => {
    if (!result) return
    const p = result.created[0]
    if (!layout.value || p.kind === layout.value) {
      confirm.disabled = failed
      return
    }
    if (standard.includes(p.kind) && standard.includes(layout.value)) {
      p.kind = layout.value
      render()
      confirm.disabled = failed
    } else {
      if (!input.value.trim())
        input.value = '把刚才内容改成' + layouts[layout.value][0]
      send.click()
    }
  }
  document.querySelectorAll('.chatPrompts button').forEach(
    (btn) =>
      (btn.onclick = () => {
        if (!running) {
          input.value = btn.textContent
          input.focus()
        }
      }),
  )
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing && !e.shiftKey) {
      e.preventDefault()
      send.click()
    }
  }
  input.focus()
  send.onclick = async () => {
    const request = input.value.trim()
    if (!request || running) return
    lock(true)
    input.value = ''
    message(request, 'question')
    try {
      const parsed = chatRequest(request, count, current, +position.value - 1)
      const { split, target, at } = parsed
      if (
        !split &&
        /面谈口算|口算版|粗略版|适中版|详细版测算|财务模型|财务测算|财务结论|测算工具|测算模型|财务公式|项目\s*IRR|权益\s*IRR|DSCR|净现值|保本服务费|导入.{0,4}Excel/i.test(
          request,
        )
      ) {
        finance.open(
          { pages, current, theme, office, apply, modelInputs },
          request,
        )
        return
      }
      const t = pages[split ? target : at - 1].theme ?? theme
      let next
      if (split) {
        if (target === 0) throw Error('请选取封面以外的正文页拆分。')
        next = {
          split: true,
          at: target,
          theme: t,
          ...splitSlide(pages[target], office),
        }
      } else {
        const relocating =
          result &&
          !result.split &&
          /^(?:请)?(?:把(?:这页|它|刚才那页))?(?:改为|移到|放到|放在|改到|插到|插在|挪到)?(?:第\s*[0-9一二三四五六七八九十百两]+\s*页|当前页|最后|末尾)(?:[之的]?[前后]面?)?[。！]?$/.test(
            request,
          )
        const kind = relocating
          ? result.created[0].kind
          : parsed.kind || layout.value || 'list'
        const sourcePage = at - 1
        const context = briefFor(pages, sourcePage)
        const previous =
          result?.created.map((p) => p.v.join('；')).join('。') || ''
        const instruction = history.length
          ? '最初要求：' +
            history[0].slice(0, 100) +
            '。上次草稿：' +
            previous.slice(0, 130) +
            '。本次调整：' +
            request
          : request
        const table = kind === 'compare'
        const keep =
          result &&
          !result.split &&
          standard.includes(result.created[0].kind) &&
          standard.includes(kind) &&
          /^(?:请)?(?:改成|换成|用|改用|切换到)?(?:三栏卡片|三栏|卡片|要点列表|列表|步骤|流程|步骤页)[。！]?$/.test(
            request,
          )
        const ref =
          relocating || keep
            ? { row: result.created[0].v, source: result.source }
            : table && !history.length
              ? referenceTable(pages, request)
              : null
        const raw =
          ref?.row ||
          (await askLocal('/slide', {
            topic: context,
            instruction: instruction.slice(0, 600),
            table,
          }))
        if (!input.isConnected || !dialog.open) return
        const grounding = new Set(
          numberTokens([context, request, previous].join(' ')),
        )
        let flagged = false
        const values = raw.map((s, i) => {
          const limit = fieldMax(kind, i)
          if (ref && s.length > limit)
            throw Error('原稿内容超出了单元格容量，请先缩短原稿中的文字。')
          const text = ref ? s : cleanCopy(s, limit, limit)
          if (!ref && numberTokens(text).some((m) => !grounding.has(m))) {
            flagged = true
            return i === 0 ? '补充说明' : '待核实'
          }
          return text
        })
        if (!ref && values.slice(1).every((s) => s === '待核实' || !s))
          throw Error(
            '模型给出了无法核实的数值。请在指令中补充依据，或要求只做定性分析。',
          )
        const source =
          ref?.source ||
          (flagged
            ? '生成结果含原稿未提供的数值，相关项已标为待核实。'
            : '根据目录与附近页面生成，请核对技术参数与业务表述。')
        next = {
          split: false,
          at,
          theme: t,
          created: [page(kind, ...values)],
          source,
        }
        layout.value = kind
      }
      failed = false
      result = next
      history.push(request)
      render()
      message(
        split
          ? '已分成两页，请检查原文分配。'
          : '已生成' +
              layouts[next.created[0].kind][0] +
              '。可继续说“更简短些”或“改成三栏”。',
      )
      input.placeholder = '继续说出你的修改要求…'
    } catch (e) {
      failed = true
      message(e.message)
      input.value = request
      if (result) layout.value = result.created[0].kind
    } finally {
      lock(false)
      input.focus()
    }
  }
  confirm.onclick = async () => {
    if (!result || running || failed) return
    lock(true)
    dialog.querySelector('.close').disabled = true
    dialog.oncancel = (e) => e.preventDefault()
    try {
      await apply(result)
      dialog.close()
      notify(
        result.split
          ? '已拆分页面，可撤销'
          : '已插入第 ' + (result.at + 1) + ' 页，可撤销',
      )
    } catch (e) {
      message('未能插入：' + e.message)
      lock(false)
    } finally {
      dialog.querySelector('.close').disabled = false
      dialog.oncancel = null
    }
  }
}
