// Only edit text runs in slides. Keep every other part, including masters and media.
const drawingNS = 'http://schemas.openxmlformats.org/drawingml/2006/main'
function paragraphs(xml, visit) {
  for (const paragraph of xml.getElementsByTagNameNS(drawingNS, 'p')) {
    const runs = Array.from(paragraph.getElementsByTagNameNS(drawingNS, 't'))
    let text = ''
    const offsets = runs.map((node) => {
      const start = text.length
      text += node.textContent
      return start
    })
    const matches = [...text.matchAll(/\{\{([^{}\r\n]{1,64})\}\}/g)].reverse()
    for (const m of matches) {
      const key = m[1].trim()
      if (!key) continue
      const value = visit(key)
      if (typeof value !== 'string') continue
      const end = m.index + m[0].length
      const first = offsets.findLastIndex((n) => n <= m.index),
        last = offsets.findLastIndex((n) => n < end)
      const suffix = runs[last].textContent.slice(end - offsets[last])
      runs[first].textContent =
        runs[first].textContent.slice(0, m.index - offsets[first]) +
        value +
        (first === last ? suffix : '')
      for (let j = first + 1; j <= last; j++)
        runs[j].textContent = j === last ? suffix : ''
    }
  }
}
async function openFile(file) {
  if (!file) return
  const output = $('#importFields')
  output.textContent = '正在本地读取…'
  const version = ++openSequence
  try {
    if (
      file.size > 50 * 1024 * 1024 ||
      !file.name.toLowerCase().endsWith('.pptx')
    )
      throw Error('请选择 50 MB 以内的 .pptx 文件')
    const zip = await JSZip.loadAsync(file)

    const deck = await parseOffice(zip, file.name)
    if (!output.isConnected || version !== openSequence || !$('dialog').open)
      return
    const { slides, fields } = deck
    if (!fields.size) {
      officeEditor(deck)
      return
    }
    const xmls = new Map(
      slides.filter((s) => s.tagged).map((s) => [s.name, s.xml]),
    )
    output.innerHTML = `<p>${esc(file.name)} · ${slides.length} 页 · ${fields.size} 个字段</p><form>${Array.from(fields, ([key, n]) => `<label>${esc(key)}${n > 1 ? '（共 ' + n + ' 处）' : ''}<input required maxlength="500" placeholder="填写${esc(key)}"></label>`).join('')}<button class="primary">填入并下载 PPTX</button></form><button class="secondary" id="editOriginal">按原文逐页编辑</button><button class="primary" id="toOnline">转为在线稿 · 可由 AI 修改</button>`
    bulkFields(output, fields)
    $('#editOriginal').onclick = () => officeEditor(deck)
    $('#toOnline').onclick = () => onlineDialog(deck, (next) => edit(next))
    output.querySelector('form').onsubmit = async (e) => {
      e.preventDefault()
      const button = e.target.querySelector('button')
      button.disabled = true
      try {
        const inputs = e.target.querySelectorAll('input')
        const values = new Map(
          [...fields.keys()].map((key, i) => [key, inputs[i].value]),
        )
        const result = zip.clone()
        result.files = Object.assign(Object.create(null), zip.files)
        for (const [name, source] of xmls) {
          const clone = source.cloneNode(true)
          paragraphs(clone, (key) => values.get(key))
          result.file(name, new XMLSerializer().serializeToString(clone))
        }
        saveBlob(
          await result.generateAsync({ type: 'blob', compression: 'DEFLATE' }),
          file.name.slice(0, -5) + '-已填写',
        )
        button.textContent = '已下载 · 再次导出'
      } catch (err) {
        button.textContent = '生成失败，请重试'
      } finally {
        button.disabled = false
      }
    }
  } catch (e) {
    if (version === openSequence) output.textContent = e.message
  }
}

let openSequence = 0
function importDialog() {
  modal(
    '导入 PPTX',
    `<p>直接编辑普通幻灯片中的文字和表格，或填写带有 <code>{{字段}}</code> 的模板。整个文件在浏览器内处理。</p>
 <label class="dropZone">${icon('page')}<b>选择或拖入 PowerPoint 文件</b><span>.pptx　·　最大 50 MB</span><input id="file" type="file" accept=".pptx"></label>
 <div class="row"><button class="secondary" id="tryOffice">试用普通演示稿</button><button id="example">↓ 下载填报模板</button></div>
 <div id="importFields"></div>`,
  )
  $('#file').onchange = (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    openFile(f)
  }
  const zone = $('.dropZone')
  zone.ondragover = (e) => {
    e.preventDefault()
    zone.classList.add('over')
  }
  zone.ondragleave = () => zone.classList.remove('over')
  zone.ondrop = (e) => {
    e.preventDefault()
    zone.classList.remove('over')
    openFile(e.dataTransfer.files[0])
  }
  $('#example').onclick = exampleFile
  $('#tryOffice').onclick = async () => {
    const btn = $('#tryOffice')
    btn.disabled = true
    const file = await download(presets[0], true)
    if (btn.isConnected) await openFile(file)
    btn.disabled = false
  }
}
const presNS = 'http://schemas.openxmlformats.org/presentationml/2006/main'
const relNS =
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const allXML = (node, tag, ns = drawingNS) =>
  Array.from(node?.getElementsByTagNameNS(ns, tag) || [])
const firstXML = (node, tag, ns) =>
  node?.getElementsByTagNameNS(ns || drawingNS, tag)[0]
