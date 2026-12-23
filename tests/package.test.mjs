import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { apply } from '../index.js'
const pkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url)),
)
test('编辑器清单和编辑器静态文件', async (t) => {
  for (const path of [
    pkg.exports['.'],
    pkg.exports['./client'],
    pkg.exports['./icon'],
    pkg.dsh.bundle.patch,
  ])
    assert.ok(existsSync(new URL('../' + path, import.meta.url)), path)
  const tools = new Map()
  let route
  apply(
    {
      effect: (fn) => fn(),
      tools: { register: (tool) => tools.set(tool.name, tool) },
      webServer: {
        register: (entry) => {
          route = entry
        },
      },
    },
    {},
  )
  assert.deepEqual(
    [...tools.keys()],
    ['ai_ppt_read', 'ai_ppt_edit', 'ai_ppt_reply'],
  )
  assert.equal(route.auth, 'required')
  const server = createServer((req, res) =>
    route.handler(
      req,
      res,
      req.headers.host === 'ppt.example.test' &&
        !req.headers['x-test-anonymous']
        ? { id: 'owner' }
        : undefined,
    ),
  )
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const base =
    'http://127.0.0.1:' + server.address().port + route.path + '/solar/'
  const html = await (await fetch(base + 'index.html')).text()
  assert.ok(html.includes('bridge.js'))
  assert.ok(html.includes('layouts.js'))
  assert.ok(html.includes('convert.js'))
  assert.ok(html.includes('investment-tool.css'))
  assert.ok(html.includes('investment-tool.js'))
  assert.ok(html.includes('quick-tool.css'))
  assert.ok(html.includes('quick-tool.js'))
  assert.ok(html.includes('payback-tool.css'))
  assert.ok(html.includes('payback-tool.js'))
  assert.ok(html.includes('workbench.js'))
  assert.ok(html.includes('workbench.css'))
  assert.ok(html.includes('user-fixed-templates.js'))
  assert.ok(html.includes('id="tools"'))
  assert.ok(!html.includes('site.js'))
  assert.match(tools.get('ai_ppt_edit').description, /kind="bullets"/)
  assert.match(tools.get('ai_ppt_edit').description, /最多 300 字/)
  assert.match(tools.get('ai_ppt_edit').description, /kind="original"/)
  assert.match(tools.get('ai_ppt_edit').description, /原位改字/)
  for (const [, name] of html.matchAll(
    /(?:href|src)="([\w.-]+\.(?:js|css)(?:\?[^"]*)?)"/g,
  )) {
    const res = await fetch(base + name)
    assert.ok(res.ok, name)
    assert.ok((await res.arrayBuffer()).byteLength > 0, name)
  }
  const standalone = await fetch(base + 'payback-calculator.html')
  assert.ok(standalone.ok)
  assert.match(
    standalone.headers.get('content-security-policy') || '',
    /script-src 'self' 'sha256-[^']+'/,
  )
  const standaloneHtml = await standalone.text()
  assert.match(standaloneHtml, /id="payback-core"/)
  assert.match(standaloneHtml, /id="payback-ui"/)
  for (const f of ['settings.json', 'host.mjs', 'package.json'])
    assert.ok(!(await fetch(base + f)).ok)
  assert.equal(
    (
      await fetch(base + 'sync', {
        method: 'POST',
        headers: { Origin: 'https://example.org' },
      })
    ).status,
    403,
  )
  const remote = await new Promise((resolve, reject) => {
    const req = request(
      base + 'index.html',
      {
        headers: {
          Host: 'ppt.example.test',
          Origin: 'https://ppt.example.test',
          'X-Forwarded-For': '203.0.113.8',
          'Sec-Fetch-Site': 'same-origin',
        },
      },
      (res) => {
        const chunks = []
        res.on('data', (chunk) => chunks.push(chunk))
        res.on('end', () =>
          resolve({
            status: res.statusCode,
            body: Buffer.concat(chunks).toString('utf8'),
          }),
        )
      },
    )
    req.on('error', reject)
    req.end()
  })
  assert.equal(remote.status, 200)
  assert.ok(remote.body.includes('bridge.js'))
  for (const headers of [
    {
      Host: 'ppt.example.test',
      Origin: 'https://evil.example',
    },
    {
      Host: 'ppt.example.test',
      'Sec-Fetch-Site': 'cross-site',
    },
    {
      Host: 'ppt.example.test',
      Origin: 'https://ppt.example.test',
      'X-Test-Anonymous': '1',
    },
  ]) {
    const blocked = await new Promise((resolve, reject) => {
      const req = request(base + 'index.html', { headers }, (res) => {
        res.resume()
        res.on('end', () => resolve(res.statusCode))
      })
      req.on('error', reject)
      req.end()
    })
    assert.equal(blocked, 403)
  }
  const noDeck = await tools
    .get('ai_ppt_read')
    .execute({}, { agent: { session: { id: 'isolated' } } })
  assert.match(noDeck, /未执行/)
})
