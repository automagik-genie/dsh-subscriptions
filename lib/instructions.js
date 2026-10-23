export const INSTRUCTIONS = {
  cursor: {
    title: "Cursor IDE",
    stepsEn: [
      "1. Auto CLI: if Cursor is used on server, click \"📥 From CLI\" (reads from ~/.cursor/cli-config.json).",
      "2. Manual: open Cursor Settings (Connect button or link below), copy your session token or API key.",
      "3. Paste it into the input field and click \"Save token\".",
    ],
    stepsZh: [
      "1. CLI 自动导入：若服务器安装了 Cursor，点击 \"📥 从 CLI 导入\" (读取自 ~/.cursor/cli-config.json)。",
      "2. 手动导入：打开 Cursor 设置页面（点击连接或下方链接），复制 WorkOS 会话令牌或 API 密钥。",
      "3. 将其粘贴到输入框中并点击 \"保存令牌\"。",
    ],
    link: "https://cursor.com/settings",
  },
  antigravity: {
    title: "Google Antigravity / Gemini",
    stepsEn: [
      "1. Easiest way: click \"📥 From CLI\" — server already has active token in ~/.gemini/antigravity-cli/antigravity-oauth-token.",
      "2. Clicking \"📥 From CLI\" instantly loads fresh credentials.",
      "3. Manual: paste session JSON or OAuth tokens and click \"Save token\".",
      "Note: \"Connect\" button requires custom Google client_id in plugin settings; use \"📥 From CLI\" for seamless login!",
    ],
    stepsZh: [
      "1. 推荐方式：点击 \"📥 从 CLI 导入\" — 服务器已保存 ~/.gemini/antigravity-cli/antigravity-oauth-token 会话。",
      "2. 点击 \"📥 从 CLI 导入\" 可即时加载最新的凭据与 refresh_token。",
      "3. 手动输入：将会话 JSON 或 OAuth access_token/refresh_token 粘贴至输入框并保存。",
      "注：\"连接\" 按钮需要自定义 Google OAuth Client ID，推荐直接使用 \"📥 从 CLI 导入\"！",
    ],
    link: "https://antigravity.google",
  },
  glm: {
    title: "Zhipu GLM (Z.AI)",
    stepsEn: [
      "1. Open Zhipu BigModel API Keys center (link below or click Connect).",
      "2. Copy your GLM API Key.",
      "3. Paste it into the input field and click \"Save token\".",
      "4. Or click \"📥 From CLI\" if ZCode CLI is installed (~/.zcode).",
    ],
    stepsZh: [
      "1. 打开智谱 AI 开放平台（点击下方链接或点击连接）。",
      "2. 复制您的 GLM API 密钥。",
      "3. 粘贴到输入框中并点击 \"保存令牌\"。",
      "4. 若已安装 ZCode CLI (~/.zcode)，点击 \"📥 从 CLI 导入\" 即可自动导入。",
    ],
    link: "https://bigmodel.cn/usercenter/proj-mgmt/apikeys",
  },
  kiro: {
    title: "AWS Kiro",
    stepsEn: [
      "1. Click \"📥 From CLI\" to import from ~/.kiro/credentials.json.",
      "2. Or paste KIRO_API_KEY and click \"Save token\".",
    ],
    stepsZh: [
      "1. 点击 \"📥 从 CLI 导入\" 从 ~/.kiro/credentials.json 或 ~/.aws/sso 导入凭据。",
      "2. 或直接粘贴 KIRO_API_KEY 并点击 \"保存令牌\"。",
    ],
    link: "https://aws.amazon.com",
  },
}
