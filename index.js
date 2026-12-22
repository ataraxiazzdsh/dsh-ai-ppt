import { installSlides } from './solar/host.mjs'
import { mkdir, readdir, lstat, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { spawn } from 'node:child_process'
export const name = 'dsh-ai-ppt'
export const inject = ['webServer', 'tools']
export function apply(ctx, config = {}) {
  const root = resolve(config.workspaceDir || join(homedir(), 'AI PPT'))
  const channel = '/dsh-ai-ppt'
  const setup = async () => {
    await mkdir(root, { recursive: true })
    return { workspaceDir: root }
  }
  const slides = installSlides(ctx, setup)
  async function locate(module, path = '') {
    await setup()
    if (!['ppt', 'excel'].includes(module)) throw Error('未知目录')
    let dir = join(root, module === 'ppt' ? '演示文稿' : '测算表')
    await mkdir(dir, { recursive: true })
    if (!(await lstat(dir)).isDirectory()) throw Error('无效目录')
    for (const part of path ? path.split('/') : []) {
      if (!part || /[\\:\0]/.test(part) || /[. ]$/.test(part))
        throw Error('路径无效')
      dir = join(dir, part)
      if ((await lstat(dir)).isSymbolicLink()) throw Error('不支持链接')
    }
    return dir
  }
  ctx.effect(
    () =>
      ctx.webServer.register({
        kind: 'prefix',
        path: channel,
        auth: 'required',
        async handler(req, res, peer) {
          const json = (data, status = 200) => {
            res.writeHead(status, {
              'content-type': 'application/json;charset=utf-8',
            })
            res.end(JSON.stringify(data))
          }
          try {
            const host = req.headers.host
            // Personal Web deployments may arrive through a reverse proxy
            // with a public Host. Only trust that path after DSH has admitted
            // an authenticated peer. Requests reaching this handler without
            // one still have to satisfy the original loopback fence.
            const local =
              ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
                req.socket.remoteAddress,
              ) &&
              /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host || '') &&
              !req.headers['x-forwarded-for']
            if (
              !host ||
              !(peer || local) ||
              req.headers['sec-fetch-site'] === 'cross-site' ||
              (req.headers.origin && new URL(req.headers.origin).host !== host)
            )
              return json({}, 403)
            const url = new URL(req.url, 'http://' + host)
            const action = url.pathname.slice(channel.length + 1)
            if (action.startsWith('solar/'))
              return await slides(req, res, url, action.slice(6))
            if (action === 'raw' && req.method === 'GET') {
              const file = await locate(
                url.searchParams.get('module'),
                url.searchParams.get('path'),
              )
              if (
                !/\.(pptx|xlsx)$/i.test(file) ||
                (await lstat(file)).size > 52428800
              )
                throw Error('不支持的文件')
              res.writeHead(200, {
                'Content-Type': 'application/octet-stream',
                'X-Content-Type-Options': 'nosniff',
              })
              res.end(await readFile(file))
              return
            }
            if (req.method !== 'POST' || req.headers['x-ai-ppt'] !== '1')
              return json({}, 403)
            let body = ''
            req.setEncoding('utf8')
            for await (const chunk of req) {
              body += chunk
              if (body.length > 4096) throw Error('参数过长')
            }
            const { module, path } = JSON.parse(body)
            const dir = await locate(module, path)
            if (
              action === 'file.reveal' &&
              /\.pptx$/i.test(dir) &&
              process.platform === 'win32'
            ) {
              const child = spawn('explorer.exe', ['/select,' + dir], {
                stdio: 'ignore',
                detached: true,
              })
              child.on('error', () => {})
              child.unref()
              return json({ ok: true })
            }
            if (action !== 'tree.list') return json({}, 404)
            const folders = [],
              files = []
            for (const item of await readdir(dir, { withFileTypes: true })) {
              const { name } = item
              if (
                name.startsWith('.') ||
                name.startsWith('~$') ||
                item.isSymbolicLink()
              )
                continue
              const relPath = path ? path + '/' + name : name
              if (item.isDirectory())
                folders.push({ name, relPath, isDir: true })
              else if (
                item.isFile() &&
                /(\.pptx|\.xlsx|^draft\.json)$/i.test(name)
              )
                files.push({
                  name,
                  relPath,
                  size: (await lstat(join(dir, name))).size,
                })
            }
            json({ value: { folders, files } })
          } catch (e) {
            if (!res.headersSent) json({ error: e.message }, 400)
            else res.end()
          }
        },
      }),
    'AI PPT',
  )
}
