import { normalizeSlots, vendorConfig } from '../accounts.js'
import { escapeHtml, isTrustedSettingsRequest, queryOf, readBody, safeJsonHandler, writeHtml, writeJson } from '../http.js'
import { startLoopback } from '../loopback.js'
import { parseCallbackInput, requestOrigin } from '../oauth.js'
import { createPkce } from '../pkce.js'
import { displayName, isProvider, oauthRef } from '../refs.js'
import { getVendor } from '../vendors/index.js'
import { getHeadlessAuthInfo, handleHeadlessRedirect } from '../headless-auth.js'
import { syncVaultPush } from '../vault-sync.js'

export function registerOauthRoutes(ctx, state) {
  const {
    live,
    accountsView,
    syncAdapter,
    store,
    redirectFor,
    OK_HTML,
    refreshModels,
    pending,
    completeOAuth,
    fetchForRef,
    sweepPending,
    pmL,
  } = state


  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-subscriptions/oauth/start',
    handler: safeJsonHandler(async (req, res) => {
      if (req.method !== 'GET') {
        writeJson(res, 405, { ok: false, error: { code: 'method', message: 'GET only' } })
        return
      }
      if (!isTrustedSettingsRequest(req, ctx)) {
        writeJson(res, 403, { ok: false, error: { code: 'forbidden', message: 'same-origin only' } })
        return
      }
      const q = queryOf(req)
      const provider = q.get('provider') || ''
      const index = Number(q.get('index') || '1')
      if (!isProvider(provider)) {
        writeJson(res, 400, { ok: false, error: { code: 'provider', message: 'unknown provider' } })
        return
      }
      const origin = requestOrigin(req)
      const redirectUri = redirectFor(provider, `${provider}:${index}`, origin)
      sweepPending(Date.now())
      const pkce = await createPkce()
      pending.set(pkce.state, {
        provider,
        index,
        verifier: pkce.verifier,
        challenge: pkce.challenge,
        state: pkce.state,
        redirectUri,
        createdAt: Date.now(),
      })
      const cfg = { ...vendorConfig(provider, live()), redirectUri }
      let url
      try {
        url = getVendor(provider).authorizeUrl(cfg, pkce)
      } catch (err) {
        pending.delete(pkce.state)
        writeJson(res, 400, {
          ok: false,
          error: {
            code: 'missing_client_id',
            message: err.message || 'OAuth authorization configuration error',
          },
        })
        return
      }
      // #89: if redirect_uri is loopback - start a temporary catch server.
      let autoCatch = false
      if (live().autoLoopback) {
        try {
          const cb = new URL(redirectUri)
          if (cb.hostname === 'localhost' || cb.hostname === '127.0.0.1') {
            autoCatch = true
            startLoopback({
              redirectUri,
              onCode: async (params) => {
                const code = params.get('code') || ''
                const state = params.get('state') || ''
                if (!code) throw new Error('no code')
                await completeOAuth({ provider, index, code, state })
                return OK_HTML
              },
            }).catch(() => {})
          }
        } catch { autoCatch = false }
      }
      const host = (req.headers && req.headers.host) || ''
      const user = process.env.USER || process.env.USERNAME || 'user'
      const headless = getHeadlessAuthInfo({ provider, redirectUri, authUrl: url, host, user })
      writeJson(res, 200, { ok: true, url, state: pkce.state, redirectUri, autoCatch, headless })
    }),
  }), 'dsh-subscriptions: /oauth/start')


  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-subscriptions/oauth/callback',
    handler: async (req, res) => {
      if (req.method !== 'GET') {
        writeJson(res, 405, { ok: false, error: { code: 'method', message: 'GET only' } })
        return
      }
      const secFetchMode = String((req.headers && req.headers['sec-fetch-mode']) || '').toLowerCase()
      const isNavigation = secFetchMode === 'navigate'
      if (!isNavigation && !isTrustedSettingsRequest(req, ctx)) {
        writeHtml(res, 403, '<!doctype html><meta charset="utf-8"><title>Subscriptions</title><p>Forbidden: untrusted OAuth callback request.</p>')
        return
      }
      const q = queryOf(req)
      const code = q.get('code') || ''
      const state = q.get('state') || ''
      const row = pending.get(state)
      if (!code || !row) {
        writeHtml(res, 400, '<!doctype html><meta charset="utf-8"><title>Subscriptions</title><p>Login session missing. Return to Settings and paste the redirected URL.</p>')
        return
      }
      try {
        await completeOAuth({ provider: row.provider, index: row.index, code, state })
        writeHtml(res, 200, '<!doctype html><meta charset="utf-8"><title>Subscriptions</title><p>Signed in. You can close this tab and return to Settings.</p>')
      } catch (e) {
        writeHtml(res, 400, `<!doctype html><meta charset="utf-8"><title>Subscriptions</title><p>${escapeHtml(String(e && e.message || e))}</p>`)
      }
    },
  }), 'dsh-subscriptions: /oauth/callback')


  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-subscriptions/oauth/complete',
    handler: safeJsonHandler(async (req, res) => {
      if (req.method !== 'POST') {
        writeJson(res, 405, { ok: false, error: { code: 'method', message: 'POST only' } })
        return
      }
      if (!isTrustedSettingsRequest(req, ctx)) {
        writeJson(res, 403, { ok: false, error: { code: 'forbidden', message: 'same-origin only' } })
        return
      }
      let payload
      try { payload = JSON.parse((await readBody(req, 16 * 1024)).toString('utf8') || '{}') } catch {
        writeJson(res, 400, { ok: false, error: { code: 'json', message: 'invalid json' } })
        return
      }
      const parsed = parseCallbackInput(payload.url || payload.code || '')
      const provider = payload.provider
      const index = payload.index
      const code = parsed.code
      const state = parsed.state || payload.state || ''
      if (!code) {
        writeJson(res, 400, { ok: false, error: { code: 'code', message: 'paste the redirected URL or the code' } })
        return
      }
      try {
        const result = await completeOAuth({ provider, index, code, state })
        writeJson(res, 200, { ok: true, ...result, accounts: await accountsView() })
      } catch (e) {
        writeJson(res, 400, { ok: false, error: { code: 'oauth', message: String(e && e.message || e) } })
      }
    }),
  }), 'dsh-subscriptions: /oauth/complete')

  // #557: Headless auth info helper endpoint
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-subscriptions/oauth/headless-info',
    handler: safeJsonHandler(async (req, res) => {
      if (req.method !== 'GET') {
        writeJson(res, 405, { ok: false, error: { code: 'method', message: 'GET only' } })
        return
      }
      if (!isTrustedSettingsRequest(req, ctx)) {
        writeJson(res, 403, { ok: false, error: { code: 'forbidden', message: 'same-origin or loopback only' } })
        return
      }
      const q = queryOf(req)
      const provider = q.get('provider') || ''
      const redirectUri = q.get('redirectUri') || ''
      const authUrl = q.get('authUrl') || ''
      for (const [name, value] of [['redirectUri', redirectUri], ['authUrl', authUrl]]) {
        if (!value) continue
        try {
          const parsed = new URL(value)
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            writeJson(res, 400, { ok: false, error: { code: 'url', message: name + ' must use http(s)' } })
            return
          }
        } catch {
          writeJson(res, 400, { ok: false, error: { code: 'url', message: name + ' is invalid' } })
          return
        }
      }
      const host = (req.headers && req.headers.host) || ''
      const user = process.env.USER || process.env.USERNAME || 'user'
      const info = getHeadlessAuthInfo({ provider, redirectUri, authUrl, host, user })
      writeJson(res, 200, { ok: true, ...info })
    }),
  }), 'dsh-subscriptions: /oauth/headless-info')

  // #557: Headless re-auth callback redirector
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/dsh-subscriptions/oauth/headless-redirect',
    handler: (req, res) => {
      if (!isTrustedSettingsRequest(req, ctx)) {
        res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end('<!doctype html><meta charset="utf-8"><p>Forbidden: same-origin or loopback requests only.</p>')
        return
      }
      return handleHeadlessRedirect(req, res, { pending, completeOAuth, accountsView })
    },
  }), 'dsh-subscriptions: /oauth/headless-redirect')
}
