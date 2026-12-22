let writingMode = 'topic',
  sourceDraft = '',
  audience = '通用听众',
  sourceTitle = '',
  planDraft = JSON.parse(solarSessionStore.getItem('outlineDraft') || 'null')
const exampleText = `# 新员工入职指南

## 第一天 · 建立联系
- 领取设备，完成工作账号设置
- 午餐时和导师聊聊团队分工
- 确认本周需要参与的会议

## 第一周 · 熟悉业务
- 体验一次完整的用户流程
- 旁听客户会议，记录三个疑问
- 与导师一起选定首个小任务

## 第一个月 · 回顾成长
- 展示完成的工作，收集团队反馈
- 总结遇到的困难和解决方案
- 和主管商定下个月的学习目标`
async function askLocal(url, body) {
  const res = await (window.solarDSH?.generate || fetch)(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) throw Error(data)
  return data
}
function keepOutline(data) {
  planDraft = data
  try {
    if (data) solarSessionStore.setItem('outlineDraft', JSON.stringify(data))
    else solarSessionStore.removeItem('outlineDraft')
  } catch {
    notify('大纲仅保留在当前页面，请勿刷新')
  }
}
function outlineTitles(raw, topic) {
  const seen = new Set()
  const defaults = [
    '背景与目标',
    '现状与挑战',
    '关键方法',
    '实践案例',
    '实施步骤',
    '效果评估',
    '下一步行动',
  ]
  const detail =
    topic
      .split(/包含|围绕|包括|重点讲/)
      .at(1)
      ?.replace(/展开。?$|。$/, '')
      .split(/[、，和与]/) || []
  return raw.map((v, i) => {
    let title = v
      .replace(/^(?:第[一二三四五六七八九十\d]+[章节页]|[0-9]+)[.、：: ]+/, '')
      .replace(/^[\s\[\]{}"',，]+|[\s\[\]{}"',，]+$/g, '')
      .trim()
    if (
      !/[\p{L}\p{N}].*[\p{L}\p{N}]/u.test(title) ||
      seen.has(title) ||
      /^(?:章节|标题|演示标题|title|description)$/i.test(title)
    ) {
      if (!i) title = topic.split(/[，。；\n]/)[0].slice(0, 32) || '主题分享'
      else
        title =
          [
            detail[i - 1],
            i === raw.length - 1 ? '下一步行动' : defaults[i - 1],
            ...defaults,
          ].find((t) => t && t.length > 1 && t.length <= 32 && !seen.has(t)) ||
          '核心内容 ' + i
    }
    seen.add(title)
    return title
  })
}
function composer() {
  $('.hint').className = 'hint'
  const text = writingMode === 'text'
  $('.box').innerHTML =
    `<div class="row composeBar"><div class="modes"><button id="byTopic" class="${text ? '' : 'chosen'}">${icon('spark')}主题生成</button><button id="byText" class="${text ? 'chosen' : ''}">${icon('file')}文稿转 PPT</button></div><button id="sample">试试示例 ↗</button></div>
 <textarea id="topic" aria-label="${text ? '文稿' : '主题'}" maxlength="${text ? 12000 : 700}" placeholder="${text ? '粘贴笔记、文稿或 Markdown。用 ## 标题或单独一行 --- 分页，也可以导入 Word 文档。' : '输入主题和重点，例如：给新员工讲解如何设计客户访谈，包含提问技巧和实操练习…'}">${esc(text ? sourceDraft : draft)}</textarea>
 <div class="row bottomControls"><div class="tools">${text ? '<label class="importWord">＋ 导入文档<input id="sourceFile" type="file" accept=".txt,.md,.docx"></label>' : `<div class="control">${icon('page')}<select id="count" aria-label="页数">${[4, 6, 8].map((n) => `<option value="${n}">${n} 页</option>`).join('')}</select></div><div class="control"><select id="audience" aria-label="目标听众">${['通用听众', '管理层', '潜在客户', '新员工', '学生', '技术团队'].map((a) => `<option>${a}</option>`).join('')}</select></div>`}<div class="control">${icon('style')}${styleSelect(selectedTheme)}</div></div>
 <div class="tools">${text ? '' : '<button id="go" class="secondary">一键生成</button>'}<button id="plan" class="primary">${text ? '整理文稿' : '生成大纲'}　→</button></div></div>`
  $('#byTopic').onclick = () => {
    writingMode = 'topic'
    composer()
  }
  $('#byText').onclick = () => {
    writingMode = 'text'
    composer()
  }
  const area = $('#topic')
  area.onpaste = (e) => {
    const full = e.clipboardData.getData('text/plain')
    if (
      full.length +
        area.value.length -
        (area.selectionEnd - area.selectionStart) >
      area.maxLength
    ) {
      e.preventDefault()
      notify(
        text
          ? '内容超过 12,000 字，请分批粘贴'
          : '主题最多 700 字，长文请切换到「文稿转 PPT」',
      )
    }
  }
  function hint() {
    $('.hint').textContent = text
      ? '支持 DOCX、TXT、MD · 保留原文，按段落自动拆页'
      : '先调整大纲再排版，或一键生成整份演示'
    if (planDraft) {
      const b = document.createElement('button')
      b.textContent = '继续上次大纲 →'
      b.onclick = () => planView(planDraft)
      $('.hint').append(b)
    }
  }
  hint()
  area.oninput = () => {
    if (text) sourceDraft = area.value
    else draft = area.value
  }
  $('#sample').onclick = () => {
    area.value = text
      ? exampleText
      : '给新员工做一次客户访谈培训，围绕访谈准备、开放式提问、访谈记录和分析展开。'
    if (text) sourceTitle = ''
    area.oninput()
    area.focus()
  }
  $('#theme').onchange = (e) => (selectedTheme = +e.target.value)
  if (text) {
    $('#sourceFile').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      e.target.value = ''
      try {
        const result = await readSource(file)
        if (!area.isConnected) return
        sourceTitle = file.name.replace(/\.[^.]+$/, '')
        area.value = sourceDraft = result
        $('.hint').textContent =
          `已读取 ${file.name} 的正文 · ${result.length} 字`
      } catch (err) {
        notify(err.message)
      }
    }
  } else {
    $('#count').value = lengthChoice
    $('#count').onchange = (e) => (lengthChoice = +e.target.value)
    $('#audience').value = audience
    $('#audience').onchange = (e) => (audience = e.target.value)
    $('#go').onclick = run
  }
  $('#plan').onclick = async () => {
    const topic = area.value.trim()
    if (!topic) {
      area.focus()
      notify(text ? '请输入文稿或选择文档' : '先输入演示主题')
      return
    }
    if (pending) return
    const state = { text, topic, theme: selectedTheme, audience, rows: [] }
    try {
      if (text) state.rows = splitSource(topic, sourceTitle)
      else {
        pending = true
        loading('正在目标对话拟定标题和章节…')
        const list = await askLocal('/outline', {
          topic,
          n: lengthChoice,
          audience,
        })
        state.rows = outlineTitles(list, topic).map((v, i) =>
          page(
            i ? standard[(i - 1) % 3] : 'cover',
            v
              .replace(
                /^(?:第[一二三四五六七八九十\d]+[章节页]|[0-9]+)[.、：: ]+/,
                '',
              )
              .trim(),
            i ? '' : audience === '通用听众' ? '主题分享' : audience + '专场',
          ),
        )
      }
      keepOutline(state)
      if (area.isConnected) planView(state)
      else notify('大纲已生成，回首页可继续编辑')
    } catch (e) {
      notify(e.message)
    } finally {
      pending = false
      if ($('#plan')) composer()
    }
  }
  area.onkeydown = (e) => {
    if (e.ctrlKey && e.key === 'Enter') $('#plan').click()
  }
  if (pending) loading()
}
async function readSource(file) {
  if (file.size > 20 * 1024 * 1024) throw Error('请选择 20 MB 以内的文档')
  let result
  if (/\.docx$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file)
    const doc = await readXML(zip.file('word/document.xml'))
    const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    const parts = []
    for (const p of doc.getElementsByTagNameNS(ns, 'p')) {
      const style =
        p.getElementsByTagNameNS(ns, 'pStyle')[0]?.getAttributeNS(ns, 'val') ||
        ''
      const line = Array.from(
        p.getElementsByTagNameNS(ns, 't'),
        (t) => t.textContent,
      )
        .join('')
        .trim()
      if (!line) continue
      const heading = /^(?:Title|Heading\d+|标题\d*|[1-6])$/i.test(style)
      parts.push((heading ? (parts.length ? '## ' : '# ') : '') + line)
    }
    result = parts.join('\n')
  } else if (/\.(txt|md)$/i.test(file.name)) result = await file.text()
  else throw Error('请选择 DOCX、TXT 或 MD 文件')
  if (!result.trim()) throw Error('未找到可读取的文字段落')
  if (result.length > 12000) throw Error('正文超过 12,000 字，请分段导入')
  return result
}
function splitSource(text, name) {
  const lines = text
    .replace(/\r/g, '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
  const rows = [],
    groups = []
  let title = name && name.length <= 40 ? name : '文稿分享'
  const initial = lines[0].replace(/^#\s+/, '')
  if (
    lines.length > 1 &&
    initial.length <= 40 &&
    (/^#\s/.test(lines[0]) ||
      (!/^[-*#]/.test(lines[0]) &&
        initial.length <= 24 &&
        !/[。！？；]$/.test(initial)))
  ) {
    title = initial
    lines.shift()
  }
  rows.push(page('cover', title))
  let group,
    afterBreak = false
  for (let line of lines) {
    if (/^---+$/.test(line)) {
      afterBreak = true
      group = null
      continue
    }
    const heading = /^#{1,6}\s+/.test(line)
    line = line.replace(/^#{1,6}\s+|^[-*+]\s+/, '')
    if (heading || afterBreak || !group) {
      const useTitle = (heading || afterBreak) && line.length <= 32
      group = { name: useTitle ? line : '', points: [] }
      groups.push(group)
      afterBreak = false
      if (useTitle) continue
    }
    while (line.length > 90) {
      let cut = 0
      for (const m of line.slice(0, 90).matchAll(/[。！？；，、.?!; ]/g))
        cut = m.index + 1
      if (cut < 36) cut = /[\uD800-\uDBFF]/.test(line[89]) ? 89 : 90
      group.points.push(line.slice(0, cut))
      line = line.slice(cut)
    }
    if (line) group.points.push(line)
  }
  for (const { name, points } of groups) {
    for (let i = 0; i < Math.max(points.length, 1); i += 3) {
      const part = points.slice(i, i + 3)
      const label = name || '内容要点 ' + padded(rows.length)
      const suffix = i && name.length < 26 ? ' · ' + (i / 3 + 1) : ''
      rows.push(
        page(
          part.length === 3 && part.every((v) => v.length < 54)
            ? 'cards'
            : 'list',
          label + suffix,
          ...part,
        ),
      )
    }
  }
  if (rows.length < 2) throw Error('文稿里还没有正文，请补充几个段落')
  if (rows.length > 60) throw Error('拆分后超过 60 页，请分批导入')
  return rows
}

function planView(state) {
  const { rows, text } = state
  const root = frame('plan')
  root.innerHTML = `<div class="row planHead"><div><button id="planBack">‹ 返回创作</button><h2>${text ? '检查文稿分页' : '编辑演示大纲'}</h2></div><div class="tools">${styleSelect(state.theme)}<button id="build" class="primary">${text ? '生成演示' : '按大纲生成'}　→</button></div></div>
 <div class="planColumns"><div><div id="topics"></div><button class="secondary" id="morePage">＋ 添加正文页</button></div><div class="planAside"><div id="miniPreview"></div><strong id="pageTotal"></strong><p>${text ? '正文按段落分组，每页最多三个要点。可修改内容或调整版式。' : 'AI 将根据你调整后的标题和顺序撰写每页内容。预览中的提示文案不会进入成稿。'}</p><div id="planStatus" role="status"></div></div></div>`
  let focus = 0
  $('#planBack').onclick = home
  $('#theme').onchange = (e) => {
    state.theme = selectedTheme = +e.target.value
    previewPlan()
  }
  function previewPlan() {
    keepOutline(state)
    const d = {
      theme: state.theme,
      layoutFamily: 'standard',
      layoutVersion: SOLAR_LAYOUT_VERSION,
      pages: rows.slice(),
    }
    const p = structuredClone(rows[focus])
    if (!text && focus) p.v.splice(1, 3, '要点一', '要点二', '要点三')
    d.pages[focus] = p
    $('#miniPreview').innerHTML = slide(d, focus)
    $('#pageTotal').textContent =
      `预览第 ${focus + 1} 页　/　共 ${rows.length} 页`
    document
      .querySelectorAll('.planRow')
      .forEach((r, i) => r.classList.toggle('selected', i === focus))
  }
  function render() {
    $('#topics').innerHTML = rows
      .map(
        (
          { v, kind },
          i,
        ) => `<article class="planRow"><div class="planLine"><span>${padded(i + 1)}</span><input required aria-label="第 ${i + 1} 页标题" maxlength="${i ? 32 : 40}" value="${esc(v[0])}" placeholder="输入标题">${i ? `<select aria-label="第 ${i + 1} 页版式">${standard.map((k) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${layouts[k][0]}</option>`).join('')}</select><div class="ordering"><button title="上移" ${i === 1 ? 'disabled' : ''}>↑</button><button title="下移" ${i === rows.length - 1 ? 'disabled' : ''}>↓</button><button title="删除本页" ${rows.length === 2 ? 'disabled' : ''}>×</button></div>` : '<small>封面</small>'}</div>
 ${
   text && i
     ? `<div class="sourceLines">${v
         .slice(1)
         .map(
           (line, j) =>
             `<textarea rows="${Math.max(1, Math.ceil(line.length / 32))}" maxlength="90" aria-label="要点 ${j + 1}" placeholder="要点 ${j + 1}">${esc(line)}</textarea>`,
         )
         .join('')}</div>`
     : ''
 }</article>`,
      )
      .join('')
    document.querySelectorAll('.planRow').forEach((box, i) => {
      const item = rows[i]
      box.onfocusin = box.onclick = () => {
        if (!box.isConnected) return
        focus = i
        previewPlan()
      }
      box.querySelector('input').oninput = (e) => {
        item.v[0] = e.target.value
        previewPlan()
      }
      box.querySelectorAll('textarea').forEach(
        (area, j) =>
          (area.oninput = () => {
            item.v[j + 1] = area.value
            previewPlan()
          }),
      )
      if (!i) return
      box.querySelector('select').onchange = (e) => {
        item.kind = e.target.value
        previewPlan()
      }
      box.querySelectorAll('button').forEach(
        (btn, k) =>
          (btn.onclick = () => {
            rows.splice(i, 1)
            if (k !== 2) {
              focus = i + (k ? 1 : -1)
              rows.splice(focus, 0, item)
            } else focus = Math.min(i, rows.length - 1)
            render()
          }),
      )
    })
    $('#morePage').disabled = rows.length >= (text ? 60 : 11)
    previewPlan()
  }
  $('#morePage').onclick = () => {
    focus = rows.length
    rows.push(page('list', ''))
    render()
    $('#topics article:last-child input').focus()
  }
  render()
  $('#build').onclick = async () => {
    if (pending) return
    const invalid = rows.findIndex((row) => !row.v[0].trim())
    if (invalid !== -1) {
      document.querySelectorAll('.planLine input')[invalid].focus()
      notify('请补齐每页标题')
      return
    }
    const result = {
      theme: state.theme,
      layoutFamily: 'standard',
      layoutVersion: SOLAR_LAYOUT_VERSION,
      id: crypto.randomUUID(),
      pages: structuredClone(rows),
    }
    if (text) {
      keepOutline(null)
      edit(result)
      return
    }
    pending = true
    root.querySelectorAll('button,input,textarea,select').forEach((el) => {
      if (!el.disabled) {
        el.disabled = true
        el.dataset.busy = '1'
      }
    })
    const status = $('#planStatus')
    status.className = 'busy'
    status.textContent = 'DSH AI 正在撰写正文，完成后自动保存…'
    try {
      const sections = rows.slice(1).map((p) => p.v[0].trim())
      const content = await askLocal('/generate', {
        topic: rows[0].v[0] + '。原始需求：' + state.topic,
        sections,
        audience: state.audience,
      })
      content.forEach((line, i) =>
        result.pages[i + 1].v.splice(
          1,
          3,
          ...line.slice(1).map((s) => cleanCopy(s, 90, 45)),
        ),
      )
      if (planDraft === state) keepOutline(null)
      if (root.isConnected) edit(result)
      else {
        storeDeck(result)
        notify('演示已保存到我的作品')
      }
    } catch (e) {
      status.className = ''
      status.textContent = e.message
      notify(e.message)
    } finally {
      pending = false
      root.querySelectorAll('[data-busy]').forEach((el) => {
        el.disabled = false
        delete el.dataset.busy
      })
      if ($('#plan')) composer()
    }
  }
}
function notePanel(d, index, save) {
  const item = d.pages[index]
  $('.settings').innerHTML =
    `<div class="row sub"><b>第 ${index + 1} 页讲稿</b><small id="duration"></small></div>
 <textarea id="notes" maxlength="3000" rows="10" placeholder="记录开场白、补充案例或过渡语。">${esc(item.notes || '')}</textarea>
 <button id="writeNote">${icon('spark')}AI 撰写本页讲稿</button>
 <div id="notesResult"></div><p>备注会写入 PowerPoint 的演讲者备注区，不显示在幻灯片正文中。时长按每分钟约 220 字估算。</p>`
  const box = $('#notes'),
    btn = $('#writeNote'),
    out = $('#notesResult')
  const count = () =>
    ($('#duration').textContent =
      `${box.value.length} 字 · 约 ${Math.ceil((box.value.replace(/\s/g, '').length * 60) / 220)} 秒`)
  count()
  box.oninput = () => {
    save(box.value)
    count()
  }
  btn.onclick = async () => {
    btn.disabled = true
    out.className = 'busy'
    out.textContent = '正在撰写讲稿…'
    try {
      const topic = [d.pages[0].v[0], ...item.v].filter(Boolean).join('；')
      if (!topic) throw Error('请先填写页面内容')
      const result = await askLocal('/notes', { topic })
      if (!out.isConnected) return
      out.innerHTML = `<label>讲稿建议<textarea rows="7" maxlength="3000">${esc(cleanCopy(result, 3000, 200))}</textarea></label><button class="primary">应用讲稿</button>`
      out.querySelector('button').onclick = () => {
        box.value = out.querySelector('textarea').value
        box.oninput()
        out.innerHTML = ''
      }
    } catch (e) {
      out.textContent = e.message
    } finally {
      btn.disabled = false
      out.className = ''
    }
  }
}
