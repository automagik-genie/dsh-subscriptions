// The Omni fork's contract: the vendors it keeps, the parts it removes, and a package that
// runs no install scripts. Upstream publishes its built tree only, so these tests run
// against lib/ directly.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const KEPT = ['antigravity', 'glm', 'cursor', 'kiro', 'qwen', 'ernie', 'spark', 'jetbrains', 'perplexity', 'replit', 'cody']
const REMOVED = ['codex', 'claude', 'grok', 'kimi', 'copilot', 'ollama']
const lib = name => new URL(`../lib/${name}`, import.meta.url)
const libFiles = dir => readdirSync(lib(dir)).filter(f => f.endsWith('.js')).map(f => `${dir}${f}`)

test('every host module loads, and the browser bundle parses', async () => {
  for (const file of [...libFiles(''), ...libFiles('routes/'), ...libFiles('vendors/')]) {
    if (file === 'client.js') continue
    await assert.doesNotReject(import(lib(file)), file)
  }
  // client.js runs in the page (it reads window), so here it is only parsed.
  const { execFileSync } = await import('node:child_process')
  execFileSync(process.execPath, ['--check', new URL('../lib/client.js', import.meta.url).pathname])
})

test('only the vendors nothing else covers are built in', async () => {
  const { BUILTIN_PROVIDERS } = await import(lib('providers.js'))
  assert.deepEqual([...BUILTIN_PROVIDERS], KEPT)
  const { getVendor, isProvider } = await import(lib('vendors/index.js'))
  for (const id of KEPT) assert.ok(getVendor(id), id)
  for (const id of REMOVED) {
    assert.equal(isProvider(id), false, id)
    assert.throws(() => getVendor(id), /unknown provider/)
  }
})

test('removed vendor modules and the self-updater are gone', () => {
  for (const file of ['updater.js', 'reset-credits.js', 'native-tools.js', 'ollama.js', 'ollama-health.js', 'speed-mode.js']) {
    assert.equal(existsSync(lib(file)), false, file)
  }
  for (const id of ['codex', 'claude', 'claude-cli', 'grok', 'kimi', 'copilot', 'copilot-cli']) {
    assert.equal(existsSync(lib(`vendors/${id}.js`)), false, id)
  }
})

test('no route for updates, reset credits or device login is registered', async () => {
  const paths = []
  const ctx = {
    effect: fn => fn(),
    webServer: { register: route => { paths.push(route.path); return () => {} } },
    get: () => null,
    on: () => {},
  }
  const state = new Proxy({}, { get: (_, key) => (key === 'live' ? () => ({}) : () => {}) })
  const { registerRoutes } = await import(lib('routes.js'))
  registerRoutes(ctx, state)
  assert.ok(paths.includes('/dsh-subscriptions/config'), 'the config route still registers')
  for (const path of paths) {
    assert.doesNotMatch(String(path), /\/update$|reset-credits|oauth\/device|\/speed$/, String(path))
  }
})

test('the settings schema has no options of removed vendors', async () => {
  const { Config } = await import(lib('config-schema.js'))
  const keys = Object.keys(Config({}))
  for (const key of keys) assert.doesNotMatch(key, /^(codex|claude|grok|copilot|kimi|ollama)|^nativeTools$/, key)
  // Settings saved by an earlier version keep loading: unknown keys are not rejected.
  assert.doesNotThrow(() => Config({ codexFastMode: true, ollamaFallback: true }))
})

test('the settings page offers no update or removed-vendor controls', () => {
  const client = readFileSync(lib('client.js'), 'utf8')
  for (const marker of ['/dsh-subscriptions/update', 'reset-credits', 'oauth/device', 'codexFastMode', 'copilotMode', 'ollamaFallback']) {
    assert.equal(client.includes(marker), false, marker)
  }
})

test('the package runs no install scripts', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare', 'prepublish', 'prepack']) {
    assert.equal(pkg.scripts?.[hook], undefined, hook)
  }
  assert.equal(pkg.name, '@goodandready/dsh-subscriptions')
  assert.match(pkg.version, /-omni\.\d+$/)
})