function child(node, key) {
  return [...(node?.children || [])].find((n) => n.localName === key)
}
function relpath(name) {
  const i = name.lastIndexOf('/') + 1
  return name.slice(0, i) + '_rels/' + name.slice(i) + '.rels'
}
async function readXML(entry) {
  if (!entry || entry._data.uncompressedSize > 10000000)
    throw Error('文件内的页面过大或不完整，请另存为标准 PPTX。')
  const data = await entry.async('string')
  if (/<!DOCTYPE/i.test(data)) throw Error('不支持带文档类型声明的 XML。')
  const xml = new DOMParser().parseFromString(data, 'application/xml')
  if (xml.querySelector('parsererror'))
    throw Error('无法解析页面，请重新另存为 PPTX。')
  return xml
}
async function relations(zip, name) {
  const entry = zip.file(relpath(name)),
    map = new Map()
  if (!entry) return map
  const xml = await readXML(entry)
  for (const n of xml.documentElement.children) {
    const target = n.getAttribute('Target')
    if (
      !target ||
      n.getAttribute('TargetMode') === 'External' ||
      /^[a-z]+:/i.test(target)
    )
      continue
    const parts = target.startsWith('/') ? [] : name.split('/').slice(0, -1)
    for (const s of target.split('/')) {
      if (s === '..') parts.pop()
      else if (s && s !== '.') parts.push(s)
    }
    map.set(n.getAttribute('Id'), parts.join('/'))
  }
  return map
}
// Speaker notes live in a related notesSlide. Keep their paragraphs as plain
// text for the online draft; never copy the automatic slide number placeholder.
async function slideNotes(zip, name) {
  const links = await relations(zip, name)
  for (const target of links.values()) {
    if (!/^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(target)) continue
    const entry = zip.file(target)
    if (!entry) return ''
    let xml
    try {
      xml = await readXML(entry)
    } catch {
      return ''
    }
    const paragraphs = []
    for (const shape of Array.from(
      xml.getElementsByTagNameNS(presNS, 'sp'),
    )) {
      const type = firstXML(shape, 'ph', presNS)?.getAttribute('type')
      if (['sldNum', 'hdr', 'ftr', 'dt'].includes(type)) continue
      for (const p of allXML(shape, 'p')) {
        const text = allXML(p, 't')
          .map((run) => run.textContent)
          .join('')
          .trim()
        if (text) paragraphs.push(text)
      }
    }
    if (paragraphs.length) return paragraphs.join('\n')
  }
  return ''
}
// Split at line breaks and automatic fields. An edit never overwrites a slide number.
function segments(xml) {
  const list = []
  for (const p of allXML(xml, 'p')) {
    let runs = []
    function push() {
      const text = runs.map((r) => r.textContent).join('')
      if (text.trim()) list.push({ p, runs, text })
      runs = []
    }
    for (const n of p.children) {
      if (n.localName === 'r') runs.push(...allXML(n, 't'))
      else if (n.localName === 'br' || n.localName === 'fld') push()
    }
    push()
  }
  return list
}
async function parseOffice(zip, fileName) {
  const name = 'ppt/presentation.xml',
    pres = await readXML(zip.file(name)),
    rels = await relations(zip, name)
  const ids = allXML(pres, 'sldId', presNS)
  if (!ids.length) throw Error('未找到幻灯片，请检查文件格式。')
  const paths = ids.map((id) => rels.get(id.getAttributeNS(relNS, 'id')))
  if (
    paths.length > 300 ||
    paths.reduce(
      (sum, path) => sum + (zip.file(path || '')?._data.uncompressedSize || 0),
      0,
    ) > 32000000
  )
    throw Error('演示稿过大，请拆分后重试。')
  const size = firstXML(pres, 'sldSz', presNS)
  const deck = {
    zip,
    nextItem: 0,
    originalCount: paths.length,
    fileName,
    slides: [],
    fields: new Map(),
    width: +size?.getAttribute('cx') || 12192000,
    height: +size?.getAttribute('cy') || 6858000,
    items: [],
  }
  for (const path of paths) {
    if (!path || !path.startsWith('ppt/slides/'))
      throw Error('幻灯片关系不完整，请在 PowerPoint 中另存为 PPTX。')
    const xml = await readXML(zip.file(path)),
      index = deck.slides.length
    const slide = indexOfficeSlide(deck, path, xml, index)
    deck.items.push(...slide.items)
    slide.originalIndex = index
    slide.notes = await slideNotes(zip, path)

    deck.slides.push(slide)
  }
  if (!deck.items.length)
    throw Error('未找到可编辑文字。仅有图片、图表或母版文字的页面暂不支持。')
  return deck
}
// Preserve run styling outside the changed range, including split words.
function patchText(runs, before, after) {
  const a = Array.from(before),
    b = Array.from(after)
  let start = 0,
    end = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  )
    end++
  const inserted = b.slice(start, b.length - end).join('')
  let cursor = 0,
    placed = false
  for (const node of runs) {
    const part = Array.from(node.textContent),
      left = cursor,
      right = cursor + part.length
    cursor = right
    if ((right <= start && right !== a.length) || left > a.length - end)
      continue
    const prefix = part.slice(0, Math.max(0, start - left)).join('')
    const suffix = part.slice(Math.max(0, a.length - end - left)).join('')
    node.textContent = prefix + (placed ? '' : inserted) + suffix
    placed = true
  }
}
async function officeFile(deck, template = false) {
  const output = deck.zip.clone()
  output.files = Object.assign(Object.create(null), deck.zip.files)
  for (const s of deck.slides) {
    if (!s.added && !s.items.some((item) => item.value !== item.original))
      continue
    const xml = s.xml.cloneNode(true),
      groups = segments(xml)
    s.items.forEach(({ original, value }, i) => {
      if (value !== original) patchText(groups[i].runs, original, value)
    })
    output.file(s.name, new XMLSerializer().serializeToString(xml))
  }
  if (deck.slides.some((s) => s.added))
    await registerInsertedSlides(deck, output)
  const blob = await output.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
  })
  return new File(
    [blob],
    deck.fileName.slice(0, -5) + (template ? '-模板' : '-已编辑') + '.pptx',
    {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    },
  )
}

function rgb(node) {
  const hex = firstXML(child(node, 'solidFill'), 'srgbClr')?.getAttribute('val')
  return /^[\da-f]{6}$/i.test(hex) ? '#' + hex : null
}
async function slideImages(deck, s) {
  const links = await relations(deck.zip, s.name),
    images = new Map()
  for (const blip of allXML(s.xml, 'blip')) {
    const path = links.get(blip.getAttributeNS(relNS, 'embed'))
    if (!path || !/^ppt\/media\/[^/]+\.(png|jpe?g)$/i.test(path)) continue
    const entry = deck.zip.file(path)
    if (!entry || entry._data.uncompressedSize > 8500000) continue
    const type = path.toLowerCase().endsWith('.png') ? 'png' : 'jpeg'
    images.set(
      blip,
      'data:image/' + type + ';base64,' + (await entry.async('base64')),
    )
  }
  return images
}

