const standard = ['list', 'cards', 'steps']
function edit(d) {
  normalize(d)
  d.id ??= crypto.randomUUID()
  let i = 0,
    fieldGroup = null,
    tab = 'content',
    drag = -1
  const undo = [],
    redo = []
  const snapshot = () => structuredClone({ deck: d, i })
  function checkpoint(key = null) {
    if (key === null || fieldGroup !== key) {
      undo.push(snapshot())
      if (undo.length > 60) undo.shift()
      redo.length = 0
    }
    fieldGroup = key
  }
  function history(from, to) {
    if (!from.length) return
    to.push(snapshot())
    const state = from.pop()
    replaceDeck(state.deck)
    draw(state.i)
  }
  function replaceDeck(deck) {
    for (const key of Object.keys(d)) delete d[key]
    Object.assign(d, deck)
  }
  function mark(...keys) {
    if (window.solarDSH)
      d.pages[i].manual = [...new Set([...(d.pages[i].manual || []), ...keys])]
  }
  function change(action) {
    checkpoint()
    draw(action() ?? i)
  }
  function move(from, to) {
    if (from < 1 || to < 1 || to >= d.pages.length || from === to) return
    change(() => {
      d.pages.splice(to, 0, ...d.pages.splice(from, 1))
      return to
    })
  }
  function comparisonSample() {
    return page(
      'compare',
      '方案对比',
      '比较项',
      '方案 A',
      '方案 B',
      '交付',
      '待定',
      '待定',
      '成本',
      '待定',
      '待定',
      '运维',
      '待定',
      '待定',
    )
  }
  function add(kind) {
    const p = ['section', 'closing'].includes(kind)
      ? reportExample().pages.find((p) => p.kind === kind)
      : kind === 'compare'
        ? comparisonSample()
        : kind === 'chart' || kind === 'metrics'
          ? structuredClone(presets[0].pages[kind === 'chart' ? 2 : 1])
          : page(
              kind,
              '新的一页',
              '填写第一条内容',
              '填写第二条内容',
              '填写第三条内容',
            )
    change(() => {
      d.pages.splice(i + 1, 0, p)
      return i + 1
    })
  }
  function chooseLayout() {
    modal(
      '添加页面',
      `<div class="choices">${Object.keys(layouts)
        .slice(1)
        .filter((k) => !['bullets', 'original'].includes(k))
        .map((k) => {
          const sample =
            presets.flatMap((t) => t.pages).find((p) => p.kind === k) ||
            reportExample().pages.find((p) => p.kind === k) ||
            comparisonSample()
          return `<button data-add="${k}">${slide({
            theme: d.theme,
            layoutFamily: 'standard',
            layoutVersion: SOLAR_LAYOUT_VERSION,
            pages: [sample],
          }, 0)}${layouts[k][0]}</button>`
        })
        .join('')}</div>`,
    )
    document.querySelectorAll('[data-add]').forEach(
      (b) =>
        (b.onclick = () => {
          $('dialog').close()
          add(b.dataset.add)
        }),
    )
  }
  function persist() {
    const status = $('#status')
    status.textContent = storeDeck(d) ? '✓ 已保存到本机' : '未保存'
    $('#undo').disabled = !undo.length
    $('#redo').disabled = !redo.length
    $('#title').textContent = d.pages[0].v[0] || '未命名演示'
  }
  function preview() {
    $('#preview').innerHTML = slide(d, i, true)
    $('.outline .active .slide').outerHTML = slide(d, i)
    $('.outline .active .caption').textContent = d.pages[i].v[0]
    persist()
  }
  function write(k, value) {
    if (d.pages[i].v[k] === value) return
    checkpoint(k)
    mark(k)
    d.pages[i].v[k] = value
    preview()
  }
  function inlineEdit(node) {
    if (!node || node.querySelector('textarea')) return
    const k = +node.dataset.key,
      p = d.pages[i]
    const input = document.createElement('textarea')
    input.className = 'inline'
    input.maxLength = fieldMax(p.kind, k)
    input.value = p.v[k]
    input.setAttribute('aria-label', pageLabel(p.kind, k))
    node.replaceChildren(input)
    input.focus()
    input.select()
    let cancel = false
    input.onkeydown = (e) => {
      if (e.isComposing) return
      if (['Escape', 'Enter'].includes(e.key)) {
        e.preventDefault()
        cancel = e.key === 'Escape'
        input.blur()
      }
    }
    input.onblur = () => {
      const value = input.value.replace(/\r?\n/g, ' ')
      if (numeric(p.kind, k) && !validNumber(value)) {
        notify('图表数据需填写非负数字，已保留原值')
        cancel = true
      }
      node.textContent = cancel ? p.v[k] : value
      if (!cancel && value !== p.v[k]) {
        fieldGroup = null
        write(k, value)
        const side = $('[data-field="' + k + '"]')
        if (side) side.value = value
      }
    }
  }
  function panel() {
    const { kind, v } = d.pages[i]
    const paired = ['chart', 'metrics'].includes(kind)
    const canPaste = paired || kind === 'compare'
    $('.panel').innerHTML =
      `<div class="switch"><button id="contentTab" class="${tab === 'content' ? 'on' : ''}">内容编辑</button><button id="styleTab" class="${tab === 'style' ? 'on' : ''}">全局风格</button><button id="noteTab" class="${tab === 'notes' ? 'on' : ''}">演讲备注</button></div><div class="settings"></div>`
    $('#contentTab').onclick = () => {
      tab = 'content'
      panel()
    }
    $('#styleTab').onclick = () => {
      tab = 'style'
      panel()
    }
    $('#noteTab').onclick = () => {
      tab = 'notes'
      fieldGroup = null
      panel()
    }
    if (tab === 'notes') {
      notePanel(d, i, (value) => {
        checkpoint('notes')
        mark('notes')
        d.pages[i].notes = value
        persist()
      })
      return
    }
    if (tab === 'style') {
      $('.settings').innerHTML =
        `<p>只切换配色与背景，保留固定模板的页面结构、文案和数据。转换稿保留原位置、图片和表格。</p><div class="looks">${themes.map((name, j) => `<button class="${j === d.theme ? 'chosen' : ''}" data-look="${j}">${slide({
          theme: j,
          nativeTheme: j,
          layoutFamily: d.layoutFamily,
          layoutVersion: d.layoutVersion,
          pages: [d.pages[0]],
          assets: d.assets,
        }, 0)}${name}</button>`).join('')}</div>`
      document.querySelectorAll('[data-look]').forEach(
        (b) =>
          (b.onclick = () =>
            change(() => {
              if (window.solarDSH) d.manualTheme = true
              d.theme = +b.dataset.look
              d.nativeTheme = d.theme
            })),
      )
      return
    }
    $('.settings').innerHTML =
      `<div class="row sub"><b>${layouts[kind][0]}</b>${canPaste ? "<button class='paste'>从 Excel 粘贴</button>" : ''}${standard.includes(kind) ? '<select aria-label="切换版式" id="layout">' + standard.map((k) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${layouts[k][0]}</option>`).join('') + '</select>' : ''}</div>
 <div class="fields">${v
   .map((val, k) => {
     const half = paired && k > 0 && k < v.length - 1
     const label = pageLabel(kind, k)
     const attrs = `data-field="${k}" maxlength="${fieldMax(kind, k)}" placeholder="请输入${label}"`
     return `<label class="${half ? 'half' : ''}">${label}${!k || half || kind === 'cover' ? `<input ${attrs} value="${esc(val)}" ${numeric(kind, k) ? 'inputmode="decimal"' : ''}>` : `<textarea rows="${['bullets', 'original'].includes(kind) ? '4' : '3'}" ${attrs}>${esc(val)}</textarea>`}</label>`
   })
   .join('')}</div>
 ${kind === 'chart' ? '<small>数据仅支持非负数字，单位请写在标题中。</small>' : ''}
 <button id="rewrite" ${kind === 'compare' ? 'hidden' : ''}>${icon('spark')}AI 改写本页文案</button>`
    if (canPaste)
      $('.paste').onclick = () =>
        pasteTable(kind, (values) =>
          change(() => {
            mark(...values.map((_, j) => j + 1))
            v.splice(1, values.length, ...values)
          }),
        )
    if ($('#layout'))
      $('#layout').onchange = (e) =>
        change(() => {
          mark('kind')
          d.pages[i].kind = e.target.value
        })
    document.querySelectorAll('[data-field]').forEach((el) => {
      const k = +el.dataset.field
      el.onfocus = () => {
        fieldGroup = null
      }
      el.oninput = () => {
        if (numeric(kind, k) && !validNumber(el.value)) {
          el.classList.add('invalid')
          $('#status').textContent = '数据格式有误，未保存'
          return
        }
        el.classList.remove('invalid')
        write(k, el.value)
      }
      el.onblur = () => {
        if (el.classList.contains('invalid')) {
          el.value = d.pages[i].v[k]
          el.classList.remove('invalid')
          persist()
          notify('数值无效，已恢复上次的数据')
        }
      }
    })
    $('#rewrite').onclick = () =>
      rewrite(d, i, (changes) =>
        change(() => {
          for (const [k, s] of changes) d.pages[i].v[k] = s
        }),
      )
  }
  function present() {
    let j = i
    modal(
      '放映预览',
      '<div id="show"></div><div class="tools"><button id="prev">← 上一页</button><span id="counter"></span><button id="next">下一页 →</button><button id="toggleNotes">查看备注</button></div><div id="talk" hidden></div>',
    )
    const dialog = $('dialog')
    dialog.classList.add('showing')
    $('#toggleNotes').onclick = () => {
      const talk = $('#talk')
      talk.hidden = !talk.hidden
      $('#toggleNotes').textContent = talk.hidden ? '查看备注' : '隐藏备注'
      dialog.classList.toggle('withNotes', !talk.hidden)
    }
    function render() {
      $('#talk').textContent = d.pages[j].notes || '本页没有演讲备注'
      $('#show').innerHTML = slide(d, j)
      $('#counter').textContent = j + 1 + ' / ' + d.pages.length
      $('#prev').disabled = !j
      $('#next').disabled = j === d.pages.length - 1
    }
    $('#prev').onclick = () => {
      j--
      render()
    }
    $('#next').onclick = () => {
      j++
      render()
    }
    dialog.onkeydown = (e) => {
      if (e.key === 'ArrowLeft') $('#prev').click()
      if (e.key === 'ArrowRight') $('#next').click()
    }
    dialog.onclose = () => {
      dialog.classList.remove('showing', 'withNotes')
      dialog.onkeydown = null
      dialog.onclose = null
    }
    render()
  }
  function draw(next) {
    i = next
    fieldGroup = null
    const scroll = $('.outline')?.scrollTop || 0
    frame('edit').innerHTML =
      `<header><div class="tools"><button id="back">‹　首页</button><b id="title"></b><small id="status"></small></div><div class="tools"><button id="undo" title="撤销 (Ctrl+Z)">↶ 撤销</button><button id="redo" title="重做 (Ctrl+Y)">↷ 重做</button><button id="saveTemplate">存为模板</button><button class="secondary" id="play">▷ 放映</button><button class="primary" id="export">下载 PPTX</button></div></header>
 <div class="editor"><div class="rail"><button class="aiInsert" id="chatAdd">✦ 对话加页</button><button class="financeInsert" id="insertFinance">＋ 财务结论</button><button class="secondary" id="add">＋ 添加页面</button><div class="outline">${d.pages.map((p, j) => `<button class="${j === i ? 'active' : ''}" draggable="${!!j}" data-page="${j}">${slide(d, j)}<div><small>${padded(j + 1)}</small><span class="caption">${esc(p.v[0])}</span></div></button>`).join('')}</div></div>
 <div class="stage"><div class="row bar"><span>第 ${i + 1} / ${d.pages.length} 页</span><div>${i ? `<button id="up" ${i === 1 ? 'disabled' : ''}>↑ 上移</button><button id="down" ${i === d.pages.length - 1 ? 'disabled' : ''}>↓ 下移</button><button id="copy">复制</button><button id="remove" class="danger">删除</button>` : ''}</div></div>
 <div class="center"><div id="preview"></div></div><div class="guide">点击画布文字直接修改　·　拖动左侧缩略图调整顺序</div></div><div class="panel"></div></div>`
    panel()
    preview()
    window.solarDSH?.mount()
    $('#preview').onclick = (e) => inlineEdit(e.target.closest('[data-key]'))
    $('#back').onclick = home
    $('#add').onclick = chooseLayout
    const slideContext = () => ({
      pages: d.pages,
      modelInputs: d.modelInputs,
      current: i,
      theme: d.theme,
      layoutFamily: d.layoutFamily,
      layoutVersion: d.layoutVersion,
      apply: ({ at, created, split, binding }) => {
        tab = 'content'
        change(() => {
          if (binding) {
            let group = 'main'
            if (!d.modelInputs) d.modelInputs = binding.state
            else if (
              JSON.stringify(d.modelInputs) !== JSON.stringify(binding.state)
            ) {
              group = crypto.randomUUID()
              d.extraInputs ??= {}
              d.extraInputs[group] = binding.state
            }
            created[0].link = { group, index: binding.index }
          }
          d.pages.splice(at, split ? 1 : 0, ...created)
          return at
        })
      },
    })
    $('#chatAdd').onclick = () => openSlideChat(slideContext())
    $('#insertFinance').onclick = () => finance.open(slideContext())
    $('#undo').onclick = () => history(undo, redo)
    $('#redo').onclick = () => history(redo, undo)
    $('#play').onclick = present
    $('#saveTemplate').onclick = () => {
      modal(
        '存为固定模板',
        `<p>保留当前的版式、风格、文案和数据。使用模板时会创建独立副本。</p><form id="saveForm"><label>模板名称<input maxlength="40" required value="${esc(d.pages[0].v[0])}"></label><button class="primary">保存模板</button></form>`,
      )
      $('#saveForm').onsubmit = (e) => {
        e.preventDefault()
        const next = [
          {
            name: $('#saveForm input').value,
            theme: d.theme,
            nativeTheme: d.nativeTheme,
            layoutFamily: d.layoutFamily,
            layoutVersion: d.layoutVersion,
            pages: structuredClone(d.pages),
            assets: structuredClone(d.assets),
            modelInputs: structuredClone(d.modelInputs),
            extraInputs: structuredClone(d.extraInputs),
          },
          ...saved,
        ]
        try {
          solarStore.setItem('my-templates', JSON.stringify(next))
          saved = next
          $('dialog').close()
          notify('已保存到模板中心 · 我的模板')
        } catch {
          notify('存储已满，模板未保存')
        }
      }
    }
    $('#export').onclick = () => download(structuredClone(d))
    if (i) {
      $('#up').onclick = () => move(i, i - 1)
      $('#down').onclick = () => move(i, i + 1)
      $('#copy').onclick = () =>
        change(() => {
          d.pages.splice(i + 1, 0, structuredClone(d.pages[i]))
          return i + 1
        })
      $('#remove').onclick = () =>
        change(() => {
          d.pages.splice(i, 1)
          return Math.min(i, d.pages.length - 1)
        })
    }
    document.querySelectorAll('[data-page]').forEach((b, j) => {
      b.onclick = () => {
        if (tab !== 'notes') tab = 'content'
        draw(j)
      }
      b.ondragstart = (e) => {
        drag = j
        e.dataTransfer.setData('text/plain', String(j))
      }
      b.ondragover = (e) => {
        if (j && drag > 0) e.preventDefault()
      }
      b.ondrop = (e) => {
        e.preventDefault()
        move(drag, j)
      }
      b.ondragend = () => (drag = -1)
    })
    $('.outline').scrollTop = scroll
    $('.outline .active').scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
  }
  window.solarDSH?.bind(
    d,
    () => i,
    (next, index) => {
      tab = 'content'
      change(() => {
        replaceDeck(next)
        return index
      })
    },
  )
  draw(0)
}
document.addEventListener('keydown', (e) => {
  if (
    !$('#undo') ||
    $('dialog').open ||
    /INPUT|TEXTAREA/.test(e.target.tagName)
  )
    return
  if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
    e.preventDefault()
    $(e.shiftKey || e.key.toLowerCase() === 'y' ? '#redo' : '#undo').click()
  }
})
async function rewrite(d, i, apply) {
  const { kind, v } = d.pages[i]
  const keys = (
    kind === 'cover'
      ? [0, 1]
      : ['bullets', 'original'].includes(kind)
        ? v.map((_, k) => k)
        : standard.includes(kind)
          ? [1, 2, 3]
          : [v.length - 1]
  ).filter((k) => v[k]?.trim())
  if (!keys.length) return notify('请先填写要改写的文案')
  modal(
    'AI 改写本页',
    `<p>只处理本页文案，保留数据字段。请核对生成结果后再应用。</p><label>改写要求<input id="instruction" maxlength="180" value="精简表达，突出行动和结果"></label><button id="revise" class="primary">生成建议</button><div id="suggestions"></div>`,
  )
  const button = $('#revise'),
    output = $('#suggestions')
  button.onclick = async () => {
    button.disabled = true
    button.textContent = 'DSH AI 正在改写…'
    output.textContent = ''
    try {
      const res = await (window.solarDSH?.generate || fetch)('/rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: d.pages[0].v[0] + ' ' + v[0],
          lines: keys.map((k) => v[k]),
          instruction: $('#instruction').value,
        }),
      })
      const rows = await res.json()
      if (!res.ok) throw Error(rows)
      output.innerHTML =
        keys
          .map(
            (k, j) =>
              `<label>原文 · ${esc(v[k])}<textarea rows="${['bullets', 'original'].includes(kind) ? '3' : '2'}" maxlength="${fieldMax(kind, k)}">${esc(cleanCopy(rows[j], fieldMax(kind, k), kind === 'original' || (kind === 'bullets' && k) ? fieldMax(kind, k) : 55))}</textarea></label>`,
          )
          .join('') + '<button class="primary" id="apply">应用改写</button>'
      output.querySelector('#apply').onclick = () => {
        const values = output.querySelectorAll('textarea')
        apply(keys.map((k, j) => [k, values[j].value]))
        $('dialog').close()
      }
    } catch (e) {
      output.textContent = e.message
    } finally {
      button.disabled = false
      button.textContent = '重新生成'
    }
  }
}

function pasteTable(kind, apply) {
  const chart = kind === 'chart',
    compare = kind === 'compare',
    columns = compare ? 3 : 2,
    n = chart || compare ? 4 : 3
  modal(
    '从 Excel 粘贴',
    `<p>复制 ${n} 行、${columns} 列单元格，${compare ? '包含表头' : '不含表头'}。第一列为${compare ? '比较维度，后两列为对照内容' : chart ? '类别，第二列为非负数值' : '指标，第二列为数值（可含单位）'}。应用时仅更新这些字段。</p>
 <label>表格数据<textarea id="sheet" rows="6" placeholder="${compare ? '维度&#9;方案 A&#9;方案 B&#10;交付&#9;待确认&#9;待确认' : chart ? '一季度&#9;120&#10;二季度&#9;180&#10;三季度&#9;225&#10;四季度&#9;300' : '收入&#9;120 万&#10;新增客户&#9;450 人&#10;满意度&#9;95%'}"></textarea></label><p id="validation" role="alert"></p><button class="primary" id="useSheet">应用数据</button>`,
  )
  $('#sheet').focus()
  $('#useSheet').onclick = () => {
    const rows = $('#sheet')
      .value.trim()
      .split(/\r?\n/)
      .map((s) => s.split('\t').map((cell) => cell.trim()))
    const warning = $('#validation')
    if (
      rows.length !== n ||
      rows.some((row) => row.length !== columns || row.includes(''))
    ) {
      warning.textContent = `请粘贴完整的 ${n} 行 ${columns} 列数据，列之间用制表符分隔。`
      return
    }
    for (const [r, row] of rows.entries()) {
      if (chart) {
        if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(row[1]))
          row[1] = row[1].replaceAll(',', '')
        if (!validNumber(row[1])) {
          warning.textContent = '请检查数值，最多 8 位整数和 4 位小数。'
          return
        }
      }
      if (
        row.some((val, i) => val.length > fieldMax(kind, r * columns + i + 1))
      ) {
        warning.textContent = compare
          ? '单元格内容过长，表头最多 12 字，维度 14 字，正文 34 字。'
          : '单元格内容过长，请缩短为 ' + fieldMax(kind, 1) + ' 个字符以内。'
        return
      }
    }
    $('dialog').close()
    apply(rows.flat())
  }
}
