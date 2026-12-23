const $ = (s) => document.querySelector(s),
  main = $('main')
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
const icons = {
  templates: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  home: 'M3 10 12 3l9 7v11h-7v-7h-4v7H3Z',
  library: 'M2 6h8l2 2h10v12H2Z',
  tools: 'M4 3h16v18H4ZM8 7h8M8 11h3M8 15h3M15 11v4m-2-2h4',
  file: 'M5 2h9l5 5v15H5ZM9 12h6m-6 4h5',
  page: 'M3 4h18v13H3ZM8 21h8m-4 0v-4',
  style: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  spark: 'M10 3Q10 12 1 13Q10 14 10 23Q11 14 20 13Q11 12 10 3ZM19 1v6m-3-3h6',
}
const icon = (k) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="' +
  icons[k] +
  '"/></svg>'
function loading(message = 'DSH AI 正在撰写内容，完成后自动保存到我的作品…') {
  document
    .querySelectorAll('.box button,.box select,.box textarea,.box input')
    .forEach((el) => (el.disabled = true))
  $('.hint').className = 'hint busy'
  $('.hint').textContent = message
}
async function run() {
  const topic = $('#topic').value.trim(),
    theme = +$('#theme').value,
    n = +$('#count').value
  if (pending) return
  if (!topic) {
    $('.hint').textContent = '请先输入你的演示主题'
    $('#topic').focus()
    return
  }
  pending = true
  loading()
  const original = $('#topic')
  try {
    const response = await (window.solarDSH?.generate || fetch)('/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic:
          audience === '通用听众'
            ? topic
            : ('听众：' + audience + '。' + topic).slice(0, 700),
        n,
      }),
    })
    const rows = await response.json()
    if (!response.ok) throw Error(rows)
    const title =
      topic.split(/[，。；！？\n]/)[0].slice(0, 32) || topic.slice(0, 32)
    const result = {
      id: crypto.randomUUID(),
      theme,
      layoutFamily: 'standard',
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages: [
        page('cover', title, '主题分享', ''),
        ...rows.map((r, j) =>
          page(
            standard[j % 3],
            ...r.map((v, j) => cleanCopy(v, j ? 90 : 32, 45)),
          ),
        ),
      ],
    }
    if (original === $('#topic')) edit(result)
    else {
      storeDeck(normalize(result))
      if ($('.hint')) $('.hint').textContent = '已生成，请在我的作品中查看'
    }
  } catch (e) {
    notify(e.message)
    if ($('.hint')) $('.hint').textContent = e.message
    else alert(e.message)
  } finally {
    pending = false
    if ($('#plan')) composer()
  }
}

let docs = JSON.parse(solarStore.getItem('decks') || '[]').map(normalize)
let saved = JSON.parse(solarStore.getItem('my-templates') || '[]')
let pending = false,
  toastTimer,
  selectedTheme = 0,
  draft = '',
  lengthChoice = 6
function normalize(d) {
  d.pages = d.pages.map((p, i) =>
    Array.isArray(p) ? page(!i ? 'cover' : 'list', ...p) : p,
  )
  return hydratePhotoAssets(normalizeLayout(d))
}
function notify(str) {
  const box = $('#toast')
  box.textContent = str
  box.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (box.hidden = true), 3200)
}
function modal(title, html) {
  const el = $('dialog')
  el.innerHTML = `<div class="row"><h2>${esc(title)}</h2><button aria-label="关闭" class="close">×</button></div>${html}`
  el.querySelector('.close').onclick = () => el.close()
  if (!el.open) el.showModal()
}
function storeDeck(d) {
  window.solarDSH?.save(d)
  docs = [d, ...docs.filter((item) => item.id !== d.id)]
  try {
    solarStore.setItem('decks', JSON.stringify(docs))
  } catch {
    if (window.solarDSH) return true
    notify('浏览器存储已满，请导出作品')
    return false
  }
  recent()
  return true
}
function deckLabel(d) {
  const p = d.pages[0]
  return p.photo === 'truck' ? p.v[1] + ' · ' + p.v[0] : p.v[0]
}
function recent() {
  $('#list').innerHTML =
    docs
      .slice(0, 10)
      .map(
        (d, i) =>
          `<button data-i="${i}">${icon('file')}${esc(deckLabel(d) || '未命名')}</button>`,
      )
      .join('') || '<p>暂无作品</p>'
  $('#list')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => edit(docs[b.dataset.i])))
}
function frame(view) {
  if (view !== 'edit') window.solarDSH?.leave()
  document.body.classList.toggle('editing', view === 'edit')
  for (const id of ['home', 'templates', 'library', 'tools'])
    $('#' + id).className = view === id ? 'active' : ''
  main.innerHTML = '<div class="wrap"></div>'
  window.scrollTo(0, 0)
  return $('.wrap')
}
const styleSelect = (t) =>
  '<select aria-label="设计风格" id="theme">' +
  themes
    .map(
      (v, i) =>
        `<option value="${i}" ${i === t ? 'selected' : ''}>${v}</option>`,
    )
    .join('') +
  '</select>'
