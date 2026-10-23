# @goodandready/dsh-subscriptions — Omni-maintained fork

This is the fork of [GooDAnDReaDY/dsh-subscriptions](https://github.com/GooDAnDReaDY/dsh-subscriptions)
that [Omni](https://github.com/automagik-dev/omni) ships. It stays close to upstream so fixes can
go back there; Omni installs it from this repository at a pinned commit, never from npm.

It bridges the AI plans you already pay for into DeepSeek Harness (DSH) as model providers, with
several accounts per vendor, rotation when one hits its limit, and a quota view.

## What this fork changes

Branch `omni`, based on upstream v0.7.21:

- **Only vendors nothing else covers.** DSH's own sign-ins already cover ChatGPT/Codex, Kimi,
  GitHub Copilot and Grok, and Omni reaches Claude through the official Claude Code CLI
  (dsh-oh-my-claude), so those vendors are removed. So is the local Ollama provider and
  fallback, which Omni connects as a regular local route.
- **No self-updater.** The update badge, button and `/dsh-subscriptions/update` route are gone:
  a version reaches people only through Omni's reviewed pins.
- **No vendor-specific extras of removed vendors**: Codex reset credits, Codex fast mode and
  verbosity, Codex/Grok image and video tools, device-code login, Copilot CLI settings.
- **No install scripts.** The package ships its built `lib/` as committed.

The package name and its cordis ids stay `@goodandready/dsh-subscriptions`, so existing installs
and accounts of the kept vendors keep working. Accounts of a removed vendor stay in the
credential store untouched; this plugin just no longer offers them.

## Vendors

| Vendor key | Subscription | Protocol |
|---|---|---|
| `antigravity` | Google Cloud Code Assist | Antigravity engine (`/v1/loadCodeAssist`, `/v1/streamGenerateContent`) |
| `glm` | Z.ai GLM Coding Plan | GLM coding endpoint (`api.z.ai`), quota monitor |
| `cursor` | Cursor | Cursor backend (`api2.cursor.sh`), billing-period usage |
| `kiro` | AWS Kiro | Kiro desktop OAuth (`app.kiro.dev`) |
| `qwen` | Alibaba Qwen (DashScope) | OpenAI-compatible endpoint, API key |
| `ernie` | Baidu ERNIE (Qianfan) | API Key + Secret Key token refresh |
| `spark` | iFlytek Spark | OpenAI-compatible Spark HTTP API |
| `jetbrains` | JetBrains AI Assistant | JetBrains AI relay (`api.jetbrains.ai`) |
| `perplexity` | Perplexity Pro | Sonar catalog (`api.perplexity.ai`) |
| `replit` | Replit Core | Replit AI API, connect-token auth |
| `cody` | Sourcegraph Cody Pro | Sourcegraph API, access-token auth |

Custom OpenAI-Responses-compatible vendors can still be declared in `customVendors`.

Everything else (account pools and rotation, cooldowns and quarantine, quota widgets, the vault,
webhooks, cross-vendor fallback among the vendors above) works as upstream documents it in its
[README](https://github.com/GooDAnDReaDY/dsh-subscriptions#readme).

## Tests

```bash
npm install
npm test
```

`npm test` loads every module and checks the vendor set, the removed routes and the absence of
install scripts. Upstream publishes its built tree only, so its own suite isn't here.

## Licence

MIT. Copyright (c) 2026 GooDAnDReaDY; the Omni changes are Copyright (c) 2026 Namastex Labs.
See `LICENSE` and `NOTICE.md`.
