# GoofToken for GitHub Copilot

VS Code + GitHub Copilot Chat 的 GoofToken 扩展：在侧栏查看账号与额度、管理模型目录与手动 Key，并把 GoofToken 模型接入 Copilot Chat 的模型选择器，同时提供一个 `gooftoken_web_search` 工具。

本扩展只做账号、额度、模型与网页搜索；**不包含**远控、E2EE 或中继隧道。

## 功能

- **账号**：RFC 8628 设备授权登录，显示名称、邮箱、档位与 Key 来源；支持退出登录。
- **额度**：订阅档位、周/月窗口、5 小时额度、按量余额与消费摘要；状态栏显示单行额度，点击打开面板。
- **模型**：登录后自动签发/复用 GoofToken AI API Key，从网关 `/v1/models` 加载目录；在面板中按模型勾选要在 Copilot Chat 中出现的档位并保存，默认选中推荐档位（每个 base model 的档位 2 / 首个可用档位）。面板可复制调用 ID。
- **手动 Key**：不登录时也可填写 GoofToken 网关的 API Key 与网关地址；Key 仅保存在 VS Code `SecretStorage`。
- **聊天模型提供方**：注册 `gooftoken` vendor 的 `LanguageModelChatProvider`，把 Copilot Chat 请求转换为 OpenAI Chat Completions 转发到 GoofToken 网关，支持流式文本、工具调用、图片输入和取消。
- **网页搜索**：注册 `gooftoken_web_search({ query })` 工具，调用 GoofToken 网关网页搜索并返回摘要与链接；使用 Copilot 内置模型时同样可用。

## 环境要求

- VS Code `1.104.0` 或更高版本（需要 stable 的 `vscode.lm.registerLanguageModelChatProvider` API）
- 安装 GitHub Copilot Chat 扩展
- 可访问 `https://www.gooftoken.cloud`（OIDC 登录/账号）与 `https://code.gooftoken.cloud`（模型、额度、搜索网关）

## 安装 VSIX

公开仓 `https://github.com/sparkjokerben/vscode-copilot-gooftoken-plugin` 的 GitHub Release 附带 `*.vsix` 资产，同时发布 npm 包 `vscode-copilot-gooftoken-plugin`；可直接下载 Release 中的 VSIX 安装，或按下面步骤本地构建。

本地构建并打包（需要 `@vscode/vsce`，可用 `npm i -g @vscode/vsce` 或 `npx @vscode/vsce`）：

```sh
pnpm --filter vscode-copilot-gooftoken-plugin run build
cd packages/vscode-copilot-gooftoken-plugin
vsce package --no-dependencies
code --install-extension vscode-copilot-gooftoken-plugin-0.1.0.vsix
```

也可以在 VS Code 中执行 “Extensions: Install from VSIX...” 选择生成的 `.vsix`。

## 使用

1. 点击活动栏的 GoofToken 图标，打开「若智词元」面板。
2. 点击「登录 GoofToken」，在自动打开的浏览器授权页确认面板中显示的短码；登录完成后会自动签发或复用 AI API Key，并加载额度与模型目录。也可在命令面板执行 `GoofToken: 登录`。
3. 在「模型」卡片中勾选需要的模型档位并点击「保存模型」。保存后 Copilot Chat 的模型选择器会出现对应模型。
4. 打开 Copilot Chat，在模型选择器中选择 GoofToken 提供的模型即可对话；需要工具时 Copilot 会请求调用 `gooftoken_web_search`。
5. 若服务端未启用一键配置，可在面板的「手动 AI API Key（可选）」中填入 Key，或执行 `GoofToken: 设置手动 API Key`。
6. 「打开设置」会定位到 GoofToken 扩展设置。

### 命令

| 命令 | 说明 |
| --- | --- |
| `GoofToken: 登录` | 设备授权登录，完成后自动签发 Key 并刷新 |
| `GoofToken: 退出登录` | 吊销并清除登录凭据、Key、模型选择与额度缓存 |
| `GoofToken: 刷新账号、额度与模型目录` | 强制刷新当前配置 |
| `GoofToken: 设置手动 API Key` | 通过密码输入框保存手动 Key |
| `GoofToken: 打开面板` | 聚焦侧栏面板 |
| `GoofToken: 打开设置` | 打开扩展设置 |