function fixedGallery() {
  const [report, ...others] = fixedTemplates()
  return [report, finance.templateEntry(), ...others]
}
function openFixedTemplate(d) {
  if (d.template === 'energy-report') reportPreview()
  else if (d.template === 'finance') finance.open()
  else if (d.template === 'site') siteTemplate.open()
  else
    edit({
      theme: d.theme,
      nativeTheme: d.nativeTheme,
      layoutFamily: d.layoutFamily,
      layoutVersion: d.layoutVersion,
      pages: structuredClone(d.pages),
      assets: structuredClone(d.assets),
      modelInputs: structuredClone(d.modelInputs),
      extraInputs: structuredClone(d.extraInputs),
      source: d.name,
    })
}
function cards(items, mode) {
  $('.grid').innerHTML =
    items
      .map((d, i) => {
        const preview = normalizeLayout({ ...d })
        const meta =
          d.meta ||
          (d.info || themes[d.theme]) +
            (mode === 'style' ? '' : '　·　' + d.pages.length + ' 页')
        return `<div class="entry"><button class="card">${slide(preview, 0)}<b>${esc(d.name || deckLabel(d) || '未命名作品')}</b><small>${esc(meta)}</small></button>${mode === 'library' || mode === 'saved' ? '<button class="more" aria-label="更多操作">···</button>' : ''}</div>`
      })
      .join('') ||
    '<p>还没有保存的模板，在编辑器中选择「存为模板」即可复用。</p>'
  document.querySelectorAll('.card').forEach(
    (b, i) =>
      (b.onclick = () => {
        const d = items[i]
        if (mode === 'library') edit(d)
        else if (mode === 'style') {
          selectedTheme = d.theme
          home()
          $('#topic').focus()
        } else if (mode === 'fixed') openFixedTemplate(d)
        else
          edit({
            theme: d.theme,
            nativeTheme: d.nativeTheme,
            layoutFamily: d.layoutFamily,
            layoutVersion: d.layoutVersion,
            pages: structuredClone(d.pages),
            assets: structuredClone(d.assets),
            modelInputs: structuredClone(d.modelInputs),
            extraInputs: structuredClone(d.extraInputs),
            source: d.name,
          })
      }),
  )
  document.querySelectorAll('.more').forEach(
    (b, i) =>
      (b.onclick = () => {
        const d = items[i]
        modal(
          d.name || d.pages[0].v[0],
          `<div class="tools"><button class="secondary" id="duplicate">创建作品副本</button><button class="danger" id="delete">确认删除${mode === 'saved' ? '模板' : '作品'}</button></div>`,
        )
        $('#duplicate').onclick = () => {
          $('dialog').close()
          edit({
            theme: d.theme,
            nativeTheme: d.nativeTheme,
            layoutFamily: d.layoutFamily,
            layoutVersion: d.layoutVersion,
            pages: structuredClone(d.pages),
            assets: structuredClone(d.assets),
            modelInputs: structuredClone(d.modelInputs),
            extraInputs: structuredClone(d.extraInputs),
          })
        }
        $('#delete').onclick = () => {
          $('dialog').close()
          if (mode === 'saved') {
            saved = saved.filter((s) => s !== d)
            solarStore.setItem('my-templates', JSON.stringify(saved))
            templates('saved')
          } else {
            docs = docs.filter((s) => s !== d)
            solarStore.setItem('decks', JSON.stringify(docs))
            recent()
            library()
          }
        }
      }),
  )
}
function gallery(mode) {
  const tabs = { fixed: '固定模板', style: '风格模板', saved: '我的模板' }
  $('#gallery').innerHTML =
    `<div class="row section"><div class="tabs">${Object.entries(tabs)
      .map(
        ([k, v]) =>
          `<button data-tab="${k}" class="${mode === k ? 'on' : ''}">${v}</button>`,
      )
      .join(
        '',
      )}</div><button class="secondary uploadBtn">↑　导入 PPTX</button></div><div class="grid"></div>`
  $('.uploadBtn').onclick = importDialog
  document
    .querySelectorAll('[data-tab]')
    .forEach((b) => (b.onclick = () => gallery(b.dataset.tab)))
  cards(
    mode === 'style'
      ? styleTemplates()
      : mode === 'saved'
        ? saved
        : fixedGallery(),
    mode,
  )
  if (mode === 'saved') showLocalFiles()
}
function home() {
  frame('home').innerHTML =
    '<div id="trucks"></div><div class="genericHeading">通用创作</div><div class="box"></div><div class="hint" role="status"></div><div id="gallery"></div>'
  truckHome()
  gallery('fixed')
  composer()
}
function templates(mode = 'fixed') {
  frame('templates').innerHTML =
    '<div class="row section"><h2>模板中心</h2><button class="primary" id="blank">＋ 空白演示</button></div><div id="gallery"></div>'
  $('#blank').onclick = blank
  gallery(mode)
}
function blank() {
  edit({
    theme: selectedTheme,
    layoutFamily: 'standard',
    layoutVersion: SOLAR_LAYOUT_VERSION,
    pages: [page('cover', '未命名演示', '点击输入副标题', '汇报人 / 日期')],
  })
}
function library() {
  frame('library').innerHTML =
    '<div class="row section"><h2>我的作品</h2><span>自动保存在当前浏览器</span></div><div class="grid"></div>'
  if (docs.length) cards(docs, 'library')
  else {
    $('.wrap').innerHTML +=
      '<div class="empty">还没有作品<button class="primary">创建第一份 PPT</button></div>'
    $('.empty button').onclick = home
  }
}
function toolbox(mode = 'quick') {
  const wrap = frame('tools')
  wrap.innerHTML = `<div class="qtToolTabs" role="tablist" aria-label="常用测算工具">
    <button type="button" role="tab" data-tool-mode="quick" aria-selected="${mode === 'quick'}" class="${mode === 'quick' ? 'on' : ''}">${icon('tools')}<span><b>业务快算</b><small>现场沟通 · 回本日期与谈判底线</small></span></button>
    <button type="button" role="tab" data-tool-mode="payback" aria-selected="${mode === 'payback'}" class="${mode === 'payback' ? 'on' : ''}">${icon('page')}<span><b>静态回收</b><small>绑定车辆 · 日充电时长与电量</small></span></button>
    <button type="button" role="tab" data-tool-mode="detail" aria-selected="${mode === 'detail'}" class="${mode === 'detail' ? 'on' : ''}">${icon('spark')}<span><b>深度投资测算</b><small>现金流 · 税费 · 融资与敏感性</small></span></button>
  </div><div id="toolMount"></div>`
  wrap.querySelectorAll('[data-tool-mode]').forEach(
    (button) =>
      (button.onclick = () => {
        if (button.dataset.toolMode !== mode) toolbox(button.dataset.toolMode)
      }),
  )
  const host = $('#toolMount')
  if (mode === 'detail') investmentTool.mount(host)
  else if (mode === 'payback') paybackTool.mount(host)
  else
    quickTool.mount(host, {
      onDetailed: () => toolbox('detail'),
    })
}
for (const [id, f] of Object.entries({
  home,
  templates: () => templates(),
  library,
  tools: toolbox,
  new: blank,
})) {
  const b = $('#' + id)
  b.onclick = f
  if (id !== 'new') b.innerHTML = icon(id) + b.innerText
}
recent()
home()