// Capture the visible slide as a compact, serializable scene. The online
// editor can then keep the original geometry, typography, colours and common
// shapes while every source paragraph remains an editable field.
function officePaint(node) {
  const solid = child(node, 'solidFill'),
    srgb = firstXML(solid, 'srgbClr'),
    hex = srgb?.getAttribute('val')
  if (!/^[\da-f]{6}$/i.test(hex || '')) return null
  const alpha = Number(child(srgb, 'alpha')?.getAttribute('val'))
  return {
    color: '#' + hex.toLowerCase(),
    opacity: Number.isFinite(alpha)
      ? Math.max(0, Math.min(1, 1 - alpha / 100000))
      : 1,
  }
}
function officeParagraph(item, width) {
  const pPr = child(item.p, 'pPr'),
    run =
      firstXML(item.p, 'rPr') ||
      firstXML(item.p, 'endParaRPr') ||
      firstXML(item.p, 'defRPr'),
    sz = Math.max(600, Number(run?.getAttribute('sz')) || 1800),
    align = {
      ctr: 'center',
      r: 'right',
      just: 'justify',
      dist: 'justify',
    }[pPr?.getAttribute('algn')] || 'left',
    typeface = firstXML(run, 'latin')?.getAttribute('typeface') || '',
    font = /^(?!\+)[\p{L}\p{N} _-]{1,60}$/u.test(typeface)
      ? typeface
      : 'Microsoft YaHei',
    paraBullet = child(pPr, 'buChar')?.getAttribute('char')
  let bullet = paraBullet || null
  if (!bullet && child(pPr, 'buAutoNum')) bullet = '•'
  if (child(pPr, 'buNone')) bullet = null
  const linePct = Number(
    firstXML(child(pPr, 'lnSpc'), 'spcPct')?.getAttribute('val'),
  )
  return {
    size: (sz * 127000) / width,
    pt: sz / 100,
    color: officePaint(run)?.color || '#1d1d1a',
    bold: ['1', 'true'].includes(run?.getAttribute('b')),
    italic: ['1', 'true'].includes(run?.getAttribute('i')),
    underline: !!run?.getAttribute('u') && run.getAttribute('u') !== 'none',
    align,
    font,
    lineHeight: Number.isFinite(linePct)
      ? Math.max(0.9, Math.min(2, (linePct / 100000) * 1.2))
      : 1.17,
    bullet,
  }
}
const chartNS = 'http://schemas.openxmlformats.org/drawingml/2006/chart'
function chartPoints(cache) {
  if (!cache) return []
  const points = Array.from(cache.children).filter(
      (node) => node.localName === 'pt',
    ),
    count =
      Number(child(cache, 'ptCount')?.getAttribute('val')) ||
      Math.max(0, ...points.map((node) => Number(node.getAttribute('idx')) + 1)),
    values = Array(count).fill(null)
  for (const point of points) {
    const index = Number(point.getAttribute('idx'))
    if (Number.isInteger(index) && index >= 0)
      values[index] = child(point, 'v')?.textContent ?? ''
  }
  return values
}
function chartTextStyle(node) {
  const run = firstXML(node, 'defRPr'),
    typeface = firstXML(run, 'latin')?.getAttribute('typeface') || ''
  return {
    color: officePaint(run)?.color || null,
    fontSize: Math.max(6, (Number(run?.getAttribute('sz')) || 1200) / 100),
    font:
      typeface && /^(?!\+)[\p{L}\p{N} _-]{1,60}$/u.test(typeface)
        ? typeface
        : 'Arial',
    bold: ['1', 'true'].includes(run?.getAttribute('b')),
  }
}
function chartLabels(node, inherited = null) {
  const fallback = inherited || {
      showValue: false,
      showCategory: false,
      showSeries: false,
      showPercent: false,
      color: null,
      fontSize: 12,
      font: 'Arial',
      bold: false,
      format: 'General',
      position: null,
    },
    flag = (name) =>
      ['1', 'true'].includes(child(node, name)?.getAttribute('val'))
  if (!node) return fallback
  const style = chartTextStyle(child(node, 'txPr'))
  return {
    showValue: flag('showVal'),
    showCategory: flag('showCatName'),
    showSeries: flag('showSerName'),
    showPercent: flag('showPercent'),
    color: style.color || fallback.color,
    fontSize: style.fontSize || fallback.fontSize,
    font: style.font || fallback.font,
    bold: style.bold,
    format:
      child(node, 'numFmt')?.getAttribute('formatCode') || fallback.format,
    position:
      child(node, 'dLblPos')?.getAttribute('val') || fallback.position,
  }
}
function chartAxis(node) {
  const scaling = child(node, 'scaling'),
    tx = chartTextStyle(child(node, 'txPr')),
    line = officePaint(child(child(node, 'spPr'), 'ln'))
  return {
    hidden: ['1', 'true'].includes(
      child(node, 'delete')?.getAttribute('val') || '',
    ),
    min: Number.isFinite(Number(child(scaling, 'min')?.getAttribute('val')))
      ? Number(child(scaling, 'min').getAttribute('val'))
      : null,
    max: Number.isFinite(Number(child(scaling, 'max')?.getAttribute('val')))
      ? Number(child(scaling, 'max').getAttribute('val'))
      : null,
    gridlines: !!child(node, 'majorGridlines'),
    line: line?.color || null,
    color: tx.color,
    fontSize: tx.fontSize,
    font: tx.font,
    bold: tx.bold,
  }
}
// Read cached chart data from the chart part itself. This works offline and
// does not execute or require the embedded Excel workbook.
function officeChart(xml) {
  const chart = firstXML(xml.documentElement, 'chart', chartNS),
    plot = child(chart, 'plotArea'),
    bars = child(plot, 'barChart')
  if (!bars) return null
  const dir = child(bars, 'barDir')?.getAttribute('val') || 'col',
    grouping = child(bars, 'grouping')?.getAttribute('val') || 'clustered',
    baseLabels = chartLabels(child(bars, 'dLbls')),
    series = Array.from(bars.children)
      .filter((node) => node.localName === 'ser')
      .map((ser, index) => {
        const nameCache = firstXML(child(ser, 'tx'), 'strCache', chartNS),
          categories = (() => {
            const cat = child(ser, 'cat')
            if (!cat) return []
            const multi = firstXML(cat, 'multiLvlStrCache', chartNS)
            if (multi) {
              const levels = Array.from(multi.children).filter(
                (node) => node.localName === 'lvl',
              )
              return chartPoints(levels.at(-1)).map((value) => String(value ?? ''))
            }
            const cache =
              firstXML(cat, 'strCache', chartNS) ||
              firstXML(cat, 'numCache', chartNS)
            return chartPoints(cache).map((value) => String(value ?? ''))
          })(),
          valueNode = child(ser, 'val'),
          cache =
            firstXML(valueNode, 'numCache', chartNS) ||
            firstXML(valueNode, 'numLit', chartNS),
          values = chartPoints(cache).map((value) => {
            if (value == null || value === '') return null
            const number = Number(value)
            return Number.isFinite(number) ? number : null
          }),
          points = []
        for (const point of Array.from(ser.children).filter(
          (node) => node.localName === 'dPt',
        )) {
          const color = officePaint(child(point, 'spPr'))?.color
          if (color) points[Number(point.getAttribute('idx'))] = color
        }
        return {
          name: String(chartPoints(nameCache)[0] || '系列 ' + (index + 1)),
          color: officePaint(child(ser, 'spPr'))?.color || null,
          pointColors: points,
          values,
          categories,
          dataLabels: chartLabels(child(ser, 'dLbls'), baseLabels),
        }
      })
      .filter((item) => item.values.length),
    categoryCount = Math.max(
      series[0]?.categories.length || 0,
      ...series.map((item) => item.values.length),
    ),
    categories = Array.from({ length: categoryCount }, (_, index) =>
      series[0]?.categories[index] ?? String(index + 1),
    ),
    titleNode = child(chart, 'title'),
    title = allXML(titleNode, 't').map((node) => node.textContent).join(''),
    legendNode = child(chart, 'legend')
  if (!series.length || !categoryCount) return null
  return {
    chartType: dir === 'bar' ? 'bar' : 'column',
    grouping,
    categories,
    series,
    title: title || null,
    legend: {
      show: !!legendNode,
      position: child(legendNode, 'legendPos')?.getAttribute('val') || 'b',
    },
    dataLabels: baseLabels,
    gapWidth: Number(child(bars, 'gapWidth')?.getAttribute('val')) || 150,
    overlap: Number(child(bars, 'overlap')?.getAttribute('val')) || 0,
    varyColors: ['1', 'true'].includes(
      child(bars, 'varyColors')?.getAttribute('val') || '',
    ),
    categoryAxis: chartAxis(child(plot, 'catAx')),
    valueAxis: chartAxis(child(plot, 'valAx')),
    background: officePaint(child(xml.documentElement, 'spPr')),
    plotBackground: officePaint(child(plot, 'spPr')),
  }
}
async function slideCharts(deck, s) {
  const links = await relations(deck.zip, s.name),
    charts = new Map()
  for (const [id, path] of links) {
    if (!/^ppt\/charts\/chart\d+\.xml$/i.test(path)) continue
    try {
      charts.set(id, officeChart(await readXML(deck.zip.file(path))))
    } catch {
      charts.set(id, null)
    }
  }
  return charts
}
function officeLayoutModel(deck, s, images, intern, charts = new Map()) {
  const { width, height } = deck,
    ux = 1000 / width,
    uy = 562.5 / height,
    parts = [],
    placed = new Set(),
    warnings = [],
    bg = firstXML(s.xml, 'bgPr', presNS),
    background = {
      color: rgb(bg)?.toLowerCase() || '#ffffff',
      asset: intern(images.get(firstXML(bg, 'blip'))),
    },
    ordered = s.heading
      ? [
          s.heading,
          ...s.items.filter((it) => it !== s.heading && !it.counter),
        ]
      : s.items.filter((it) => !it.counter),
    fields = new Map(ordered.map((it, index) => [it, index]))
  s.onlineFields = ordered.map((it) => String(it.value ?? ''))
  function geometry(shape, transform) {
    const xf =
      child(child(shape, 'spPr'), 'xfrm') ||
      child(shape, 'xfrm') ||
      child(child(shape, 'grpSpPr'), 'xfrm')
    const off = child(xf, 'off'),
      ext = child(xf, 'ext')
    if (!off || !ext) return null
    const x = +off.getAttribute('x') * transform.sx + transform.x,
      y = +off.getAttribute('y') * transform.sy + transform.y,
      w = +ext.getAttribute('cx') * transform.sx,
      h = +ext.getAttribute('cy') * transform.sy
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null
    return { xf, x, y, w, h }
  }
  function paragraphs(container) {
    return s.items
      .filter((it) => it.parent === container)
      .map((it) => {
        placed.add(it)
        return {
          ...(it.counter === undefined
            ? { key: fields.get(it) }
            : { key: null, text: it.value }),
          ...officeParagraph(it, width),
        }
      })
  }
  function tablePart(table, box) {
    const colNodes = allXML(table, 'gridCol'),
      rawCols = colNodes.map((n) => Number(n.getAttribute('w')) || 0),
      sum = rawCols.reduce((a, b) => a + b, 0) || box.w,
      rows = allXML(table, 'tr').map((tr) => {
        const height = (Number(tr.getAttribute('h')) || sum / rawCols.length) * uy
        return {
          height,
          cells: Array.from(tr.children)
            .filter((n) => n.localName === 'tc')
            .map((tc) => {
              const pr = child(tc, 'tcPr'),
                line = child(pr, 'lnL') || child(pr, 'lnT'),
                fill = officePaint(pr),
                border = officePaint(line),
                pad = Number(pr?.getAttribute('marL') ?? 91440) * ux
              return {
                fill,
                border: border?.color || null,
                borderWidth: Math.max(
                  0.05,
                  ((Number(line?.getAttribute('w')) || 12700) * ux) / 10,
                ),
                padding: pad,
                anchor: pr?.getAttribute('anchor') || 't',
                align: 'left',
                items: paragraphs(tc),
              }
            }),
        }
      })
    parts.push({
      type: 'table',
      x: box.x * ux,
      y: box.y * uy,
      w: box.w * ux,
      h: box.h * uy,
      colWidths: rawCols.map((w) => ((box.w * ux) / sum) * w),
      rowHeights: rows.map((r) => r.height),
      rows: rows.map((r) => r.cells),
    })
  }
  function draw(shape, transform) {
    const box = geometry(shape, transform)
    if (!box) return
    const { xf, x, y, w, h } = box
    if (shape.localName === 'grpSp') {
      const orig = child(xf, 'chOff'),
        ext = child(xf, 'chExt')
      if (!orig || !ext) return
      const sx = w / (+ext.getAttribute('cx') || w),
        sy = h / (+ext.getAttribute('cy') || h)
      for (const childShape of shape.children)
        draw(childShape, {
          sx,
          sy,
          x: x - sx * Number(orig.getAttribute('x')),
          y: y - sy * Number(orig.getAttribute('y')),
        })
      return
    }
    const picture = firstXML(shape, 'blip')
    if (picture) {
      const asset = intern(images.get(picture))
      if (asset) {
        parts.push({
          type: 'image',
          asset,
          x: x * ux,
          y: y * uy,
          w: w * ux,
          h: h * uy,
        })
      } else warnings.push('部分图片格式未迁入')
      return
    }
    const chartRef = firstXML(shape, 'chart', chartNS)
    if (chartRef) {
      const chart = charts.get(chartRef.getAttributeNS(relNS, 'id'))
      if (chart) {
        parts.push({
          type: 'chart',
          x: x * ux,
          y: y * uy,
          w: w * ux,
          h: h * uy,
          ...chart,
        })
        return
      }
      parts.push({
        type: 'rect',
        x: x * ux,
        y: y * uy,
        w: w * ux,
        h: h * uy,
        fill: { color: '#f3f5f7', opacity: 0.7 },
      })
      if (!warnings.includes('部分图表类型暂未支持，已保留占位区域'))
        warnings.push('部分图表类型暂未支持，已保留占位区域')
      return
    }
    const table = firstXML(shape, 'tbl')
    if (table) {
      tablePart(table, box)
      return
    }
    const items = paragraphs(shape),
      fill = officePaint(child(shape, 'spPr'))
    if (items.length) {
      const body = child(child(shape, 'txBody'), 'bodyPr'),
        emu = (name, fallback) =>
          Number(body?.getAttribute(name) ?? fallback) || 0
      parts.push({
        type: 'textbox',
        x: x * ux,
        y: y * uy,
        w: w * ux,
        h: h * uy,
        anchor: body?.getAttribute('anchor') || 't',
        padding: {
          left: emu('lIns', 91440) * ux,
          top: emu('tIns', 45720) * uy,
          right: emu('rIns', 91440) * ux,
          bottom: emu('bIns', 45720) * uy,
        },
        fill,
        items,
      })
    } else if (fill) {
      const preset = firstXML(child(shape, 'spPr'), 'prstGeom')?.getAttribute(
        'prst',
      )
      parts.push({
        type: 'rect',
        x: x * ux,
        y: y * uy,
        w: w * ux,
        h: h * uy,
        fill,
        radius:
          preset === 'roundRect'
            ? '8px'
            : preset === 'ellipse'
              ? '50%'
              : undefined,
      })
    }
  }
  const root = firstXML(s.xml, 'spTree', presNS)
  for (const shape of root?.children || [])
    draw(shape, { x: 0, y: 0, sx: 1, sy: 1 })
  return { background, parts, warnings, fields: s.onlineFields }
}
async function prepareOfficeLayouts(deck) {
  if (deck._onlineLayouts) return deck
  const assets = {},
    assetIds = new Map(),
    intern = (data) => {
      if (!data) return null
      if (assetIds.has(data)) return assetIds.get(data)
      const id = 'a' + (assetIds.size + 1)
      assetIds.set(data, id)
      assets[id] = data
      return id
    }
  for (const slide of deck.slides) {
    let images,
      charts = new Map()
    try {
      images = await slideImages(deck, slide)
    } catch {
      images = new Map()
    }
    try {
      charts = await slideCharts(deck, slide)
    } catch {
      charts = new Map()
    }
    slide.onlineLayout = officeLayoutModel(deck, slide, images, intern, charts)
  }
  deck.assets = assets
  deck._onlineLayouts = true
  return deck
}
// The layout view deliberately renders only local bitmap images and plain text.
function layoutView(deck, s, images) {
  const { width, height } = deck
  const bg = firstXML(s.xml, 'bgPr', presNS)
  const img = images.get(firstXML(bg, 'blip'))
  const fill = rgb(bg) || '#ffffff'
  const root = firstXML(s.xml, 'spTree', presNS)
  const positioned = new Set()
  function geometry(shape, transform) {
    const xf =
      child(child(shape, 'spPr'), 'xfrm') ||
      child(shape, 'xfrm') ||
      child(child(shape, 'grpSpPr'), 'xfrm')
    const off = child(xf, 'off'),
      ext = child(xf, 'ext')
    if (!off || !ext) return null
    const x = +off.getAttribute('x') * transform.sx + transform.x,
      y = +off.getAttribute('y') * transform.sy + transform.y,
      w = +ext.getAttribute('cx') * transform.sx,
      h = +ext.getAttribute('cy') * transform.sy
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null
    return {
      xf,
      x,
      y,
      w,
      h,
      css: `left:${(100 * x) / width}%;top:${(100 * y) / height}%;width:${(100 * w) / width}%;height:${(100 * h) / height}%`,
    }
  }
  function draw(shape, parent) {
    const g = geometry(shape, parent)
    if (!g) return ''
    const { xf, x, y, w, h, css } = g
    if (shape.localName === 'grpSp') {
      const orig = child(xf, 'chOff'),
        ext = child(xf, 'chExt')
      if (!orig || !ext) return ''
      const sx = w / (+ext.getAttribute('cx') || w),
        sy = h / (+ext.getAttribute('cy') || h)
      return [...shape.children]
        .map((c) =>
          draw(c, {
            sx,
            sy,
            x: x - sx * Number(orig.getAttribute('x')),
            y: y - sy * Number(orig.getAttribute('y')),
          }),
        )
        .join('')
    }
    const picture = images.get(firstXML(shape, 'blip'))
    if (picture) return `<img alt="" style="${css}" src="${picture}">`
    if (
      firstXML(
        shape,
        'chart',
        'http://schemas.openxmlformats.org/drawingml/2006/chart',
      )
    )
      return `<div class="chartGhost" style="${css}">图表 · 导出时保留原图表</div>`
    const boxColor = rgb(child(shape, 'spPr'))
    function textBoxes(container) {
      return s.items
        .filter((it) => it.parent === container)
        .map((it) => {
          positioned.add(it)
          const style = firstXML(it.p, 'rPr') || firstXML(it.p, 'defRPr')
          const fontSize = Math.max(
            0.75,
            Math.min(
              12,
              (Number(style?.getAttribute('sz') || 1800) * 12700) / width,
            ),
          )
          const color = rgb(style) || '#25314b'
          const align = child(it.p, 'pPr')?.getAttribute('algn')
          return `<button data-jump="${it.id}" style="font-size:${fontSize}cqw;font-weight:${style?.getAttribute('b') === '1' ? 700 : 400};color:${color};text-align:${align === 'ctr' ? 'center' : align === 'r' ? 'right' : 'left'}">${esc(it.value)}</button>`
        })
        .join('')
    }
    const table = firstXML(shape, 'tbl')
    if (table)
      return `<table style="${css}">${allXML(table, 'tr')
        .map(
          (tr) =>
            '<tr>' +
            allXML(tr, 'tc')
              .map(
                (td) =>
                  '<td style="background:' +
                  (rgb(child(td, 'tcPr')) || 'transparent') +
                  '">' +
                  textBoxes(td) +
                  '</td>',
              )
              .join('') +
            '</tr>',
        )
        .join('')}</table>`
    const body = textBoxes(shape)
    return body || boxColor
      ? `<div class="officeBox" style="${css};background:${boxColor || 'transparent'}">${body}</div>`
      : ''
  }
  const shapes = [...(root?.children || [])]
    .map((n) => draw(n, { x: 0, y: 0, sx: 1, sy: 1 }))
    .join('')
  const flow = s.items.filter((it) => !positioned.has(it))
  if (flow.length)
    return `<div class="officeFlow">${s.items.map((it) => `<button data-jump="${it.id}">${esc(it.value)}</button>`).join('')}</div>`
  return `<div class="officeCanvas" style="aspect-ratio:${width}/${height};background:${fill}">${img ? '<img alt="" style="inset:0;width:100%;height:100%" src="' + img + '">' : ''}${shapes || '<div class="chartGhost" style="inset:0">此页未识别到可编辑文字</div>'}</div>`
}

