function saveBlob(blob, name) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name.replace(/[\\/:*?"<>|]/g, '_') + '.pptx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}
async function download(d, asFile = false) {
  const button = $('#export')
  if (button) {
    button.disabled = true
    button.textContent = '导出中…'
  }
  try {
    const ppt = new PptxGenJS(),
      t = d.theme
    ppt.layout = 'LAYOUT_WIDE'
    if (t === reportTheme)
      ppt.theme = {
        headFontFace: 'Microsoft YaHei',
        bodyFontFace: 'Microsoft YaHei',
        lang: 'zh-CN',
      }
    ppt.title =
      d.exportName ||
      (d.modelInputs?.tier
        ? deckLabel(d) + '-财务测算' + finance.tiers[d.modelInputs.tier].name
        : deckLabel(d))
    ppt.author = '叠页'
    const backgrounds = await Promise.all(
      [true, false].map(async (cover) => {
        const img = new Image()
        img.src =
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(art(t, cover))
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = 1600
        canvas.height = 900
        canvas.getContext('2d').drawImage(img, 0, 0)
        return canvas.toDataURL()
      }),
    )
    d.pages.forEach(({ kind }, i) => {
      const sheet = ppt.addSlide()
      if (d.pages[i].notes) sheet.addNotes(d.pages[i].notes)
      if (kind === 'original') {
        const background = d.pages[i].layout?.background || {
            color: '#ffffff',
          },
          palette = nativePaletteFor(d),
          image = background.asset && d.assets?.[background.asset]
        sheet.background = palette
          ? { color: palette.base.slice(1) }
          : image
            ? { data: image }
            : { color: (background.color || '#ffffff').slice(1) }
      } else sheet.background = { data: backgrounds[kind === 'cover' ? 0 : 1] }
      drawNative(ppt, sheet, d, i)
    })
    let blob = await ppt.write({ outputType: 'blob' })
    if (d.pages.some((p) => p.financeLabel)) {
      const zip = await JSZip.loadAsync(blob)
      await normalizeParts(zip, (path, xml) =>
        zip.file(path, new XMLSerializer().serializeToString(xml)),
      )
      blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        mimeType: blob.type,
      })
    }
    if (asFile) return new File([blob], (ppt.title || '演示文稿') + '.pptx')
    saveBlob(blob, ppt.title || '演示文稿')
  } catch (e) {
    notify('导出失败：' + e.message)
    console.error(e)
  } finally {
    if (button) {
      button.disabled = false
      button.textContent = '下载 PPTX'
    }
  }
}
function exampleFile() {
  return download({
    theme: 3,
    pages: [
      page('cover', '{{报告标题}}', '{{报告周期}}', '{{部门}}'),
      page(
        'metrics',
        '{{报告周期}}经营概览',
        '销售额',
        '{{销售额}}',
        '订单数',
        '{{订单数}}',
        '毛利率',
        '{{毛利率}}',
        '{{经营总结}}',
      ),
    ],
  })
}