### 设置

| 设置 | 默认 | 说明 |
| --- | --- | --- |
| `gooftoken.statusBar.enabled` | `true` | 在状态栏显示额度摘要 |
| `gooftoken.searchResultLimit` | `5` | 网页搜索返回条数（1–20） |

## BYOK、网络与远端说明

- **BYOK**：扩展使用你 GoofToken 账号自动签发的专用 API Key，或你手动填写的 GoofToken 网关 Key，以 `Authorization: Bearer <key>` 调用 `https://code.gooftoken.cloud/v1/chat/completions`、`/v1/models`、`/v1/usage` 与搜索接口（搜索内部使用网关的 `gt-search` 模型）。
- **登录**：默认 OIDC `client_id` 为 `vscode-copilot-gooftoken-plugin`（provision 使用同名 AI API Key），可用 `GOOFTOKEN_CLIENT_ID` 覆盖；OIDC 设备授权与账号信息请求发往 `https://www.gooftoken.cloud`。登录 grant、待确认设备码、API Key 存入 VS Code `SecretStorage`，账号资料、模型选择与额度缓存存入扩展 `globalState`。Key 不会写入设置文件或日志（日志会脱敏 `sk-` 与 Bearer 文本）。
- **网络**：需要允许访问上述两个域名；代理、企业 TLS 拦截等由 VS Code 全局代理设置与系统网络环境决定。
- **远端（Remote-SSH / WSL / Dev Containers）**：扩展运行在远端扩展宿主时，登录状态、SecretStorage 与网络请求都在远端；请在远端窗口安装同一 VSIX（或安装到远程扩展），远端需能访问 GoofToken 域名。请不要把本扩展当作远控通道；它不提供任何远程控制、端到端加密或隧道能力。
- **卸载/退出**：退出登录会尽力吊销 grant 并清空本地状态；卸载扩展前建议先退出登录以清除 `SecretStorage` 中的凭据。

## 限制

- **没有思考过程**：VS Code stable API 没有 thinking part，网关返回的 `reasoning_content` / `reasoning` 会被丢弃，不会显示在 Copilot Chat 中；也不会向模型发送推理档位参数。
- **仅 OpenAI Chat Completions**：所有模型统一通过网关的 `/v1/chat/completions` 转发，由网关完成跨协议转换；不提供各厂商原生协议的高级参数。
- **Token 计数为本地粗估**：`provideTokenCount` 按 CJK 字符约 1 token、其他字符约 4 字符 1 token 估算并加少量消息开销，不调用网关 tokenizer。
- **工具调用一次性输出**：流式返回的工具调用会等参数聚合完成后再作为一个 `LanguageModelToolCallPart` 上报；参数不是合法 JSON 时以 `{ raw }` 兜底。
- **图片输入**：仅当目录声明模型支持图片输入（`modalities.input` 或 `capabilities`）且请求包含 `LanguageModelDataPart` 图片时，转换为 data URL 的 `image_url`；非图片数据块会被忽略。
- **选择与目录**：模型列表来自网关 `/v1/models`，按 base model + 档位展示；目录无上下文窗口元数据时使用 200k 输入 / 64k 输出的保守默认值。退出登录会同时清空模型选择。
- **图片生成模型**：如目录返回 `gpt-image-*` 等图片模型，会标记为不支持工具调用；聊天效果取决于网关是否支持。

## 开发验证

```sh
pnpm --filter vscode-copilot-gooftoken-plugin run typecheck
pnpm --filter vscode-copilot-gooftoken-plugin run test
pnpm --filter vscode-copilot-gooftoken-plugin run lint
pnpm --filter vscode-copilot-gooftoken-plugin run build
```

构建产物为 `dist/extension.cjs`（esbuild 打包，`vscode` 保持 external，共享核心 `packages/gooftoken-harness-core` 一并打入）。单元测试不依赖 VS Code 运行时，覆盖消息/工具调用转换、CJK token 估算、模型映射与选择、SSE 解析、状态存储与面板状态。已在 VS Code 1.150（Linux）用本地 mock 验证扩展激活、命令、webview 面板、状态栏、LM provider、搜索工具与 SecretStorage 重启恢复；无桌面 keyring 的 headless 环境需加 `--password-store=basic`。

## 许可

Apache-2.0