async function onlineDialog(deck, onConvert) {
  notify('正在读取原稿版式…')
  try {
    await prepareOfficeLayouts(deck)
  } catch (e) {
    return notify('无法读取版式：' + e.message)
  }
  modal(
    '转为在线演示稿',
    `<p>把 PPTX 转为可在线编辑、可由目标对话 AI 改稿的独立草稿。转换后立即保存到「我的作品」，原 PPTX 保持不变。</p>
 <label>转换方式<select id="onlineMode"><option value="preserve" selected>保留原版式（推荐）</option><option value="theme">套用在线风格（重新排版文字）</option></select></label>
 <label id="onlineThemeRow" hidden>在线稿风格<select id="onlineTheme">${themes.map((name, i) => `<option value="${i}" ${i === 6 ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
 <div class="onlineFacts" id="onlineFacts"></div>
 <p class="solarWarn" id="onlineHint"></p><p class="solarWarn" id="onlineExtra"></p>
 <div class="tools"><button class="secondary" id="onlineCancel">取消</button><button class="primary" id="onlineConfirm">转换并打开在线编辑器</button></div>`,
  )
  function sample() {
    return officeOnline.convert(deck, {
      mode: $('#onlineMode').value,
      theme: +$('#onlineTheme').value,
      id: '00000000-0000-0000-0000-000000000000',
      now: '',
    })
  }
  function updateOnline() {
    const preserve = $('#onlineMode').value === 'preserve',
      preview = sample(),
      paragraphs = preview.pages.reduce(
        (n, p) =>
          n +
          (p.kind === 'original'
            ? p.v.length
            : Math.max(0, p.v.length - 1)),
        0,
      )
    $('#onlineThemeRow').hidden = preserve
    $('#onlineFacts').innerHTML =
      `<span><b>${deck.slides.length}</b> 原始页</span><span><b>${preview.pages.length}</b> 在线页</span><span><b>${paragraphs}</b> 可编辑文字</span>`
    $('#onlineHint').textContent = preserve
      ? '原版的页面背景、文字位置、字号、颜色、色块、图片、柱状/条形图和表格版式会保留；点画布文字或右侧字段即可原位修改，AI 也能逐段改写并保留样式。'
      : '这种模式会忽略原版位置与样式，把文字套入统一的封面、要点或长文版式。表格会按行整理，页数可能变化。'
    const details = preserve
      ? [...new Set(preview.origin.warnings || [])]
      : preview.origin.placeholders.length
        ? ['第 ' + preview.origin.placeholders.join('、') + ' 页未识别到文字，保留了占位页。']
        : []
    $('#onlineExtra').textContent = details.length
      ? '提示：' + details.join('；') + '。'
      : ''
  }
  $('#onlineMode').onchange = updateOnline
  $('#onlineTheme').onchange = updateOnline
  updateOnline()
  $('#onlineCancel').onclick = () => $('dialog').close()
  $('#onlineConfirm').onclick = () => {
    const mode = $('#onlineMode').value
    const next = officeOnline.convert(deck, {
      mode,
      theme: +$('#onlineTheme').value,
      id: crypto.randomUUID(),
      now: new Date().toISOString(),
    })
    $('dialog').close()
    onConvert(next)
    notify(
      mode === 'preserve'
        ? '已按原版式转为在线稿，可直接改字或用 DSH 改稿'
        : '已套用在线风格并保存，可用 DSH 改稿',
    )
  }
}

function officeEditor(deck) {
  $('dialog').close()
  const { items, slides, fileName } = deck
  const root = frame('edit')
  root.innerHTML = `<header><div class="tools"><button id="leave">‹　首页</button><b id="title">${esc(fileName)}</b><small id="status"></small></div>
 <div class="tools"><button id="officeUndo">↶ 撤销</button><button id="officeRedo">↷ 重做</button><button id="findAll">查找替换</button><button class="secondary" id="keep">存为模板</button><button class="primary" id="saveFile">下载 PPTX</button></div></header>
 <div class="editor imported"><div class="rail"><button class="primary toOnline" id="toOnline">转为在线稿 · 可由 AI 修改</button><button class="aiInsert" id="chatAdd">✦ 对话加页</button><button class="financeInsert" id="insertFinance">＋ 财务结论</button><div class="officeHead">幻灯片　${slides.length}</div><div id="pageList"></div></div>
 <div class="stage"><div class="row bar"><b id="slideInfo"></b><div><button id="prevSlide">← 上一页</button><button id="nextSlide">下一页 →</button></div></div>
 <div class="center"><div id="officePreview"></div></div>
 <div class="guide">文字位置示意 · 点击定位编辑　｜　图表和特殊效果以 PowerPoint 为准</div></div>
 <div class="panel"><div class="row officeHead">本页文字<button id="resetPage">恢复本页</button></div><div id="officeFields"></div></div></div>`
  let current = 0,
    editGroup = null,
    dirty = false,
    revision = 0
  const undo = [],
    redo = []
  const fields = $('#officeFields'),
    preview = $('#officePreview')
  const modified = (it) => it.value !== (it.counter ?? it.original)
  function beforeLeave(e) {
    if (dirty) {
      e.preventDefault()
      e.returnValue = ''
    }
  }
  window.addEventListener('beforeunload', beforeLeave)
  $('#leave').onclick = () => {
    if (
      dirty &&
      !confirm('还有未下载的修改，返回首页会丢失本次编辑。确定离开？')
    )
      return
    window.removeEventListener('beforeunload', beforeLeave)
    home()
  }
  function update() {
    $('#officeUndo').disabled = !undo.length
    $('#officeRedo').disabled = !redo.length
    const changes =
      items.filter(modified).length + slides.filter((s) => s.added).length
    $('#status').textContent = changes
      ? `已改 ${changes} 处${dirty ? ' · 待下载' : ''}`
      : '原文件未修改'
    $('#resetPage').disabled = !slides[current].items.some(modified)
    for (const s of slides) {
      const b = $('[data-slide="' + s.index + '"]')
      b.classList.toggle('active', s.index === current)
      b.classList.toggle('touched', s.added || s.items.some(modified))
      b.querySelector('span').textContent =
        s.heading?.value || '第 ' + (s.index + 1) + ' 页'
    }
    for (const it of slides[current].items) {
      const box = $('[data-jump="' + it.id + '"]')
      if (box) box.textContent = it.value
      const field = $('[data-text="' + it.id + '"]')
      field.closest('article').classList.toggle('changed', modified(it))
      field.closest('article').querySelector('.returnText').disabled =
        !modified(it)
    }
  }
  function change(pairs, group = null) {
    const delta = pairs
      .filter(([item, text]) => item.value !== text)
      .map(([item, text]) => ({ item, from: item.value, to: text }))
    if (!delta.length) return
    if (group !== null && editGroup === group && undo.length)
      undo.at(-1).delta[0].to = delta[0].to
    else {
      undo.push({ delta, page: current })
      if (undo.length > 80) undo.shift()
    }
    editGroup = group
    redo.length = 0
    for (const { item, to } of delta) item.value = to
    dirty = true
    revision++
    if (group === null) renderFields()
    update()
  }
  function restore(from, to, prop) {
    const action = from.pop()
    if (!action) return
    to.push(action)
    if (action.structure) {
      action.structure(prop)
      return
    }
    for (const part of action.delta) part.item.value = part[prop]
    dirty = true
    revision++
    show(action.page)
  }
  $('#officeUndo').onclick = () => restore(undo, redo, 'from')
  $('#officeRedo').onclick = () => restore(redo, undo, 'to')
  function rebuildPages() {
    $('.rail .officeHead').textContent = '幻灯片　' + slides.length
    $('#pageList').innerHTML = slides
      .map(
        (s) =>
          `<button data-slide="${s.index}"><small>${padded(s.index + 1)}</small><span></span></button>`,
      )
      .join('')
    document
      .querySelectorAll('[data-slide]')
      .forEach((b) => (b.onclick = () => show(+b.dataset.slide)))
  }
  rebuildPages()
  function reindex() {
    const inserted = slides.some((x) => x.added)
    items.length = 0
    slides.forEach((s, n) => {
      s.index = n
      for (const it of s.items) {
        it.index = n
        if (it.counter) {
          const next = inserted
            ? padded(n + 1) + '  /  ' + padded(slides.length)
            : it.original
          if (it.value === it.counter) it.value = next
          it.counter = next
        }
        items.push(it)
      }
    })
    rebuildPages()
    revision++
    dirty = true
  }
  const slideContext = () => ({
    pages: slides.map((s) => officeContext(s)),
    current,
    theme: officeTheme(slides[current]),
    office: true,
    apply: async ({ at, created, split, moved, theme }) => {
      if (slides.length >= 300) throw Error('此文件已达到 300 页上限')
      const prev = current,
        insertAt = split ? at + 1 : at
      const newSlide = await prepareOfficeSlide(
        deck,
        created.at(-1),
        insertAt,
        theme,
      )
      const changes = split
        ? moved.map((item) => ({ item, from: item.value, to: '' }))
        : []
      const structure = (prop) => {
        if (prop === 'to') slides.splice(insertAt, 0, newSlide)
        else slides.splice(insertAt, 1)
        for (const entry of changes) entry.item.value = entry[prop]
        reindex()
        show(prop === 'to' ? insertAt : prev)
      }
      undo.push({ structure })
      redo.length = 0
      if (undo.length > 80) undo.shift()
      structure('to')
    },
  })
  $('#chatAdd').onclick = () => openSlideChat(slideContext())
  $('#toOnline').onclick = () =>
    onlineDialog(deck, (next) => {
      window.removeEventListener('beforeunload', beforeLeave)
      edit(next)
    })
  $('#insertFinance').onclick = () => finance.open(slideContext())
  $('#prevSlide').onclick = () => show(current - 1)
  $('#nextSlide').onclick = () => show(current + 1)
  $('#resetPage').onclick = () =>
    change(slides[current].items.map((it) => [it, it.counter ?? it.original]))
  function renderFields() {
    editGroup = null
    const list = slides[current].items
    fields.innerHTML =
      list
        .map(
          (
            it,
          ) => `<article><div class="row"><label for="value${it.id}">${esc(it.label)}</label><button class="returnText">恢复</button></div>
 <textarea data-text="${it.id}" id="value${it.id}" rows="${Math.min(6, Math.max(1, Math.ceil(it.value.length / 19)))}" maxlength="${Math.max(2000, it.original.length)}">${esc(it.value)}</textarea>
 <div class="tools"><button class="makeTag">设为字段</button><button class="polish">✧ AI 改写</button></div></article>`,
        )
        .join('') || '<p>本页没有可编辑的普通文本。下载时保留原页。</p>'
    list.forEach((it) => {
      const input = $('#value' + it.id),
        box = input.closest('article')
      input.onfocus = () => {
        editGroup = null
        preview
          .querySelectorAll('[data-jump]')
          .forEach((b) =>
            b.classList.toggle('selected', Number(b.dataset.jump) === it.id),
          )
      }
      input.oninput = () => change([[it, input.value]], it.id)
      box.querySelector('.returnText').onclick = () =>
        change([[it, it.counter ?? it.original]])
      box.querySelector('.makeTag').onclick = () => {
        const from = input.selectionStart,
          to = input.selectionEnd,
          partial = from !== to
        const excerpt = partial ? it.value.slice(from, to) : it.value
        modal(
          '设置填报字段',
          `<p>将「${esc(excerpt.slice(0, 80))}」替换为占位符。相同字段名会共用一次填写的内容。可在文本框中先选中部分文字。</p>
 <form id="tagForm"><label>字段名称<input required maxlength="64" value="${esc(excerpt.replace(/[{}]/g, '').slice(0, 20))}"></label><button class="primary">设为字段</button></form>`,
        )
        $('#tagForm input').select()
        $('#tagForm').onsubmit = (e) => {
          e.preventDefault()
          const name = $('#tagForm input').value.trim()
          if (!name || /[{}]/.test(name)) {
            $('#tagForm input').focus()
            return
          }
          const tag = '{{' + name + '}}'
          change([
            [
              it,
              partial
                ? it.value.slice(0, from) + tag + it.value.slice(to)
                : tag,
            ],
          ])
          $('dialog').close()
        }
      }
      box.querySelector('.polish').onclick = () => {
        if (
          !it.value.trim() ||
          it.value.length > 150 ||
          it.value.includes('{{')
        )
          return notify('请选择 1 至 150 字且不含占位符的文案')
        modal(
          'AI 改写选中文案',
          `<p>原文　${esc(it.value)}</p><label>要求<input id="request" maxlength="180" value="精简为一句通顺、专业的话，保留原始数字"></label><button class="primary" id="polishNow">生成建议</button><div id="response"></div>`,
        )
        const button = $('#polishNow'),
          target = $('#response')
        button.onclick = async () => {
          button.disabled = true
          target.textContent = '正在目标对话改写…'
          try {
            const r = await (window.solarDSH?.generate || fetch)('/rewrite', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                topic: (list[0]?.value || fileName).slice(0, 150),
                instruction: $('#request').value,
                lines: [it.value],
              }),
            })
            const data = await r.json()
            if (!r.ok) throw Error(data)
            target.innerHTML = `<label>检查后再应用<textarea rows="4">${esc(cleanCopy(data[0], 150, 55))}</textarea></label><button class="primary" id="useSuggestion">应用改写</button>`
            target.querySelector('button').onclick = () => {
              change([[it, target.querySelector('textarea').value]])
              $('dialog').close()
            }
          } catch (e) {
            target.textContent = e.message
          } finally {
            button.disabled = false
          }
        }
      }
    })
  }
  async function show(n) {
    if (!slides[n]) return
    current = n
    const s = slides[n]
    $('#slideInfo').textContent = `第 ${n + 1} 页 · ${s.items.length} 段文字`
    $('#prevSlide').disabled = n === 0
    $('#nextSlide').disabled = n === slides.length - 1
    fields.scrollTop = 0
    renderFields()
    preview.textContent = '正在读取版式…'
    update()
    $('#pageList .active').scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
    let images
    try {
      images = await slideImages(deck, s)
    } catch {
      images = new Map()
    }
    if (current !== n || !preview.isConnected) return
    preview.innerHTML = layoutView(deck, s, images)
    preview.querySelectorAll('[data-jump]').forEach(
      (b) =>
        (b.onclick = () => {
          const input = $('#value' + b.dataset.jump)
          input.focus()
          input.select()
          input.scrollIntoView({ block: 'nearest' })
        }),
    )
  }
  $('#findAll').onclick = () => {
    modal(
      '整份演示查找替换',
      `<label>查找<input id="needle" maxlength="200" placeholder="例如：第三季度"></label><label>替换为<input id="replaceWith" maxlength="500" placeholder="例如：第四季度"></label>
 <p id="matchCount"></p><div id="matches"></div><button class="primary" id="replaceAll">全部替换</button>`,
    )
    function count() {
      const q = $('#needle').value
      const found = q ? items.filter((it) => it.value.includes(q)) : []
      $('#matchCount').textContent =
        `匹配 ${new Set(found.map((it) => it.index)).size} 页，共 ${found.length} 段文字。可一次撤销。`
      $('#matches').innerHTML = found
        .slice(0, 60)
        .map(
          (it) =>
            `<p>第 ${it.index + 1} 页　${esc(it.value)
              .split(esc(q))
              .join('<mark>' + esc(q) + '</mark>')}</p>`,
        )
        .join('')
      $('#replaceAll').disabled = !found.length
      $('#replaceAll').onclick = () => {
        const value = $('#replaceWith').value
        const pairs = found.map((it) => [it, it.value.split(q).join(value)])
        if (
          pairs.some(([it, v]) => v.length > Math.max(2000, it.original.length))
        )
          return ($('#matchCount').textContent = '替换后段落过长，请缩短内容。')
        change(pairs)
        $('dialog').close()
        show(found[0].index)
      }
    }
    $('#needle').oninput = count
    count()
    $('#needle').focus()
  }
  async function save(keep) {
    const button = $(keep ? '#keep' : '#saveFile')
    button.disabled = true
    const start = revision
    try {
      const file = await officeFile(deck, keep)
      if (keep) await rememberOffice(file)
      else saveBlob(file, file.name.slice(0, -5))
      if (start === revision) dirty = false
      update()
      notify(
        keep
          ? '已保存到「我的模板」，可反复使用'
          : '已生成新文件，请在 PowerPoint 中核对排版',
      )
    } catch (e) {
      notify('保存失败：' + e.message)
    } finally {
      button.disabled = false
    }
  }
  $('#saveFile').onclick = () => save(false)
  $('#keep').onclick = () => save(true)
  show(0)
}

function localTemplateStore(mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(solarPrefix+'dieye-files', 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore('templates', { keyPath: 'id' })
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction('templates', mode)
      const result = action(tx.objectStore('templates'))
      tx.oncomplete = () => {
        db.close()
        resolve(result.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
function rememberOffice(file) {
  return localTemplateStore('readwrite', (store) =>
    store.put({ id: crypto.randomUUID(), file }),
  )
}
async function showLocalFiles() {
  const gallery = $('.grid')
  let records
  try {
    records = await localTemplateStore('readonly', (store) => store.getAll())
  } catch {
    return
  }
  if (!gallery.isConnected || !records.length) return
  if (!gallery.querySelector('.entry')) gallery.innerHTML = ''
  for (const { id, file } of records) {
    const div = document.createElement('div')
    div.className = 'entry'
    div.innerHTML = `<button class="card localFile"><div class="fileCover"><span>PPTX</span><strong>${esc(file.name.slice(0, -5))}</strong></div><b>${esc(file.name)}</b><small>本地模板　·　${Math.ceil(file.size / 1024)} KB</small></button><button class="more" aria-label="移除模板">删除</button>`
    div.querySelector('.localFile').onclick = () => {
      importDialog()
      openFile(file)
    }
    div.querySelector('.more').onclick = async () => {
      if (!confirm('从浏览器移除这份模板？本机原文件不会被删除。')) return
      await localTemplateStore('readwrite', (store) => store.delete(id))
      gallery.isConnected && gallery.closest('#gallery') && templates('saved')
    }
    gallery.append(div)
  }
}

function bulkFields(output, fields) {
  const form = output.querySelector('form')
  const inputs = Array.from(form.querySelectorAll('input'))
  const byName = new Map([...fields.keys()].map((key, i) => [key, inputs[i]]))
  form.insertAdjacentHTML(
    'beforebegin',
    `<details class="bulkFields"><summary>从 Excel 批量填写</summary><p>复制两列数据，左列是字段名，右列是内容。按名称匹配，未匹配的字段保持原值。</p><textarea id="bulkData" rows="4" placeholder="部门&#9;市场部&#10;销售额&#9;389 万"></textarea><button class="secondary" id="mapFields">匹配并填入</button><p role="status" id="bulkResult"></p></details>`,
  )
  $('#mapFields').onclick = () => {
    const seen = new Map(),
      unknown = new Set(),
      warning = $('#bulkResult')
    for (const row of $('#bulkData').value.split(/\r?\n/)) {
      if (!row.trim()) continue
      const cells = row.split('\t')
      const key = cells[0]
        .trim()
        .replace(/^\{\{(.*)\}\}$/, '$1')
        .trim()
      if (
        cells.length !== 2 ||
        !key ||
        !cells[1].trim() ||
        cells[1].length > 500
      ) {
        warning.textContent =
          '请检查空值、列数或过长的内容。每行需要一个字段名和不超过 500 字的值。'
        return
      }
      if (!byName.has(key)) {
        unknown.add(key)
        continue
      }
      if (seen.has(key)) {
        warning.textContent = '字段重复，请确认后再填入：' + key
        return
      }
      seen.set(key, cells[1].trim())
    }
    for (const [name, text] of seen) byName.get(name).value = text
    warning.textContent =
      `已填入 ${seen.size} 个字段，还需填写 ${inputs.filter((input) => !input.value.trim()).length} 个。` +
      (unknown.size ? '未识别：' + [...unknown].join('、') : '')
  }
}

function indexOfficeSlide(deck, path, xml, index) {
  const slide = { index, name: path, xml, items: [] }
  paragraphs(xml, (key) => {
    slide.tagged = true
    deck.fields.set(key, (deck.fields.get(key) || 0) + 1)
  })
  const boxes = new Map()
  for (const { p, text } of segments(xml)) {
    let parent = p.parentElement
    while (parent && !['sp', 'tc', 'cxnSp'].includes(parent.localName))
      parent = parent.parentElement
    if (!parent) parent = p
    if (!boxes.has(parent)) boxes.set(parent, boxes.size + 1)
    const label =
      parent.localName === 'tc'
        ? '表格 ' +
          (allXML(parent.parentElement.parentElement, 'tr').indexOf(
            parent.parentElement,
          ) +
            1) +
          ' 行 ' +
          (allXML(parent.parentElement, 'tc').indexOf(parent) + 1) +
          ' 列'
        : '文本框 ' + boxes.get(parent)
    const item = {
      id: deck.nextItem++,
      original: text,
      value: text,
      label,
      parent,
      p,
      index,
    }
    if (
      parent.localName === 'sp' &&
      Number(text.split('/')[1]) ===
        Math.max(deck.originalCount, deck.slides.length + 1) &&
      /^\s*\d{1,3}\s*\/\s*\d{1,3}\s*$/.test(text) &&
      Number(text.split('/')[0]) === index + 1
    )
      item.counter = text
    slide.items.push(item)
  }
  const sizeOf = (it) => Number(firstXML(it.p, 'rPr')?.getAttribute('sz')) || 0
  slide.heading = slide.items.reduce(
    (best, it) => (!best || sizeOf(it) > sizeOf(best) ? it : best),
    null,
  )
  return slide
}
