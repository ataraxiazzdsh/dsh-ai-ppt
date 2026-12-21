// Work on an isolated copy. Only the editor commits a complete transaction.
const solarActions = (() => {
  const assert = (v, m = '指令不符合当前稿件，请重读后重试') => {
    if (!v) throw Error(m)
  }
  const numbers = (s) =>
    String(s)
      .match(/[-+]?\d+(?:\.\d+)?%?/g)
      ?.join('|') || ''
  function groups(d) {
    return {
      ...(d.modelInputs ? { main: d.modelInputs } : {}),
      ...d.extraInputs,
    }
  }
  function model(state) {
    return state.tier === 'quick' ? state.quick : state.data
  }
  function describe(d, current) {
    const models = Object.entries(groups(d)).map(([group, s]) => ({
      group,
      tier: s.tier,
      params: model(s),
    }))
    return {
      id: d.id,
      current: current + 1,
      theme: d.theme,
      themes,
      layouts,
      models,
      oralFields: models.some((m) => m.tier === 'quick')
        ? finance.quickFields
        : undefined,
      fields: models.some((m) => m.tier !== 'quick')
        ? financeModel.fields.map(([code, , , label, unit]) => [
            code,
            label,
            unit,
          ])
        : undefined,
      pages: d.pages.map(({ v, kind, notes, link }, j) => ({
        page: j + 1,
        kind,
        v,
        notes,
        link,
      })),
    }
  }
  function propose(source, current, ops) {
    const d = structuredClone(source),
      changes = [],
      warnings = new Set()
    let focus = current
    const get = (n) => {
      assert(Number.isInteger(n) && d.pages[n - 1], '页码无效')
      return d.pages[n - 1]
    }
    const log = (s) => changes.push(s)
    function overwrite(p, key, value, j) {
      const data = key === 'notes' ? p : p.v
      if (data[key] === value) return
      if (p.manual?.includes(key)) warnings.add('覆盖手动修改')
      if (key !== 'notes' || p.manual?.includes(key) || !p.link)
        log(
          '第 ' +
            j +
            ' 页 · ' +
            (key === 'notes' ? '讲稿' : layouts[p.kind][key + 1]) +
            '　' +
            (data[key] || '空') +
            ' → ' +
            value,
        )
      data[key] = value
      p.manual = p.manual?.filter((k) => k !== key)
    }
    for (const a of ops) {
      const { op, page: n, field: k, text, kind } = a
      if (op === 'theme') {
        assert(Number.isInteger(a.theme) && themes[a.theme])
        if (d.manualTheme) warnings.add('覆盖手选风格')
        d.theme = a.theme
        d.manualTheme = false
        d.pages.forEach((p) => delete p.theme)
        log('切换风格 · ' + themes[a.theme])
      } else if (op === 'finance' || op === 'analysis') {
        const group = a.group || 'main',
          gs = groups(d)
        assert(
          Object.hasOwn(gs, group),
          '无对应测算来源。请先通过财务模板创建或插入结论页。',
        )
        const s = gs[group],
          params = model(s)
        const before = finance.snapshot(s)
        if (op === 'analysis') {
          get(a.after)
          const index = before.pages.findIndex(
            (p) => p.kind === 'compare' && /售电量变化|车次、/.test(p.v[0]),
          )
          assert(index > 0)
          d.pages.splice(a.after, 0, {
            ...before.pages[index],
            link: { group, index },
          })
          log('新增敏感性分析 · 第 ' + (a.after + 1) + ' 页')
          focus = a.after
          continue
        }
        warnings.add('修改财务参数')
        assert(a.params && Object.keys(a.params).length)
        for (const [key, value] of Object.entries(a.params)) {
          if (key === 'P_name' && s.tier === 'quick') {
            assert(typeof value === 'string')
            log('项目名　' + (s.quickName || s.data.P_name) + ' → ' + value)
            s.quickName = value
            continue
          }
          assert(
            Object.hasOwn(params, key) &&
              typeof params[key] === typeof value &&
              ['string', 'number'].includes(typeof value),
            '参数无效 ' + key,
          )
          if (key === 'R_trips' && params.L_rev === 1)
            throw Error('当前使用年售电量，请调整 R_annual')
          const label =
            s.tier === 'quick'
              ? finance.quickFields.find((f) => f[0] === key)?.[1]
              : financeModel.fields.find((f) => f[0] === key)?.[3]
          log((label || key) + '　' + params[key] + ' → ' + value)
          params[key] = value
        }
        if (s.tier === 'quick') s.quickEdited = true
        else {
          s.edited = true
          if (!s.quickEdited) {
            delete s.quick
            delete s.quickName
            delete s.oralSample
          }
        }
        const next = finance.snapshot(s)
        next.headline.forEach(
          ([label, val], i) =>
            val !== before.headline[i][1] &&
            log(label + '　' + before.headline[i][1] + ' → ' + val),
        )
        let count = 0
        d.pages.forEach((p, i) => {
          if (p.link?.group !== group) return
          const old = before.pages[p.link.index],
            fresh = next.pages[p.link.index]
          assert(
            old && fresh && p.v.length === fresh.v.length,
            '测算页面结构已变更，请重新插入',
          )
          count++
          log('更新第 ' + (i + 1) + ' 页 · ' + p.v[0])
          fresh.v.forEach((v, k) => {
            if (old.v[k] !== v) overwrite(p, k, v, i + 1)
          })
          if (old.notes !== fresh.notes)
            overwrite(p, 'notes', fresh.notes, i + 1)
          p.financeLabel = fresh.financeLabel
        })
        assert(count, '没有可联动页面')
        if (d.pages.some((p) => !p.link && p.v.some((v) => numbers(v))))
          log('未绑定的手填数字保持原样，请单独复核。')
        if (next.issues.length)
          log('模型提示 · ' + next.issues.map((x) => x.k).join('、'))
      } else if (op === 'add') {
        get(a.after)
        assert(
          Object.hasOwn(layouts, kind) &&
            kind !== 'cover' &&
            Array.isArray(a.values) &&
            a.values.length === layouts[kind].length - 1,
        )
        a.values.forEach((s, i) => validate(kind, i, s))
        d.pages.splice(a.after, 0, page(kind, ...a.values))
        focus = a.after
        log('新增第 ' + (focus + 1) + ' 页 · ' + a.values[0])
      } else {
        const p = get(n)
        focus = n - 1
        if (op === 'delete') {
          assert(n > 1, '不能删除封面')
          warnings.add('删除页面')
          log('删除第 ' + n + ' 页 · ' + p.v[0])
          d.pages.splice(n - 1, 1)
        } else if (op === 'move') {
          get(a.to)
          assert(n > 1 && a.to > 1)
          d.pages.splice(a.to - 1, 0, ...d.pages.splice(n - 1, 1))
          log('第 ' + n + ' 页移到第 ' + a.to + ' 页')
          focus = a.to - 1
        } else if (op === 'layout') {
          assert(standard.includes(p.kind) && standard.includes(kind))
          if (p.manual?.includes('kind')) warnings.add('覆盖手选版式')
          p.kind = kind
          log('第 ' + n + ' 页 · ' + layouts[kind][0])
        } else if (op === 'set' || op === 'notes') {
          const notes = op === 'notes'
          if (notes) assert(typeof text === 'string' && text.length <= 3000)
          else {
            assert(Number.isInteger(k) && k >= 0 && k < p.v.length)
            validate(p.kind, k, text)
          }
          if (p.link)
            assert(
              numbers(notes ? p.notes : p.v[k]) === numbers(text),
              '财务数字请通过模型参数重算',
            )
          overwrite(p, notes ? 'notes' : k, text, n)
        } else throw Error('未知操作 ' + op)
      }
    }
    assert(changes.length, '内容没有变化')
    return {
      deck: d,
      focus: Math.min(focus, d.pages.length - 1),
      changes,
      warnings: [...warnings],
    }
  }
  function validate(kind, k, s) {
    assert(
      typeof s === 'string' &&
        s.length <= fieldMax(kind, k) &&
        (!numeric(kind, k) || validNumber(s)),
      '文字过长或数值无效，字段 ' + k,
    )
  }
  return { describe, propose }
})()
