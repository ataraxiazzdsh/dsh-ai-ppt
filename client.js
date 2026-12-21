window.__ModuleLoader__.load({
  id: 'dsh-ai-ppt',
  factory(require) {
    const React = require('react'),
      h = React.createElement
    const id = 'dsh-ai-ppt'
    const icon = (size) =>
      h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.8,
        },
        h('rect', { x: 2, y: 3, width: 20, height: 14, rx: 2 }),
        h('path', { d: 'M12 17v4M7 21h10M6 13l4-5 4 4 4-6' }),
      )
    return {
      inject: ['slots'],
      apply(ctx) {
        let open,
          chosen = ''
        function Panel({ api }) {
          const ref = React.useRef(null)
          const [rows, setRows] = React.useState([])
          const [session, select] = React.useState(chosen)
          const target = rows.some((r) => r.id === session)
            ? session
            : rows[0]?.id || ''
          React.useEffect(() => {
            function update() {
              const data = api.sessions.list.getSnapshot()
              setRows(
                (data.ids || Object.keys(data.byId || {}))
                  .map((id) => ({ ...data.byId[id], id }))
                  .filter((r) => r.origin !== 'subagent'),
              )
            }
            function focus() {
              select(chosen)
            }
            update()
            const off = api.sessions.list.subscribe?.(update)
            window.addEventListener('ai-ppt-select', focus)
            return () => {
              off?.()
              window.removeEventListener('ai-ppt-select', focus)
            }
          }, [api])
          const sync = () =>
            ref.current?.contentWindow?.postMessage(
              { solar: 'target', sessionId: target, active: true },
              location.origin,
            )
          React.useEffect(() => {
            async function receive(e) {
              if (
                e.origin !== location.origin ||
                e.source !== ref.current?.contentWindow
              )
                return
              const m = e.data
              if (m?.solar === 'ready') return sync()
              if (
                m?.solar !== 'prompt' ||
                !target ||
                m.sessionId !== target ||
                typeof m.text !== 'string'
              )
                return
              try {
                const binding = api.sessions.binding(target)
                const result = await binding.session.prompt(
                  [{ type: 'text', text: m.text }],
                  'queue',
                )
                if (result?.ok === false) throw Error()
              } catch {
                e.source.postMessage(
                  { solar: 'failed', request: m.request },
                  location.origin,
                )
              }
            }
            window.addEventListener('message', receive)
            sync()
            return () => window.removeEventListener('message', receive)
          }, [target, api])
          return h(
            'div',
            {
              style: {
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
              },
            },
            h(
              'label',
              {
                style: {
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: '10px 14px',
                  fontSize: 13,
                },
              },
              'AI PPT · 目标对话',
              h(
                'select',
                {
                  value: target,
                  onChange: (e) => select(e.target.value),
                  style: { minWidth: 0, flex: 1, padding: 6, borderRadius: 6 },
                },
                rows.length
                  ? rows.map((r) =>
                      h(
                        'option',
                        { key: r.id, value: r.id },
                        r.title || r.displayTitle || '未命名对话',
                      ),
                    )
                  : h('option', null, '先打开一个对话'),
              ),
            ),
            h('iframe', {
              ref,
              title: 'AI PPT',
              onLoad: sync,
              src: 'dsh-ai-ppt/solar/index.html?workspace=personal',
              style: { width: '100%', border: 0, minHeight: 0, flex: 1 },
            }),
          )
        }
        function Entry({ sessionId }) {
          return h(
            'button',
            {
              type: 'button',
              title: '打开 AI PPT',
              style: {
                display: 'inline-flex',
                gap: 5,
                alignItems: 'center',
                background: 'transparent',
                color: 'inherit',
                border: 0,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              },
              onClick: () => {
                chosen = sessionId || ''
                window.dispatchEvent(new Event('ai-ppt-select'))
                open?.(chosen)
              },
            },
            icon(16),
            'AI PPT',
          )
        }
        ctx.effect(
          () =>
            ctx.slots.inject('conversation.input.right', () =>
              ctx.slots.register(
                {
                  name: 'conversation.input.right',
                  id,
                  order: 21,
                  inject: (sessionId) => ({ sessionId }),
                },
                Entry,
              ),
            ),
          'AI PPT 入口',
        )
        ctx.effect(
          () =>
            ctx.inject(
              ['sidebarRightTabs', 'sidebarRight', 'sessions'],
              (api) => {
                const better = api.get?.('betterSidebar')
                const component = () => h(Panel, { api })
                const title = () => 'AI PPT'
                if (better?.registerTab) {
                  open = (s) =>
                    better.openTab(
                      { type: id },
                      s ? { sessionId: s } : undefined,
                    )
                  return better.registerTab({
                    id,
                    title,
                    description: () => '制作演示与投资测算',
                    icon,
                    order: 21,
                    single: true,
                    component,
                  })
                }
                open = () =>
                  api.sidebarRight.openTab(id, { revealIfOpened: true })
                const dispose = api.sidebarRightTabs.register({
                  id,
                  kind: id,
                  title,
                  guide: [
                    {
                      id,
                      title: 'AI PPT',
                      description: '制作演示与投资测算',
                      order: 21,
                    },
                  ],
                  keepMounted: true,
                })
                const remove = api.slots.inject('sidebar.right.pane.tab', () =>
                  api.slots.register(
                    { name: 'sidebar.right.pane.tab', key: id },
                    component,
                  ),
                )
                return () => {
                  remove?.()
                  dispose?.()
                }
              },
            ),
          'AI PPT 侧栏',
        )
      },
    }
  },
})