// Keep complete sentences when the local model reaches its output limit.
function cleanCopy(raw, limit, modelLimit) {
  const copy = raw
    .replace(/^(?:description|title|要点\d*)\s*[:：]\s*/i, '')
    .trim()
  const text = copy.slice(0, limit)
  if (
    copy.length >= modelLimit ||
    copy.length > limit ||
    /[，、；：,;:]$/.test(text)
  ) {
    const complete = text.match(/^(.{6,}[。！？!?])/u)
    if (complete && !/[。！？!?]$/.test(text)) return complete[1]
  }
  return text.replace(/[，、；：,;:]+$/u, '')
}

function reportPreview() {
  const d = reportExample()
  const captions = [
    '封面',
    '章节',
    '图文',
    '指标',
    '柱状图',
    '对比表',
    '三栏',
    '步骤',
    '结束页',
  ]
  modal(
    '数字能源汇报',
    `<div class="reportSample"><div class="samplePage"></div>
 <div class="sampleNav">${captions.map((c, i) => `<button data-sample="${i}">${c}</button>`).join('')}</div>
 <p>参考 4 份汇报稿，采用充电设备背景、白底和红色重点。示例数字仅供排版，外发前请核对内容和素材授权。</p>
 <div class="sampleActions"><button class="secondary" id="saveReport">下载 PowerPoint 模板</button>
 <button class="secondary" id="newReport">用于 AI 创作</button><button class="secondary" id="editReport">编辑示例</button>
 <button class="primary" id="useReport">制作宣讲稿</button></div></div>`,
  )
  const dialog = $('dialog')
  dialog.classList.add('reportDialog')
  dialog.onclose = () => {
    dialog.classList.remove('reportDialog')
    dialog.onclose = null
  }
  const tabs = [...dialog.querySelectorAll('[data-sample]')]
  function view(i) {
    $('.samplePage').innerHTML = slide(d, i)
    tabs.forEach((btn, j) => btn.setAttribute('aria-pressed', i === j))
  }
  tabs.forEach((btn, i) => (btn.onclick = () => view(i)))
  view(0)
  $('#saveReport').onclick = async (e) => {
    const b = e.currentTarget
    b.disabled = true
    b.textContent = '正在打包…'
    try {
      await saveReportTemplate(d)
    } catch (error) {
      console.error(error)
      notify('模板导出失败，请重试')
    } finally {
      b.disabled = false
      b.textContent = '下载 PowerPoint 模板'
    }
  }
  $('#useReport').onclick = () => {
    dialog.close()
    guidedWorkflow('pitch', { theme: reportTheme })
  }
  $('#newReport').onclick = () => {
    dialog.close()
    selectedTheme = reportTheme
    home()
    $('#topic').focus()
  }
  $('#editReport').onclick = () => {
    dialog.close()
    edit(d)
  }
}