function drawNative(
  ppt,
  sheet,
  d,
  i,
  width = 1000 / 75,
  height = 7.5,
  template = false,
) {
  const { kind, v } = d.pages[i],
    t = d.theme
  const sx = width / 1000,
    sy = height / 562.5,
    scale = Math.min(sx, sy) * 75
  if (kind === 'original') {
    drawOriginalNative(ppt, sheet, d, i, width, height)
    return
  }
  if (kind === 'compare') {
    const rows = Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 3 }, (_, j) => ({
        text: v[1 + r * 3 + j],
        options: {
          bold: !r || !j,
          fontSize: scale * (r ? 15 : 17),
          color: (r ? colors[t] : bases[t]).slice(1),
          fill: { color: (r ? panels[t] : accents[t]).slice(1) },
        },
      })),
    )
    sheet.addTable(rows, {
      x: 70 * sx,
      y: (t === reportTheme ? 126 : 158) * sy,
      w: 860 * sx,
      h: 328 * sy,
      colW: [180 * sx, 340 * sx, 340 * sx],
      rowH: 82 * sy,
      margin: 0.09 * scale,
      fontFace: 'Microsoft YaHei',
      valign: 'middle',
      autoPage: false,
      border: { type: 'solid', pt: 1, color: bases[t].slice(1) },
    })
  }
  for (const o of scene(d, i)) {
    if (
      o.tableCell ||
      (template &&
        ((o.type === 'text' &&
          o.key === null &&
          o.y < 500 &&
          /^\d\d$/.test(o.str)) ||
          o.type === 'rect' ||
          o.photo === 'huaweiLogo' ||
          (o.type === 'photo' && o.photo.startsWith('energy'))))
    )
      continue
    const box = { x: o.x * sx, y: o.y * sy, w: o.w * sx, h: o.h * sy },
      color = o.color.slice(1)
    if (o.type === 'photo')
      sheet.addImage({
        ...box,
        data: truckPics[o.photo].data,
        ...(o.photo === 'huaweiLogo'
          ? { objectName: 'Huawei Logo', altText: '华为 HUAWEI' }
          : {}),
      })
    if (o.type === 'shade')
      sheet.addShape(ppt.ShapeType.rect, {
        ...box,
        fill: { color, transparency: 54 },
        line: { transparency: 100 },
      })
    if (o.type === 'chart') {
      sheet.addChart(
        ppt.ChartType.bar,
        [{ name: v[0], values: o.values, labels: o.labels }],
        {
          ...box,
          barDir: 'col',
          barGrouping: 'clustered',
          showLegend: false,
          chartColors: [color],
          showValue: true,
          dataLabelPosition: 'outEnd',
          dataLabelColor: color,
          dataLabelFormatCode: 'General',
          dataLabelFormatBold: true,
          dataLabelFormatFontSize: 17,
          catAxisLabelFontFace: 'Microsoft YaHei',
          catAxisLabelFontSize: 16,
          catAxisLabelColor: colors[t].slice(1),
          valAxisHidden: true,
          valAxisMinVal: 0,
          valAxisMaxVal: o.max * 1.26,
          catAxisLineShow: false,
          valGridLine: { style: 'none' },
          catAxisLabelRotate: 0,
          showTitle: false,
        },
      )
    }
    if (o.type === 'rect')
      sheet.addShape(ppt.ShapeType.rect, {
        ...box,
        fill: { color },
        line: { transparency: 100 },
      })
    if (
      o.type === 'text' &&
      o.str &&
      !(kind === 'chart' && o.key > 0 && o.key < 9)
    ) {
      sheet.addText(o.str, {
        ...(template && o.key !== null ? { placeholder: 'slot' + o.key } : {}),
        ...box,
        fontFace: 'Microsoft YaHei',
        fontSize: o.size * (t === reportTheme ? 0.93 : 0.9) * scale,
        bold: o.bold,
        color,
        margin: 0,
        fit: 'shrink',
        valign: 'top',
        paraSpaceAfter: 0,
        paraSpaceBefore: 0,
      })
    }
  }
}

