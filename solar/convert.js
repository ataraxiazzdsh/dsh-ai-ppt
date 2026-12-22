// Turn editable text extracted from PPTX into native online pages.
// Original OOXML stays in the local fidelity editor. This layer keeps the
// wording, speaker notes and page order, while applying an online theme.
const officeOnline = (() => {
  const itemMax = 24
  const titleMax = 80
  const bodyMax = 300
  const lineCost = 360
  const pause = /[。！？；，、.!?;,:：\s]/u
  const length = (s) => Array.from(s).length

  function clean(value) {
    return String(value ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/\v/g, '\n')
      .replace(/\u0000/g, '')
      .trim()
  }

  // Prefer a sentence or word boundary. Nothing is discarded except the
  // whitespace at the split itself.
  function chunks(value, max = bodyMax) {
    let rest = Array.from(clean(value))
    const result = []
    while (rest.length > max) {
      let cut = max
      for (let i = max; i >= Math.floor(max * 0.55); i--) {
        if (pause.test(rest[i - 1])) {
          cut = i
          break
        }
      }
      const part = rest.slice(0, cut).join('').trimEnd()
      if (part) result.push(part)
      rest = rest.slice(cut)
      while (rest.length && /\s/u.test(rest[0])) rest.shift()
    }
    const tail = rest.join('').trim()
    if (tail) result.push(tail)
    return result
  }

  function clippedTitle(value) {
    const chars = Array.from(value)
    return chars.length <= titleMax
      ? value
      : chars.slice(0, titleMax - 1).join('') + '…'
  }

  // Estimate at 16 units with the narrower online text box. The renderer
  // chooses a larger font when the page has room and never has to truncate.
  function weight(value) {
    return Array.from(value).reduce(
      (sum, ch) => sum + (ch.codePointAt(0) < 128 ? 0.57 : 1),
      0,
    )
  }
  function estimatedRows(value) {
    return value.split('\n').reduce((lines, part) => {
      return lines + Math.max(1, Math.ceil(weight(part) / (812 / 16)))
    }, 0)
  }
  function pack(paragraphs) {
    const pages = []
    let rows = [],
      used = 0
    for (const text of paragraphs.flatMap((p) => chunks(p))) {
      const cost = estimatedRows(text) * 16 * 1.32 + Math.min(7, 16 * 0.35)
      if (
        rows.length &&
        (used + cost > lineCost || rows.length >= itemMax)
      ) {
        pages.push(rows)
        rows = []
        used = 0
      }
      rows.push(text)
      used += cost
    }
    if (rows.length) pages.push(rows)
    return pages
  }

  function textOfSlide(slide) {
    const items = (slide.items || [])
      .filter((item) => !item.counter)
      .map((item) => ({ item, text: clean(item.value) }))
      .filter(({ text }) => text)
    const heading = items.find(({ item }) => item === slide.heading)
    return {
      items,
      heading,
      ordered: heading ? [heading, ...items.filter((x) => x !== heading)] : items,
    }
  }
  // Tables are paragraphs in OOXML, but showing every cell as a separate
  // bullet destroys their meaning. Turn each data row into one editable line
  // with its column headings, and keep the original cell wording.
  function tableCell(item) {
    const match = /^表格 (\d+) 行 (\d+) 列$/.exec(item.item.label || '')
    if (!match) return null
    let table = item.item.parent
    while (table && table.localName !== 'tbl') table = table.parentElement
    return {
      key: table || 'table',
      row: +match[1],
      column: +match[2],
    }
  }
  function tableLines(rows) {
    const headers = rows.get(1) || new Map(),
      result = []
    // A header-only table is still content and must not disappear.
    if (rows.size === 1) {
      const line = [...headers.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([, value]) => value)
        .join('｜')
      if (line) result.push(line)
      return result
    }
    for (const [row, cells] of [...rows.entries()].sort(
      (a, b) => a[0] - b[0],
    )) {
      if (row === 1) {
        const header = [...cells.entries()]
          .sort((a, b) => a[0] - b[0])
          .map(([, value]) => value)
          .join('｜')
        if (header) result.push(header)
        continue
      }
      const parts = []
      for (const [column, value] of [...cells.entries()].sort(
        (a, b) => a[0] - b[0],
      )) {
        const label = headers.get(column)
        parts.push(label && label !== value ? label + '：' + value : value)
      }
      if (parts.length) result.push(parts.join('；'))
    }
    return result
  }
  const short = (text) =>
    length(text) <= 32 &&
    !text.includes('\n') &&
    !/[。！？!?；;]$/u.test(text)
  function grouped(entries) {
    const tables = new Map(),
      tokens = []
    for (const entry of entries) {
      const cell = tableCell(entry)
      if (!cell) {
        tokens.push(entry.text)
        continue
      }
      if (!tables.has(cell.key)) {
        tables.set(cell.key, new Map())
        tokens.push({ cells: cell.key })
      }
      const rows = tables.get(cell.key)
      if (!rows.has(cell.row)) rows.set(cell.row, new Map())
      // Duplicate paragraphs inside one cell remain separate and are not lost.
      const prior = rows.get(cell.row).get(cell.column)
      rows
        .get(cell.row)
        .set(cell.column, prior ? prior + ' ' + entry.text : entry.text)
    }
    const result = []
    let fragments = [],
      joined = 0
    const flush = () => {
      if (fragments.length) result.push(fragments.join(' · '))
      fragments = []
      joined = 0
    }
    for (const token of tokens) {
      if (typeof token !== 'string') {
        flush()
        result.push(...tableLines(tables.get(token.cells)))
      } else if (short(token)) {
        const next = joined + (fragments.length ? 3 : 0) + length(token)
        if (fragments.length && next > 96) flush()
        joined += (fragments.length ? 3 : 0) + length(token)
        fragments.push(token)
      } else {
        // Keep a genuinely long paragraph separate. A short kicker may lead
        // into the sentence when the combined row stays readable.
        if (
          fragments.length &&
          joined <= 12 &&
          joined + 3 + length(token) <= 96
        ) {
          fragments.push(token)
          flush()
        } else {
          flush()
          result.push(token)
        }
      }
    }
    flush()
    return result
  }
  function notesOn(page, notes) {
    if (notes) page.notes = notes
    return page
  }
  function continuation(title) {
    return length(title) + 3 <= titleMax ? title + '（续）' : title
  }

  // Keep the source slide as a scene. Text remains fully editable, while its
  // coordinates, font sizes, fills, pictures, background and tables stay put.
  function preserve(deck, options = {}) {
    const id = options.id || crypto.randomUUID(),
      warnings = new Set(),
      pages = deck.slides.map((slide, index) => {
        const source = slide.onlineLayout
        if (!source) throw Error('尚未读取原稿版式，请重新导入 PPTX。')
        for (const warning of source.warnings || []) warnings.add(warning)
        const page = {
          kind: 'original',
          v: (source.fields || []).map(clean),
          layout: {
            background: source.background || { color: '#ffffff' },
            parts: source.parts || [],
          },
        }
        notesOn(page, clean(slide.notes).slice(0, 3000))
        return page
      })
    return {
      id,
      theme:
        Number.isInteger(options.theme) && themes[options.theme]
          ? options.theme
          : reportTheme,
      layoutFamily: 'standard',
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages,
      assets: { ...(deck.assets || {}) },
      exportName: String(deck.fileName || '导入的演示稿')
        .replace(/\.pptx$/i, '')
        .slice(0, 100),
      origin: {
        type: 'pptx',
        mode: 'preserve',
        fileName: String(deck.fileName || '导入的演示稿'),
        originalPages: deck.slides.length,
        convertedAt: options.now || new Date().toISOString(),
        placeholders: [],
        warnings: [...warnings],
      },
    }
  }

  function convert(deck, options = {}) {
    if (
      (options.mode === 'preserve' || options.mode !== 'theme') &&
      deck.slides.some((slide) => slide.onlineLayout)
    )
      return preserve(deck, options)
    const theme =
      Number.isInteger(options.theme) && themes[options.theme]
        ? options.theme
        : 3
    const id = options.id || crypto.randomUUID()
    const pages = []
    const warnings = []
    deck.slides.forEach((slide, slideIndex) => {
      const number = slideIndex + 1
      const notes = clean(slide.notes).slice(0, 3000)
      const { items, heading, ordered } = textOfSlide(slide)
      if (!items.length) {
        pages.push(
          notesOn(
            {
              kind: 'bullets',
              v: ['原第 ' + number + ' 页（未识别到文字）'],
              importedEmpty: true,
            },
            notes,
          ),
        )
        warnings.push(number)
        return
      }
      const rest = ordered.filter((x) => x !== heading)
      // A simple title slide can use the native cover and all of its chrome.
      if (
        slideIndex === 0 &&
        heading &&
        ordered.length <= 3 &&
        ordered.every(({ text }) => length(text) <= 40 && !text.includes('\n'))
      ) {
        pages.push(
          notesOn(
            {
              kind: 'cover',
              v: [heading.text, rest[0]?.text || '', rest[1]?.text || ''],
            },
            notes,
          ),
        )
        return
      }
      // A short, conventional bullet page stays a native semantic list.
      if (
        heading &&
        length(heading.text) <= 32 &&
        rest.length >= 1 &&
        rest.length <= 3 &&
        rest.every(({ text }) => length(text) <= 90 && !text.includes('\n'))
      )
        pages.push(
          notesOn(
            {
              kind: 'list',
              v: [
                heading.text,
                ...rest.map(({ text }) => text),
                ...Array(3 - rest.length).fill(''),
              ],
            },
            notes,
          ),
        )
      else {
        let title
        let body
        if (heading) {
          title = clippedTitle(heading.text)
          // Never lose the source wording when its heading was too long.
          body =
            length(heading.text) > titleMax
              ? [heading.text, ...grouped(rest)]
              : grouped(rest)
        } else {
          title = '第 ' + number + ' 页'
          body = grouped(ordered)
        }
        const batches = pack(body)
        if (!batches.length) batches.push([])
        batches.forEach((rows, index) => {
          pages.push(
            notesOn(
              {
                kind: 'bullets',
                v: [index ? continuation(title) : title, ...rows],
              },
              index ? '' : notes,
            ),
          )
        })
      }
    })
    return {
      id,
      theme,
      layoutFamily: 'standard',
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages,
      exportName: String(deck.fileName || '导入的演示稿')
        .replace(/\.pptx$/i, '')
        .slice(0, 100),
      origin: {
        type: 'pptx',
        mode: 'theme',
        fileName: String(deck.fileName || '导入的演示稿'),
        originalPages: deck.slides.length,
        convertedAt: options.now || new Date().toISOString(),
        placeholders: warnings,
      },
    }
  }
  return { convert, preserve, chunks, itemMax, titleMax, bodyMax }
})()
