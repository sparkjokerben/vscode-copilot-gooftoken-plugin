/** Sidebar webview HTML with a strict nonce CSP; no secrets are baked into the page. */

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function buildPanelHtml(options: { cspSource: string; iconUri: string; nonce: string }): string {
  const cspSource = escapeAttribute(options.cspSource)
  const iconUri = escapeAttribute(options.iconUri)
  const nonce = escapeAttribute(options.nonce)
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} data:; font-src ${cspSource};">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>GoofToken</title>
<style>
:root { color-scheme: light dark; }
body {
  margin: 0;
  padding: 12px;
  color: var(--vscode-foreground);
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
  line-height: 1.5;
}
.header { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
.logo { width: 34px; height: 34px; border-radius: 8px; flex: 0 0 auto; }
h1 { margin: 0; font-size: 16px; font-weight: 600; }
.subtitle { margin: 0; font-size: 11px; opacity: 0.75; }
.card {
  border: 1px solid var(--vscode-panel-border, rgba(128, 128, 128, 0.35));
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 10px;
}
.card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
h2 { margin: 0; font-size: 13px; font-weight: 600; }
.badge { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid transparent; }
.badge.ok { background: var(--vscode-testing-iconPassed, #3fb950); color: var(--vscode-editor-background, #fff); }
.badge.warn { background: var(--vscode-editorWarning-foreground, #d29922); color: var(--vscode-editor-background, #fff); }
.badge.muted { border-color: var(--vscode-panel-border, rgba(128, 128, 128, 0.45)); opacity: 0.8; }
.banner {
  margin-bottom: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid var(--vscode-inputValidation-errorBorder, #be1100);
  background: var(--vscode-inputValidation-errorBackground, rgba(190, 17, 0, 0.12));
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 12px;
}
.hidden { display: none !important; }
.line { font-size: 12px; word-break: break-word; }
.muted { opacity: 0.75; font-size: 12px; }
.small { font-size: 11px; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 8px; }
button {
  font: inherit;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 4px;
  border: 1px solid var(--vscode-button-border, transparent);
  cursor: pointer;
}
button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
button.primary:hover { background: var(--vscode-button-hoverBackground); }
button.secondary { background: var(--vscode-button-secondaryBackground); color: var(--vscode-button-secondaryForeground); }
button.secondary:hover { background: var(--vscode-button-secondaryHoverBackground); }
button.link { background: none; border: none; padding: 0; color: var(--vscode-textLink-foreground); }
button.link:hover { text-decoration: underline; }
button:disabled { opacity: 0.5; cursor: default; }
button.tiny { padding: 1px 6px; font-size: 11px; }
.hint { font-size: 12px; opacity: 0.78; margin: 4px 0; }
.code-row { display: flex; align-items: center; gap: 8px; margin: 6px 0; flex-wrap: wrap; }
code#login-code {
  font-family: var(--vscode-editor-font-family, ui-monospace, monospace);
  font-size: 19px;
  letter-spacing: 2px;
  padding: 2px 10px;
  border-radius: 6px;
  border: 1px solid var(--vscode-panel-border, rgba(128, 128, 128, 0.35));
  background: var(--vscode-textCodeBlock-background, rgba(128, 128, 128, 0.12));
}
.pending {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--vscode-panel-border, rgba(128, 128, 128, 0.35));
}
.model-group { margin-top: 8px; }
.group-title { font-size: 11px; font-weight: 600; opacity: 0.8; margin: 4px 0 2px; word-break: break-word; }
.model-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 2px 0; }
.model-check { display: flex; align-items: center; gap: 6px; flex: 1 1 150px; min-width: 0; cursor: pointer; }
.model-name { font-size: 12px; word-break: break-word; }
.model-id { font-family: var(--vscode-editor-font-family, ui-monospace, monospace); font-size: 10px; opacity: 0.65; word-break: break-all; }
.tag { font-size: 10px; padding: 0 4px; border-radius: 3px; background: var(--vscode-badge-background); color: var(--vscode-badge-foreground); }
.tag.soft { background: transparent; border: 1px solid var(--vscode-panel-border, rgba(128, 128, 128, 0.4)); }
label.field { display: flex; flex-direction: column; gap: 3px; font-size: 12px; margin-top: 8px; }
input[type="password"], input[type="text"] {
  box-sizing: border-box;
  width: 100%;
  padding: 4px 6px;
  color: var(--vscode-input-foreground);
  background: var(--vscode-input-background);
  border: 1px solid var(--vscode-input-border, transparent);
  border-radius: 4px;
  font: inherit;
  font-size: 12px;
}
details summary { cursor: pointer; font-size: 12px; font-weight: 600; }
.footer { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
.footer .muted { font-size: 11px; }
</style>
</head>
<body>
<header class="header">
  <img class="logo" src="${iconUri}" alt="">
  <div>
    <h1>若智词元</h1>
    <p class="subtitle">GoofToken 账号 · 额度 · 模型</p>
  </div>
</header>
<div id="banner" class="banner hidden" role="alert"></div>
<main>
  <section class="card">
    <div class="card-head"><h2>账号</h2><span id="auth-badge" class="badge muted">未登录</span></div>
    <div id="account-body"></div>
    <div class="row">
      <button id="login-btn" class="primary" type="button">登录 GoofToken</button>
      <button id="logout-btn" class="secondary hidden" type="button">退出登录</button>
      <button id="refresh-btn" class="secondary" type="button">刷新</button>
    </div>
    <div id="login-pending" class="pending hidden">
      <div class="hint">在浏览器中打开授权页并确认以下代码，完成后面板会自动刷新。</div>
      <div class="code-row">
        <code id="login-code"></code>
        <button id="copy-code-btn" class="secondary" type="button">复制代码</button>
      </div>
      <div class="row">
        <button id="open-auth-btn" class="primary" type="button">打开授权页</button>
        <button id="cancel-login-btn" class="secondary" type="button">取消登录</button>
      </div>
      <div id="login-expiry" class="hint"></div>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>额度</h2><span id="usage-time" class="muted"></span></div>
    <div id="usage-body"></div>
    <div class="row">
      <button id="refresh-usage-btn" class="secondary" type="button">刷新额度</button>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>模型</h2><span id="model-count" class="muted"></span></div>
    <div class="hint">勾选要出现在 Copilot Chat 模型选择器中的模型，保存后生效。</div>
    <div id="models-body"></div>
    <div class="row">
      <button id="save-models-btn" class="primary" type="button">保存模型</button>
      <button id="reload-models-btn" class="secondary" type="button">刷新目录</button>
    </div>
  </section>

  <section class="card">
    <details id="manual-key-details">
      <summary>手动 AI API Key（可选）</summary>
      <div class="hint">不登录时也可填入 GoofToken 网关的 API Key；Key 仅保存在 VS Code SecretStorage，不会写入设置或日志。</div>
      <label class="field">API Key
        <input id="manual-key-input" type="password" placeholder="sk-…" autocomplete="off" spellcheck="false" />
      </label>
      <label class="field">网关地址
        <input id="manual-gateway-input" type="text" placeholder="https://code.gooftoken.cloud" spellcheck="false" />
      </label>
      <div class="row">
        <button id="save-key-btn" class="primary" type="button">保存 Key</button>
      </div>
    </details>
  </section>

  <footer class="footer">
    <button id="settings-btn" class="link" type="button">打开设置</button>
    <span class="muted">也在 Copilot Chat 的模型选择器中选择 GoofToken 模型；stable API 不展示思考过程。</span>
  </footer>
</main>
<script nonce="${nonce}">
(function () {
  var vscode = acquireVsCodeApi();
  var current = null;
  var selected = new Set();
  var dirty = false;
  var saving = false;
  var copiedId = '';
  var copyTimer = null;

  function $(id) { return document.getElementById(id); }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function post(message) { vscode.postMessage(message); }
  function showBanner(text) {
    var banner = $('banner');
    banner.textContent = text;
    banner.classList.remove('hidden');
  }
  function updateModelCount() {
    if (!current) return;
    var total = (current.catalog || []).length;
    $('model-count').textContent = total ? ('已选 ' + selected.size + ' / ' + total) : '';
    $('save-models-btn').disabled = total === 0 || selected.size === 0;
  }
  function renderModels(state) {
    var body = $('models-body');
    clear(body);
    var options = state.catalog || [];
    $('model-count').textContent = options.length ? ('已选 ' + selected.size + ' / ' + options.length) : '';
    $('save-models-btn').disabled = options.length === 0 || selected.size === 0;
    if (!state.hasAuth) {
      body.appendChild(el('div', 'muted', '登录 GoofToken 或保存手动 Key 后加载模型目录。'));
      return;
    }
    if (!options.length) {
      body.appendChild(el('div', 'muted', '暂无模型目录：正在加载，或点击“刷新目录”。'));
      return;
    }
    var groups = new Map();
    options.forEach(function (option) {
      var key = option.baseModel || option.label;
      if (!groups.has(key)) groups.set(key, { label: option.groupLabel || key, items: [] });
      groups.get(key).items.push(option);
    });
    groups.forEach(function (group) {
      var section = el('div', 'model-group');
      section.appendChild(el('div', 'group-title', group.label));
      group.items.forEach(function (option) {
        var row = el('div', 'model-row');
        var label = el('label', 'model-check');
        var checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = selected.has(option.id);
        checkbox.addEventListener('change', function () {
          if (checkbox.checked) selected.add(option.id);
          else selected.delete(option.id);
          dirty = true;
          updateModelCount();
        });
        label.appendChild(checkbox);
        label.appendChild(el('span', 'model-name', option.label));
        if (option.isDefault) label.appendChild(el('span', 'tag', '默认'));
        if (option.imageInput) label.appendChild(el('span', 'tag soft', '图片'));
        row.appendChild(label);
        row.appendChild(el('code', 'model-id', option.id));
        var copyBtn = el('button', 'secondary tiny', copiedId === option.id ? '已复制' : '复制 ID');
        copyBtn.type = 'button';
        copyBtn.addEventListener('click', function () { post({ type: 'copyModelId', id: option.id }); });
        row.appendChild(copyBtn);
        section.appendChild(row);
      });
      body.appendChild(section);
    });
  }
  function render(state) {
    current = state;
    if (state.error) {
      $('banner').textContent = state.error;
      $('banner').classList.remove('hidden');
    } else {
      $('banner').textContent = '';
      $('banner').classList.add('hidden');
    }

    var badge = $('auth-badge');
    var isManual = state.credential && state.credential.source === 'manual';
    badge.textContent = state.loggedIn ? '已登录' : (state.hasAuth ? (isManual ? '手动 Key' : '已保存 Key') : '未登录');
    badge.className = 'badge ' + (state.loggedIn ? 'ok' : (state.hasAuth ? 'warn' : 'muted'));

    var accountBody = $('account-body');
    clear(accountBody);
    var lines = state.accountLines || [];
    if (lines.length) {
      lines.forEach(function (line) { accountBody.appendChild(el('div', 'line', line)); });
    } else {
      accountBody.appendChild(el('div', 'muted', state.hasAuth ? '已保存手动 Key，未登录 GoofToken 账号。' : '尚未登录 GoofToken。'));
    }
    if (state.credential && state.credential.gatewayBaseUrl) {
      accountBody.appendChild(el('div', 'muted small', '网关：' + state.credential.gatewayBaseUrl));
    }

    $('login-btn').classList.toggle('hidden', state.loggedIn || state.loginPending);
    var logoutBtn = $('logout-btn');
    logoutBtn.classList.toggle('hidden', !state.hasAuth);
    logoutBtn.textContent = state.loggedIn ? '退出登录' : '清除凭据';

    if (state.loginPending && state.login) {
      $('login-pending').classList.remove('hidden');
      $('login-code').textContent = state.login.userCode;
      $('login-expiry').textContent = '有效期至 ' + new Date(state.login.expiresAt).toLocaleTimeString();
    } else {
      $('login-pending').classList.add('hidden');
    }

    var usageBody = $('usage-body');
    clear(usageBody);
    if (state.usageLines && state.usageLines.length) {
      state.usageLines.forEach(function (line) { usageBody.appendChild(el('div', 'line', line)); });
      $('usage-time').textContent = state.usageObservedAt ? ('更新于 ' + new Date(state.usageObservedAt).toLocaleTimeString()) : '';
    } else {
      usageBody.appendChild(el('div', 'muted', state.hasAuth ? '暂无额度数据，点击刷新。' : '登录后可查看额度。'));
      $('usage-time').textContent = '';
    }

    if (saving) {
      saving = false;
      dirty = false;
      selected = new Set((state.selection && state.selection.ids) || []);
    } else if (!dirty && state.selection) {
      selected = new Set(state.selection.ids || []);
    }
    renderModels(state);
    var gatewayInput = $('manual-gateway-input');
    if (!gatewayInput.value && state.gatewayBaseUrl) gatewayInput.placeholder = state.gatewayBaseUrl;
  }

  $('login-btn').addEventListener('click', function () { post({ type: 'login' }); });
  $('logout-btn').addEventListener('click', function () { post({ type: 'logout' }); });
  $('refresh-btn').addEventListener('click', function () { post({ type: 'refresh' }); });
  $('refresh-usage-btn').addEventListener('click', function () { post({ type: 'refresh' }); });
  $('reload-models-btn').addEventListener('click', function () { post({ type: 'refresh' }); });
  $('open-auth-btn').addEventListener('click', function () {
    if (current && current.login) post({ type: 'openExternal', url: current.login.authorizationUrl });
  });
  $('cancel-login-btn').addEventListener('click', function () { post({ type: 'cancelLogin' }); });
  $('copy-code-btn').addEventListener('click', function () {
    if (current && current.login) post({ type: 'copyText', text: current.login.userCode });
  });
  $('save-models-btn').addEventListener('click', function () {
    if (selected.size === 0) return;
    saving = true;
    dirty = false;
    post({ type: 'saveSelection', ids: Array.from(selected) });
  });
  $('save-key-btn').addEventListener('click', function () {
    var keyInput = $('manual-key-input');
    var gatewayInput = $('manual-gateway-input');
    var key = keyInput.value.trim();
    if (!key) { showBanner('请输入 API Key。'); return; }
    var gateway = gatewayInput.value.trim();
    keyInput.value = '';
    post({ type: 'setManualKey', key: key, gateway: gateway });
  });
  $('settings-btn').addEventListener('click', function () { post({ type: 'openSettings' }); });

  window.addEventListener('message', function (event) {
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    if (message.type === 'state') { render(message.state); return; }
    if (message.type === 'copied') {
      if (typeof message.id !== 'string' || !message.id) return;
      copiedId = message.id;
      if (current) renderModels(current);
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copiedId = '';
        if (current) renderModels(current);
      }, 1500);
      return;
    }
    if (message.type === 'copiedText') {
      var btn = $('copy-code-btn');
      btn.textContent = '已复制';
      setTimeout(function () { btn.textContent = '复制代码'; }, 1500);
    }
  });

  post({ type: 'ready' });
})();
</script>
</body>
</html>`
}