// Export a fidelity page from the same model used by the online editor.
// Text stays editable and retains its original position, colour and weight.
function drawOriginalNative(ppt, sheet, d, i, width, height) {
  const page = d.pages[i],
    model = page.layout || { parts: [] },
    assets = d.assets || {},
    palette = nativePaletteFor(d),
    sx = width / 1000,
    sy = height / 562.5,
    hex = (color, fallback = '1D1D1A') => {
      const value = String(color || '').replace(/^#/, '')
      return /^[\da-f]{6}$/i.test(value) ? value.toUpperCase() : fallback
    },
    transparency = (opacity) =>
      Math.round(100 * (1 - Math.max(0, Math.min(1, opacity ?? 1)))),
    box = (part) => ({
      x: part.x * sx,
      y: part.y * sy,
      w: part.w * sx,
      h: part.h * sy,
    }),
    align = (value) =>
      ['center', 'right', 'justify'].includes(value) ? value : 'left',
    valign = (value) =>
      value === 'ctr' ? 'middle' : value === 'b' ? 'bottom' : 'top',
    valueOf = (text) =>
      text.key == null
        ? text.text || ''
        : page.v[text.key] == null
          ? ''
          : String(page.v[text.key])
  for (const part of model.parts || []) {
    const rect = box(part)
    if (part.type === 'chart' && part.series?.length) {
      const labels = part.categories || [],
        data = part.series.map((item, index) => ({
          name: item.name || '系列 ' + (index + 1),
          labels,
          values: item.values.map((value) =>
            Number.isFinite(Number(value)) && value != null ? Number(value) : 0,
          ),
        })),
        colors = part.series.map((item, index) =>
          hex(
            nativePaint(
              item.color || nativeChartFallback[index % nativeChartFallback.length],
              palette,
              'accent',
            ),
            '4472C4',
          ),
        ),
        label = part.series[0]?.dataLabels || part.dataLabels || {},
        valueAxis = part.valueAxis || {},
        categoryAxis = part.categoryAxis || {},
        options = {
          ...rect,
          barDir: part.chartType === 'bar' ? 'bar' : 'col',
          barGrouping: part.grouping || 'clustered',
          barGapWidthPct: part.gapWidth || 150,
          showLegend: !!part.legend?.show,
          chartColors: colors,
          showValue: !!label.showValue,
          dataLabelPosition: part.chartType === 'bar' ? 'outEnd' : 'outEnd',
          dataLabelColor: hex(
            nativePaint(label.color || part.series[0]?.color, palette, 'accent'),
            colors[0],
          ),
          dataLabelFormatCode: label.format || 'General',
          dataLabelFormatBold: !!label.bold,
          dataLabelFormatFontSize: label.fontSize || 12,
          catAxisLabelFontFace: categoryAxis.font || 'Microsoft YaHei',
          catAxisLabelFontSize: categoryAxis.fontSize || 16,
          catAxisLabelColor: hex(
            nativePaint(categoryAxis.color || '#1d1d1a', palette, 'text'),
            '1D1D1A',
          ),
          catAxisLineShow: !!categoryAxis.line,
          valAxisHidden: valueAxis.hidden !== false,
          valAxisMinVal: Number.isFinite(valueAxis.min) ? valueAxis.min : 0,
          valAxisMaxVal: Number.isFinite(valueAxis.max)
            ? valueAxis.max
            : undefined,
          valGridLine: valueAxis.gridlines
            ? { color: hex(palette?.line || '#D9DDE2', 'D9DDE2'), style: 'solid' }
            : { style: 'none' },
          showTitle: !!part.title,
          title: part.title || undefined,
          titleFontSize: 15,
          titleColor: hex(palette?.text || colors[0], '1D1D1A'),
          catAxisLabelRotate: 0,
        }
      sheet.addChart(ppt.ChartType.bar, data, options)
      continue
    }
    if (part.type === 'rect') {
      sheet.addShape(ppt.ShapeType.rect, {
        ...rect,
        fill: {
          color: hex(nativePaint(part.fill?.color, palette, 'fill'), 'FFFFFF'),
          transparency: transparency(part.fill?.opacity),
        },
        line: { transparency: 100 },
      })
      continue
    }
    if (part.type === 'image') {
      const data = assets[part.asset]
      if (data) sheet.addImage({ ...rect, data })
      continue
    }
    if (part.type === 'textbox') {
      if (part.fill)
        sheet.addShape(ppt.ShapeType.rect, {
          ...rect,
          fill: {
            color: hex(nativePaint(part.fill.color, palette, 'fill'), 'FFFFFF'),
            transparency: transparency(part.fill.opacity),
          },
          line: { transparency: 100 },
        })
      const items = (part.items || []).map((text) => ({
        text: (text.bullet ? text.bullet + ' ' : '') + valueOf(text),
        options: {
          fontSize: text.pt || text.size * 0.96,
          bold: !!text.bold,
          italic: !!text.italic,
          underline: text.underline ? { style: 'sng' } : undefined,
          color: hex(nativePaint(text.color, palette, 'text')),
          fontFace: text.font || 'Microsoft YaHei',
          align: align(text.align),
          breakLine: true,
        },
      }))
      const visible = items.filter((item) => item.text.trim())
      if (!visible.length) continue
      const first = (part.items || [])[0] || {}
      sheet.addText(
        visible.length === 1 ? visible[0].text : visible,
        {
          ...rect,
          margin: 0,
          fit: 'shrink',
          valign: valign(part.anchor),
          align: align(first.align),
          fontFace: first.font || 'Microsoft YaHei',
          fontSize: first.pt || first.size * 0.96,
          bold: !!first.bold,
          italic: !!first.italic,
          color: hex(nativePaint(first.color, palette, 'text')),
          paraSpaceAfter: 0,
          paraSpaceBefore: 0,
        },
      )
      continue
    }
    if (part.type === 'table') {
      const cells = (part.rows || []).map((row) =>
        row.map((cell) => {
          const texts = (cell.items || []).filter((item) => valueOf(item).trim()),
            first = texts[0] || {}
          return {
            text: texts.map(valueOf).join('\n'),
            options: {
              ...(cell.fill
                ? {
                    fill: {
                      color: hex(
                        nativePaint(cell.fill.color, palette, 'fill'),
                        'FFFFFF',
                      ),
                    },
                  }
                : {}),
              color: hex(nativePaint(first.color, palette, 'text')),
              bold: !!first.bold,
              italic: !!first.italic,
              fontSize: first.pt || first.size * 0.96 || 15,
              fontFace: first.font || 'Microsoft YaHei',
              align: align(first.align),
              valign: valign(cell.anchor),
            },
          }
        }),
      )
      const edge =
        (part.rows || []).flat().find((cell) => cell.border)?.border ||
        '#d9dde2',
        pad = (part.rows?.[0]?.[0]?.padding || 0) * sx
      sheet.addTable(cells, {
        ...rect,
        colW: (part.colWidths || []).map((w) => w * sx),
        rowH: (part.rowHeights || []).map((h) => h * sy),
        margin: pad,
        fontFace: 'Microsoft YaHei',
        autoPage: false,
        border: {
          type: 'solid',
          pt: 0.75,
          color: hex(nativePaint(edge, palette, 'line'), 'D9DDE2'),
        },
      })
    }
  }
}

// The .potx keeps editable objects on sample slides, with reusable layouts for new slides.
async function saveReportTemplate(d) {
  const ppt = new PptxGenJS()
  ppt.layout = 'LAYOUT_WIDE'
  ppt.title = themes[reportTheme]
  ppt.author = '叠页'
  ppt.theme = {
    headFontFace: 'Microsoft YaHei',
    bodyFontFace: 'Microsoft YaHei',
    lang: 'zh-CN',
  }
  d.pages.forEach(({ kind }, i) => {
    const title = layouts[kind][0]
    const objects = []
    let background = { color: 'FFFFFF' }
    for (const o of scene(d, i)) {
      if (o.tableCell) continue
      const box = { x: o.x / 75, y: o.y / 75, w: o.w / 75, h: o.h / 75 }
      if (o.type === 'photo' && o.photo.startsWith('energy'))
        background = { data: truckPics[o.photo].data }
      if (o.type === 'rect')
        objects.push({
          rect: {
            ...box,
            fill: { color: o.color.slice(1) },
            line: { transparency: 100 },
          },
        })
      if (
        o.type === 'text' &&
        o.key !== null &&
        !(kind === 'chart' && o.key > 0 && o.key < 9)
      ) {
        objects.push({
          placeholder: {
            text: layouts[kind][o.key + 1],
            options: {
              ...box,
              name: 'slot' + o.key,
              type: o.key === 0 ? 'title' : 'body',
              margin: 0,
              fontFace: 'Microsoft YaHei',
              fontSize: o.size * 0.93,
              bold: o.bold,
              color: o.color.slice(1),
              valign: 'top',
            },
          },
        })
      }
      if (
        o.type === 'text' &&
        o.key === null &&
        o.y < 500 &&
        /^\d\d$/.test(o.str)
      )
        objects.push({
          text: {
            text: o.str,
            options: {
              ...box,
              margin: 0,
              bold: true,
              fontSize: o.size * 0.93,
              color: o.color.slice(1),
              fontFace: 'Microsoft YaHei',
              valign: 'top',
            },
          },
        })
    }
    ppt.defineSlideMaster({ title, background, objects })
    const sheet = ppt.addSlide({ masterName: title })
    drawNative(ppt, sheet, d, i, undefined, undefined, true)
  })
  const zip = await JSZip.loadAsync(await ppt.write({ outputType: 'blob' }))
  // PptxGenJS gives background media the localized master name and a .png
  // suffix even when it contains JPEG. Keep OPC part names ASCII and deduplicate.
  for (const rel of zip.file(
    /^ppt\/slideLayouts\/_rels\/slideLayout\d+\.xml\.rels$/,
  )) {
    const data = await rel.async('string')
    const old = data.match(/media\/([^"]+-image-1\.png)/)?.[1]
    if (!old) continue
    const path = 'ppt/media/' + old
    const bytes = await zip.file(path).async('uint8array')
    const target =
      bytes[0] === 0xff ? 'energy-cover.jpeg' : 'energy-chapter.png'
    zip.file('ppt/media/' + target, bytes)
    zip.remove(path)
    zip.file(rel.name, data.replace(old, target))
  }
  // Correct two library serialization issues before packaging as a template.
  const saveXml = (path, xml) =>
    zip.file(path, new XMLSerializer().serializeToString(xml))
  await addReportMasterLogo(zip, saveXml)
  await normalizeParts(zip, saveXml)
  // Allow inserting a fresh picture, chart or table from the corresponding layout.
  const mediaLayouts = {
    要点列表: ['pic', 49, 162, 461, 260],
    柱状图: ['chart', 74, 151, 851, 238],
    对比表格: ['tbl', 70, 126, 860, 328],
  }
  for (const entry of zip.file(/^ppt\/slideLayouts\/slideLayout\d+\.xml$/)) {
    const xml = await readXML(entry)
    const name = firstXML(xml, 'cSld', presNS).getAttribute('name')
    if (!Object.hasOwn(mediaLayouts, name)) continue
    const [type, x, y, w, h] = mediaLayouts[name]
    const sample = allXML(xml, 'sp', presNS).find((node) =>
      firstXML(node, 'ph', presNS),
    )
    const placeholder = sample.cloneNode(true)
    const props = firstXML(placeholder, 'cNvPr', presNS)
    props.setAttribute('id', '900')
    props.setAttribute('name', name + '内容')
    const ph = firstXML(placeholder, 'ph', presNS)
    ph.setAttribute('idx', '900')
    ph.setAttribute('type', type)
    ph.removeAttribute('hasCustomPrompt')
    firstXML(placeholder, 'txBody', presNS)?.remove()
    const off = firstXML(placeholder, 'off'),
      ext = firstXML(placeholder, 'ext')
    off.setAttribute('x', x * 12192)
    off.setAttribute('y', y * 12192)
    ext.setAttribute('cx', w * 12192)
    ext.setAttribute('cy', h * 12192)
    firstXML(xml, 'spTree', presNS).appendChild(placeholder)
    saveXml(entry.name, xml)
  }
  const types = '[Content_Types].xml'
  const contents = await zip.file(types).async('string')
  if (!contents.includes('presentationml.presentation.main+xml'))
    throw Error('PPTX 格式不符')
  zip.file(
    types,
    contents.replace(
      'presentationml.presentation.main+xml',
      'presentationml.template.main+xml',
    ),
  )
  const themePath = 'ppt/theme/theme1.xml'
  const theme = await readXML(zip.file(themePath))
  const scheme = firstXML(theme, 'clrScheme')
  scheme.setAttribute('name', '数字能源汇报')
  const palette = {
    dk2: '1D1D1A',
    lt2: 'F3F5F7',
    accent1: 'C00000',
    accent2: '666666',
    accent3: 'C7000B',
    accent4: '30B5C5',
    accent5: '61B230',
    accent6: 'ED6D00',
  }
  for (const [key, hex] of Object.entries(palette)) {
    const color = firstXML(firstXML(scheme, key), 'srgbClr')
    if (color) color.setAttribute('val', hex)
  }
  zip.file(themePath, new XMLSerializer().serializeToString(theme))
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.template',
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = '数字能源汇报.potx'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 15000)
}

// Store the mark once on the shared master so new PowerPoint slides inherit it too.
async function addReportMasterLogo(zip, saveXml) {
  const path = 'ppt/slideMasters/slideMaster1.xml',
    rel = relpath(path)
  const master = await readXML(zip.file(path)),
    links = await readXML(zip.file(rel))
  const image = links.createElementNS(
    links.documentElement.namespaceURI,
    'Relationship',
  )
  image.setAttribute('Id', 'rIdHuaweiLogo')
  image.setAttribute('Type', relNS + '/image')
  image.setAttribute('Target', '../media/huawei-logo.png')
  links.documentElement.appendChild(image)
  const { x, y, w, h } = reportLogo
  const emu = (n) => Math.round(n * 12192)
  const id =
    1 +
    Math.max(
      ...allXML(master, 'cNvPr', presNS).map((el) =>
        Number(el.getAttribute('id')),
      ),
    )
  const picture = new DOMParser().parseFromString(
    `<p:pic xmlns:p="${presNS}" xmlns:a="${drawingNS}" xmlns:r="${relNS}">
 <p:nvPicPr><p:cNvPr id="${id}" name="Huawei Logo" descr="华为 HUAWEI"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>
 <p:blipFill><a:blip r:embed="rIdHuaweiLogo"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
 <p:spPr><a:xfrm><a:off x="${emu(x)}" y="${emu(y)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
 </p:pic>`,
    'application/xml',
  )
  firstXML(master, 'spTree', presNS).appendChild(
    master.importNode(picture.documentElement, true),
  )
  zip.file(
    'ppt/media/huawei-logo.png',
    truckPics.huaweiLogo.data.split(',')[1],
    { base64: true },
  )
  saveXml(path, master)
  saveXml(rel, links)
}

async function normalizeParts(zip, saveXml) {
  const presPath = 'ppt/presentation.xml',
    pres = await readXML(zip.file(presPath))
  pres.documentElement.insertBefore(
    firstXML(pres, 'notesMasterIdLst', presNS),
    firstXML(pres, 'sldIdLst', presNS),
  )
  saveXml(presPath, pres)
  const chartNS = 'http://schemas.openxmlformats.org/drawingml/2006/chart'
  for (const entry of zip.file(/^ppt\/charts\/chart\d+\.xml$/)) {
    const xml = await readXML(entry)
    for (const chart of allXML(xml, 'barChart', chartNS))
      allXML(chart, 'axId', chartNS)
        .slice(2)
        .forEach((ax) => ax.remove())
    saveXml(entry.name, xml)
  }
}
