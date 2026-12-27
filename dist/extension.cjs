"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../gooftoken-harness-core/src/constants.ts
function clientIdForHarness(harness) {
  const key = harness.trim();
  if (!key) return HARNESS_CLIENT_IDS.dsh;
  if (Object.prototype.hasOwnProperty.call(HARNESS_CLIENT_IDS, key)) {
    return HARNESS_CLIENT_IDS[key];
  }
  return `${key}-gooftoken-plugin`;
}
var GOOFTOKEN_ISSUER, GOOFTOKEN_GATEWAY, GOOFTOKEN_SEARCH_MODEL, GOOFTOKEN_API_KEY_NAME, HARNESS_CLIENT_IDS, DEVICE_AUTHORIZATION_PATH, TOKEN_PATH, REVOKE_PATH, USERINFO_PATH, PROVISION_PATH, DEFAULT_SCOPES, DEFAULT_INTERVAL_SECONDS, DEFAULT_EXPIRES_IN_SECONDS, DEFAULT_REQUEST_TIMEOUT_MS, USAGE_URL_TTL_MS, USAGE_SNAPSHOT_TTL_MS, MODELS_TTL_MS;
var init_constants = __esm({
  "../gooftoken-harness-core/src/constants.ts"() {
    "use strict";
    GOOFTOKEN_ISSUER = "https://www.gooftoken.cloud";
    GOOFTOKEN_GATEWAY = "https://code.gooftoken.cloud";
    GOOFTOKEN_SEARCH_MODEL = "gt-search";
    GOOFTOKEN_API_KEY_NAME = "dsh-gooftoken-plugin";
    HARNESS_CLIENT_IDS = {
      dsh: "dsh-gooftoken-plugin",
      opencode: "opencode-gooftoken-plugin",
      hermes: "hermes-gooftoken-plugin",
      openclaw: "openclaw-gooftoken-plugin",
      "openclaw-gooftoken-plugin": "openclaw-gooftoken-plugin",
      "vscode-copilot": "vscode-copilot-gooftoken-plugin",
      cursor: "cursor-gooftoken-plugin"
    };
    DEVICE_AUTHORIZATION_PATH = "/oidc/oauth2/device_authorization";
    TOKEN_PATH = "/oidc/oauth2/token";
    REVOKE_PATH = "/oidc/oauth2/revoke";
    USERINFO_PATH = "/oidc/oauth2/userinfo";
    PROVISION_PATH = "/api/v1/dsh/account/provision";
    DEFAULT_SCOPES = ["openid", "profile", "email", "offline_access"];
    DEFAULT_INTERVAL_SECONDS = 5;
    DEFAULT_EXPIRES_IN_SECONDS = 600;
    DEFAULT_REQUEST_TIMEOUT_MS = 15e3;
    USAGE_URL_TTL_MS = 5 * 6e4;
    USAGE_SNAPSHOT_TTL_MS = 3e4;
    MODELS_TTL_MS = 5 * 6e4;
  }
});

// ../gooftoken-harness-core/src/errors.ts
function messageOf(value) {
  return value instanceof Error ? value.message : String(value);
}
var GoofTokenError;
var init_errors = __esm({
  "../gooftoken-harness-core/src/errors.ts"() {
    "use strict";
    GoofTokenError = class extends Error {
      code;
      status;
      /** OAuth/OIDC protocol error code such as `authorization_pending` or `invalid_grant`. */
      oauthError;
      constructor(code, message, options = {}) {
        super(message, options.cause === void 0 ? void 0 : { cause: options.cause });
        this.name = "GoofTokenError";
        this.code = code;
        this.status = options.status;
        this.oauthError = options.oauthError;
      }
    };
  }
});

// ../gooftoken-harness-core/src/models.ts
function isDict5(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString5(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function readNumber2(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function readPositiveInt2(value) {
  const number = readNumber2(value);
  return number !== void 0 && Number.isInteger(number) && number > 0 ? number : void 0;
}
async function fetchGatewayModels(gatewayBaseUrl, apiKey, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const url = `${gatewayBaseUrl.replace(/\/+$/, "")}/v1/models`;
  const response = await fetchImpl(url, {
    headers: { authorization: `Bearer ${apiKey}`, accept: "application/json" },
    signal: AbortSignal.timeout(options.timeoutMs ?? 15e3)
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("AI API Key \u65E0\u6CD5\u8BFB\u53D6\u6A21\u578B\u76EE\u5F55\uFF0C\u8BF7\u68C0\u67E5 Key \u662F\u5426\u6709\u6548\u3001\u8D26\u53F7\u662F\u5426\u6709\u53EF\u7528\u8BA2\u9605\u3002");
  }
  if (!response.ok) throw new Error(`\u8BFB\u53D6 GoofToken \u6A21\u578B\u76EE\u5F55\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`);
  const payload = await response.json();
  const rows = isDict5(payload) && Array.isArray(payload.data) ? payload.data : isDict5(payload) && Array.isArray(payload.models) ? payload.models : [];
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const row of rows) {
    if (!isDict5(row)) continue;
    const id = readString5(row.id) ?? readString5(row.slug);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const capabilities = isDict5(row.capabilities) ? row.capabilities : void 0;
    const modalities = isDict5(row.modalities) ? row.modalities : void 0;
    const rawModelType = readString5(row.model_type);
    out.push({
      id,
      modelType: MODEL_TYPES.find((modelType) => modelType === rawModelType),
      baseModel: readString5(row.base_model) ?? readString5(row.baseModel) ?? id,
      grade: readNumber2(row.grade) ?? 0,
      gradeSuffix: readString5(row.grade_suffix) ?? readString5(row.gradeSuffix) ?? "",
      displayName: readString5(row.display_name) ?? readString5(row.displayName) ?? id,
      vendor: readString5(row.owned_by) ?? readString5(row.vendor) ?? "",
      capabilities,
      modalities,
      contextWindow: readPositiveInt2(row.context_window) ?? readPositiveInt2(row.context_length) ?? readPositiveInt2(row.max_input_tokens) ?? (capabilities ? readPositiveInt2(capabilities.context_window) ?? readPositiveInt2(capabilities.max_input_tokens) : void 0),
      maxOutputTokens: readPositiveInt2(row.max_output_tokens) ?? (capabilities ? readPositiveInt2(capabilities.max_output_tokens) : void 0)
    });
  }
  return out;
}
function groupModels(models) {
  const groups = /* @__PURE__ */ new Map();
  for (const model of models) {
    let group = groups.get(model.baseModel);
    if (!group) {
      group = {
        baseModel: model.baseModel,
        displayName: model.displayName,
        vendor: model.vendor,
        grades: [],
        ids: /* @__PURE__ */ new Map(),
        suffixes: /* @__PURE__ */ new Map()
      };
      groups.set(model.baseModel, group);
    }
    if (!group.grades.includes(model.grade)) group.grades.push(model.grade);
    group.ids.set(model.grade, model.id);
    group.suffixes.set(model.grade, model.gradeSuffix);
  }
  for (const group of groups.values()) group.grades.sort((a, b) => a - b);
  return [...groups.values()];
}
function modelOptionLabel(group) {
  const name = group.displayName.trim();
  return name && name !== group.baseModel ? `${name} \xB7 ${group.baseModel}` : group.baseModel;
}
function modelScore(model) {
  const id = model.id.toLowerCase();
  let score = 0;
  if (id.includes("deepseek")) score += 40;
  if (model.grade === 2) score += 30;
  else if (model.grade === 3) score += 20;
  if (id.includes("flash")) score += 10;
  return score;
}
function pickDefaultModel(models, selectedIds, preferred = "") {
  const selected = new Set(selectedIds);
  if (preferred && selected.has(preferred)) return preferred;
  const candidates = models.filter((model) => selected.has(model.id));
  return [...candidates].sort((a, b) => modelScore(b) - modelScore(a) || a.id.localeCompare(b.id))[0]?.id;
}
function preferredGrade(group) {
  return group.grades.includes(2) ? 2 : group.grades.find((grade) => grade > 0) ?? 0;
}
function defaultModelSelection(models, preferred = "") {
  const groups = groupModels(models);
  const ids = groups.flatMap((group) => {
    const grade = preferredGrade(group);
    if (grade === 0) return group.ids.size > 0 ? [[...group.ids.values()][0]] : [];
    const id = group.ids.get(grade);
    return id ? [id] : [];
  });
  return { ids, defaultModel: pickDefaultModel(models, ids, preferred) ?? ids[0] ?? "" };
}
function selectionFromIds(models, ids, preferred = "") {
  const wanted = new Set(ids.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim()));
  if (wanted.size === 0) return null;
  const available = new Set(models.map((model) => model.id));
  if ([...wanted].some((id) => !available.has(id))) return null;
  const chosen = models.filter((model) => wanted.has(model.id)).map((model) => model.id);
  return { ids: chosen, defaultModel: pickDefaultModel(models, chosen, preferred) ?? chosen[0] };
}
function stringList(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string").map((item) => item.trim().toLowerCase()).filter(Boolean);
}
function modelInput(model) {
  if (isDict5(model.modalities)) {
    const declared = stringList(model.modalities.input);
    if (declared.length > 0) {
      const input = declared.filter((value) => value === "text" || value === "image");
      if (input.length > 0) return input;
    }
  }
  const capabilities = model.capabilities ?? {};
  const supported = [...stringList(capabilities.supported_modalities), ...stringList(capabilities.input_modalities)];
  if (supported.length > 0) return supported.includes("image") ? ["text", "image"] : ["text"];
  if (capabilities.supports_vision === true || capabilities.attachment === true) return ["text", "image"];
  if (capabilities.supports_vision === false || capabilities.attachment === false) return ["text"];
  return void 0;
}
function modelContextWindow(model) {
  return model.contextWindow ?? DEFAULT_CONTEXT_WINDOW;
}
function modelMaxOutputTokens(model) {
  return model.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
}
var MODEL_TYPES, DEFAULT_CONTEXT_WINDOW, DEFAULT_MAX_OUTPUT_TOKENS;
var init_models = __esm({
  "../gooftoken-harness-core/src/models.ts"() {
    "use strict";
    MODEL_TYPES = ["text", "image", "video", "decision", "embedding"];
    DEFAULT_CONTEXT_WINDOW = 2e5;
    DEFAULT_MAX_OUTPUT_TOKENS = 64e3;
  }
});

// ../gooftoken-harness-core/src/format.ts
function cny(value) {
  if (value === void 0 || !Number.isFinite(value)) return "\u2014";
  return `\xA5${value.toFixed(2)}`;
}
function usedPercent(used, limit) {
  if (!Number.isFinite(limit) || limit <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round(used / limit * 100)));
}
function countdown(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  if (days > 0) return `${days} \u5929 ${hours} \u5C0F\u65F6`;
  if (hours > 0) return `${hours} \u5C0F\u65F6 ${minutes} \u5206\u949F`;
  if (minutes > 0) return `${minutes} \u5206\u949F`;
  return "\u4E0D\u5230 1 \u5206\u949F";
}
function resetIn(end, now = Date.now()) {
  if (!end) return "";
  const endMs = Date.parse(end);
  if (!Number.isFinite(endMs)) return "";
  const seconds = Math.floor((endMs - now) / 1e3);
  return seconds > 0 ? `${countdown(seconds)}\u540E\u91CD\u7F6E` : "";
}
function expiryText(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1) return "";
  return `${date.getMonth() + 1}\u6708${date.getDate()}\u65E5 ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}
function formatAccount(account) {
  if (!account) return [];
  const lines = [];
  const name = account.name || account.email || (account.userId ? `\u7528\u6237 ${account.userId}` : "");
  if (name) lines.push(`\u8D26\u53F7\uFF1A${name}`);
  if (account.email) lines.push(`\u90AE\u7BB1\uFF1A${account.email}`);
  if (account.tierName || account.tierCode) lines.push(`\u6863\u4F4D\uFF1A${account.tierName || account.tierCode}`);
  if (account.keyName) lines.push(`Key\uFF1A${account.keyName}\uFF08${account.keySource === "manual" ? "\u624B\u52A8" : "\u81EA\u52A8\u7B7E\u53D1"}\uFF09`);
  return lines;
}
function formatUsage(usage, now = Date.now()) {
  const lines = [];
  const tier = usage.tier;
  const title = tier?.tierName || tier?.tierCode || usage.planName || usage.mode;
  lines.push(`GoofToken \u989D\u5EA6${title ? ` \xB7 ${title}` : ""}`);
  if (!usage.valid) lines.push("\u72B6\u6001\uFF1AKey \u5F53\u524D\u4E0D\u53EF\u7528");
  if (tier) {
    if (tier.weeklyEnabled) {
      const percent = usedPercent(tier.weeklyUsedCny, tier.quotaWeeklyCny);
      lines.push(`\u6BCF\u5468\u7A97\u53E3\uFF1A\u5DF2\u7528 ${percent}%\uFF08${cny(tier.weeklyUsedCny)} / ${cny(tier.quotaWeeklyCny)}\uFF09${resetIn(tier.weeklyWindowEnd, now) ? ` \xB7 ${resetIn(tier.weeklyWindowEnd, now)}` : ""}`);
    }
    if (tier.monthlyEnabled) {
      const percent = usedPercent(tier.monthlyUsedCny, tier.quotaMonthlyCny);
      lines.push(`\u6BCF\u6708\u7A97\u53E3\uFF1A\u5DF2\u7528 ${percent}%\uFF08${cny(tier.monthlyUsedCny)} / ${cny(tier.quotaMonthlyCny)}\uFF09${resetIn(tier.quotaWindowEnd, now) ? ` \xB7 ${resetIn(tier.quotaWindowEnd, now)}` : ""}`);
    }
    if (tier.fiveHourEnabled) lines.push(`5 \u5C0F\u65F6\u5269\u4F59\uFF1A${cny(tier.quota5hCny)}\uFF08\u6ED1\u52A8\u7A97\u53E3\uFF09`);
    if (tier.expiresAt) lines.push(`\u6863\u4F4D\u5230\u671F\uFF1A${expiryText(tier.expiresAt)}`);
  }
  if (usage.availableBalance !== void 0 || usage.balance !== void 0 || usage.rewardBalance !== void 0) {
    lines.push(`\u6309\u91CF\u4F59\u989D\uFF1A${cny(usage.availableBalance ?? (usage.balance ?? 0) + (usage.rewardBalance ?? 0))}\uFF08\u94B1\u5305 ${cny(usage.balance)} \xB7 \u8FD4\u5229 ${cny(usage.rewardBalance)}\uFF09`);
  }
  if (usage.keyQuota) lines.push(`Key \u989D\u5EA6\uFF1A${cny(usage.keyQuota.used)} / ${cny(usage.keyQuota.limit)}`);
  if (usage.todayCostCny !== void 0 || usage.totalCostCny !== void 0) {
    lines.push(`\u4ECA\u65E5\u6D88\u8D39\uFF1A${cny(usage.todayCostCny)} \xB7 \u7D2F\u8BA1\uFF1A${cny(usage.totalCostCny)}`);
  }
  return lines;
}
function formatSearchResults(response) {
  if (response.results.length === 0) return `\u672A\u627E\u5230\u300C${response.query}\u300D\u7684\u7F51\u9875\u7ED3\u679C\u3002`;
  const lines = [`GoofToken \u641C\u7D22\uFF1A${response.query}`];
  response.results.forEach((result, index) => {
    lines.push(`${index + 1}. ${result.title}`);
    lines.push(`   ${result.url}`);
    if (result.snippet) lines.push(`   ${result.snippet}`);
    if (result.pageAge) lines.push(`   ${result.pageAge}`);
  });
  lines.push(`\uFF08\u6A21\u578B\uFF1A${GOOFTOKEN_SEARCH_MODEL}\uFF09`);
  return lines.join("\n");
}
function compactStatusLine(usage, account) {
  if (!usage) {
    return account?.tierName ? `GoofToken ${account.tierName}` : "GoofToken";
  }
  const tier = usage.tier;
  const parts = [`GoofToken ${tier?.tierName || tier?.tierCode || usage.planName || ""}`.trim()];
  if (tier?.weeklyEnabled && tier.quotaWeeklyCny > 0) {
    parts.push(`\u5468 ${usedPercent(tier.weeklyUsedCny, tier.quotaWeeklyCny)}%`);
  }
  if (tier?.monthlyEnabled && tier.quotaMonthlyCny > 0) {
    parts.push(`\u6708 ${usedPercent(tier.monthlyUsedCny, tier.quotaMonthlyCny)}%`);
  }
  if (tier?.fiveHourEnabled) parts.push(`5h ${cny(tier.quota5hCny)}`);
  if (usage.availableBalance !== void 0) parts.push(`\u4F59\u989D ${cny(usage.availableBalance)}`);
  return parts.join(" \xB7 ");
}
var init_format = __esm({
  "../gooftoken-harness-core/src/format.ts"() {
    "use strict";
    init_constants();
    init_models();
  }
});

// ../gooftoken-harness-core/src/mcp.ts
var init_mcp = __esm({
  "../gooftoken-harness-core/src/mcp.ts"() {
    "use strict";
    init_errors();
    init_format();
  }
});

// src/extension.ts
var extension_exports = {};
__export(extension_exports, {
  activate: () => activate
});
module.exports = __toCommonJS(extension_exports);
var vscode5 = __toESM(require("vscode"), 1);

// ../gooftoken-harness-core/src/index.ts
init_constants();
init_errors();

// ../gooftoken-harness-core/src/types.ts
var silentLogger = {
  debug: () => void 0,
  info: () => void 0,
  warn: () => void 0,
  error: () => void 0
};

// ../gooftoken-harness-core/src/config.ts
init_constants();
init_errors();
function nonEmpty(value) {
  const text = value?.trim();
  return text ? text : void 0;
}
function isLoopbackHostname(host) {
  const value = host.toLowerCase().replace(/^\[|\]$/g, "");
  return value === "localhost" || value === "::1" || value === "0:0:0:0:0:0:0:1" || /^127(?:\.\d{1,3}){3}$/.test(value);
}
function readUrl(raw, code) {
  const text = nonEmpty(raw);
  if (!text) return code === "issuerUrl" ? GOOFTOKEN_ISSUER : GOOFTOKEN_GATEWAY;
  let url;
  try {
    url = new URL(text);
  } catch {
    throw new GoofTokenError("CONFIG_INVALID", `${code} \u5FC5\u987B\u662F\u7EDD\u5BF9 URL`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new GoofTokenError("CONFIG_INVALID", `${code} \u5FC5\u987B\u4F7F\u7528 http \u6216 https`);
  }
  if (url.protocol === "http:" && !isLoopbackHostname(url.hostname)) {
    throw new GoofTokenError("CONFIG_INVALID", `${code} \u53EA\u6709 loopback \u53EF\u4EE5\u4F7F\u7528 http`);
  }
  return text.replace(/\/+$/, "");
}
function resolveConfig(overrides = {}) {
  const issuerUrl = readUrl(
    overrides.issuerUrl ?? process.env.GOOFTOKEN_ISSUER,
    "issuerUrl"
  );
  const gatewayUrl = readUrl(
    overrides.gatewayUrl ?? process.env.GOOFTOKEN_GATEWAY,
    "gatewayUrl"
  );
  const clientId = nonEmpty(overrides.clientId) ?? nonEmpty(process.env.GOOFTOKEN_CLIENT_ID) ?? clientIdForHarness(nonEmpty(overrides.harness) ?? "dsh");
  const scopes = (overrides.scopes ?? DEFAULT_SCOPES).map((scope) => scope.trim()).filter(Boolean);
  if (scopes.length === 0) throw new GoofTokenError("CONFIG_INVALID", "scopes \u4E0D\u80FD\u4E3A\u7A7A");
  const requestTimeoutMs = overrides.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs <= 0) {
    throw new GoofTokenError("CONFIG_INVALID", "requestTimeoutMs \u5FC5\u987B\u4E3A\u6B63\u6570");
  }
  return { issuerUrl, gatewayUrl, clientId, scopes: [...scopes], requestTimeoutMs };
}
function stateRoot() {
  const base = process.env.GOOFTOKEN_HOME?.trim();
  if (base) return base;
  const home = process.env.HOME?.trim() || process.env.USERPROFILE?.trim();
  return home ? `${home.replace(/[\\/]+$/, "")}/.gooftoken` : ".gooftoken";
}
function defaultStatePath(harness) {
  const explicit = process.env.GOOFTOKEN_STATE?.trim();
  if (explicit) return explicit;
  return `${stateRoot()}/${harness}/state.json`;
}

// ../gooftoken-harness-core/src/state.ts
var import_promises = require("node:fs/promises");
var import_node_path = require("node:path");
init_errors();
function isDict(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString(value, field) {
  if (typeof value !== "string") throw new GoofTokenError("STATE_CORRUPT", `\u72B6\u6001\u5B57\u6BB5 ${field} \u5FC5\u987B\u662F\u5B57\u7B26\u4E32`);
  return value;
}
function optionalString(value, field) {
  if (value === void 0 || value === null) return void 0;
  return readString(value, field);
}
function optionalNumber(value, field) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new GoofTokenError("STATE_CORRUPT", `\u72B6\u6001\u5B57\u6BB5 ${field} \u5FC5\u987B\u662F\u6709\u9650\u6570\u5B57`);
  }
  return value;
}
function parseGrant(value) {
  if (value === void 0 || value === null) return void 0;
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "grant \u5FC5\u987B\u662F\u5BF9\u8C61");
  return {
    issuer: readString(value.issuer, "grant.issuer"),
    clientId: readString(value.clientId, "grant.clientId"),
    accessToken: readString(value.accessToken, "grant.accessToken"),
    refreshToken: readString(value.refreshToken, "grant.refreshToken"),
    expiresAt: optionalNumber(value.expiresAt, "grant.expiresAt") ?? 0
  };
}
function parsePending(value) {
  if (value === void 0 || value === null) return void 0;
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "pendingLogin \u5FC5\u987B\u662F\u5BF9\u8C61");
  return {
    deviceCode: readString(value.deviceCode, "pendingLogin.deviceCode"),
    userCode: readString(value.userCode, "pendingLogin.userCode"),
    authorizationUrl: readString(value.authorizationUrl, "pendingLogin.authorizationUrl"),
    expiresAt: optionalNumber(value.expiresAt, "pendingLogin.expiresAt") ?? 0,
    intervalMs: optionalNumber(value.intervalMs, "pendingLogin.intervalMs") ?? 5e3,
    startedAt: optionalNumber(value.startedAt, "pendingLogin.startedAt") ?? Date.now()
  };
}
function parseAccount(value) {
  if (value === void 0 || value === null) return void 0;
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "account \u5FC5\u987B\u662F\u5BF9\u8C61");
  const source = optionalString(value.keySource, "account.keySource");
  if (source !== void 0 && source !== "auto" && source !== "manual") {
    throw new GoofTokenError("STATE_CORRUPT", "account.keySource \u5FC5\u987B\u662F auto \u6216 manual");
  }
  return {
    userId: optionalNumber(value.userId, "account.userId"),
    sub: optionalString(value.sub, "account.sub"),
    picture: optionalString(value.picture, "account.picture"),
    email: optionalString(value.email, "account.email"),
    name: optionalString(value.name, "account.name"),
    tierCode: optionalString(value.tierCode, "account.tierCode"),
    tierName: optionalString(value.tierName, "account.tierName"),
    keyId: optionalNumber(value.keyId, "account.keyId"),
    keyName: optionalString(value.keyName, "account.keyName"),
    keySource: source,
    gatewayBaseUrl: optionalString(value.gatewayBaseUrl, "account.gatewayBaseUrl"),
    configuredAt: optionalNumber(value.configuredAt, "account.configuredAt")
  };
}
function parseCredential(value) {
  if (value === void 0 || value === null) return void 0;
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "credential \u5FC5\u987B\u662F\u5BF9\u8C61");
  const source = optionalString(value.source, "credential.source");
  if (source !== "auto" && source !== "manual") {
    throw new GoofTokenError("STATE_CORRUPT", "credential.source \u5FC5\u987B\u662F auto \u6216 manual");
  }
  return {
    source,
    value: readString(value.value, "credential.value"),
    keyId: optionalNumber(value.keyId, "credential.keyId"),
    keyName: optionalString(value.keyName, "credential.keyName"),
    gatewayBaseUrl: readString(value.gatewayBaseUrl, "credential.gatewayBaseUrl"),
    configuredAt: optionalNumber(value.configuredAt, "credential.configuredAt") ?? Date.now()
  };
}
function parseSelection(value) {
  if (value === void 0 || value === null) return void 0;
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "selection \u5FC5\u987B\u662F\u5BF9\u8C61");
  const ids = Array.isArray(value.ids) ? value.ids.filter((id) => typeof id === "string" && id.trim().length > 0).map((id) => id.trim()) : [];
  if (ids.length === 0) return void 0;
  return {
    ids: [...new Set(ids)],
    defaultModel: optionalString(value.defaultModel, "selection.defaultModel") ?? ids[0],
    fallback: value.fallback === true
  };
}
function parseState(value) {
  if (value === void 0 || value === null) return { version: 1 };
  if (!isDict(value)) throw new GoofTokenError("STATE_CORRUPT", "\u72B6\u6001\u6587\u4EF6\u5FC5\u987B\u662F JSON \u5BF9\u8C61");
  return {
    version: 1,
    grant: parseGrant(value.grant),
    pendingLogin: parsePending(value.pendingLogin),
    account: parseAccount(value.account),
    credential: parseCredential(value.credential),
    selection: parseSelection(value.selection)
  };
}
function jsonValue(value) {
  if (Array.isArray(value)) return value.map(jsonValue);
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const [key, nested] of Object.entries(value)) {
      if (nested !== void 0) out[key] = jsonValue(nested);
    }
    return out;
  }
  return value;
}
function createFileStore(path) {
  let writeChain = Promise.resolve();
  const readState = async () => {
    let text;
    try {
      text = await (0, import_promises.readFile)(path, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return { version: 1 };
      throw new GoofTokenError("STATE_IO", `\u8BFB\u53D6\u72B6\u6001\u6587\u4EF6\u5931\u8D25\uFF1A${path}`, { cause: error });
    }
    try {
      return parseState(text.trim() ? JSON.parse(text) : void 0);
    } catch (error) {
      if (error instanceof GoofTokenError) throw error;
      throw new GoofTokenError("STATE_CORRUPT", `\u72B6\u6001\u6587\u4EF6\u4E0D\u662F\u5408\u6CD5 JSON\uFF1A${path}`, { cause: error });
    }
  };
  const writeState = async (state) => {
    const dir = (0, import_node_path.dirname)(path);
    const temp = `${path}.${process.pid}.${Date.now()}.tmp`;
    try {
      const existed = await (0, import_promises.stat)(dir).then(() => true).catch(() => false);
      await (0, import_promises.mkdir)(dir, { recursive: true, mode: 448 });
      if (!existed) await (0, import_promises.chmod)(dir, 448).catch(() => void 0);
      await (0, import_promises.writeFile)(temp, `${JSON.stringify(jsonValue(state), null, 2)}
`, { mode: 384 });
      await (0, import_promises.rename)(temp, path);
      await (0, import_promises.chmod)(path, 384).catch(() => void 0);
    } catch (error) {
      await (0, import_promises.rm)(temp, { force: true }).catch(() => void 0);
      throw new GoofTokenError("STATE_IO", `\u5199\u5165\u72B6\u6001\u6587\u4EF6\u5931\u8D25\uFF1A${path}`, { cause: error });
    }
  };
  return {
    path,
    read: readState,
    write(state) {
      const task = writeChain.then(() => writeState(state));
      writeChain = task.catch(() => void 0);
      return task;
    },
    async clear() {
      await (0, import_promises.rm)(path, { force: true });
    }
  };
}

// ../gooftoken-harness-core/src/oidc.ts
init_constants();
init_errors();
function formPost(endpoint, form, fetchImpl, timeoutMs) {
  return (async () => {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: "POST",
        headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(form).toString(),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      const code = error?.name === "TimeoutError" || error?.name === "AbortError" ? "OIDC_TIMEOUT" : "OIDC_NETWORK";
      throw new GoofTokenError(code, `OIDC \u8BF7\u6C42\u5931\u8D25\uFF1A${messageOf(error)}`, { cause: error });
    }
    let text;
    try {
      text = await response.text();
    } catch (error) {
      const code = error?.name === "TimeoutError" || error?.name === "AbortError" ? "OIDC_TIMEOUT" : "OIDC_NETWORK";
      throw new GoofTokenError(code, `OIDC \u54CD\u5E94\u8BFB\u53D6\u5931\u8D25\uFF1A${messageOf(error)}`, { cause: error });
    }
    let payload;
    try {
      payload = text ? JSON.parse(text) : void 0;
    } catch {
      payload = void 0;
    }
    return { response, payload };
  })();
}
function isDict2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString2(value) {
  return typeof value === "string" && value.length > 0 ? value : void 0;
}
function readPositiveInt(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}
function oauthError(payload) {
  if (!isDict2(payload)) return {};
  return { error: readString2(payload.error), description: readString2(payload.error_description) };
}
function isTransientOidcFailure(error) {
  if (!(error instanceof GoofTokenError)) return false;
  if (error.code === "OIDC_NETWORK" || error.code === "OIDC_TIMEOUT") return true;
  if (error.code !== "OIDC_FAILED") return false;
  if (error.oauthError === "temporarily_unavailable") return true;
  return error.status === void 0 || error.status >= 500 || error.status === 429;
}
async function requestToken(options) {
  const { response, payload } = await formPost(options.endpoint, options.form, options.fetchImpl, options.timeoutMs);
  if (!response.ok) {
    const { error, description } = oauthError(payload);
    const detail = [error, description].filter(Boolean).join(": ");
    throw new GoofTokenError("OIDC_FAILED", `OIDC token \u7AEF\u70B9\u62D2\u7EDD\u8BF7\u6C42\uFF08HTTP ${response.status}${detail ? `\uFF0C${detail}` : ""}\uFF09`, {
      status: response.status,
      oauthError: error
    });
  }
  if (!isDict2(payload)) throw new GoofTokenError("OIDC_FAILED", "OIDC token \u7AEF\u70B9\u8FD4\u56DE\u4E86\u975E\u5BF9\u8C61");
  const accessToken = readString2(payload.access_token);
  if (!accessToken) throw new GoofTokenError("OIDC_FAILED", "OIDC token \u54CD\u5E94\u7F3A\u5C11 access_token");
  const tokenType = readString2(payload.token_type) ?? "Bearer";
  if (tokenType.toLowerCase() !== "bearer") {
    throw new GoofTokenError("OIDC_FAILED", `\u4E0D\u652F\u6301\u7684 OIDC token_type\uFF1A${tokenType}`);
  }
  return {
    accessToken,
    refreshToken: readString2(payload.refresh_token),
    expiresIn: readPositiveInt(payload.expires_in, 3600),
    tokenType
  };
}
function createOidcClient(deps) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const now = deps.now ?? Date.now;
  const base = deps.config.issuerUrl.replace(/\/+$/, "");
  const deviceEndpoint = `${base}${DEVICE_AUTHORIZATION_PATH}`;
  const tokenEndpoint = `${base}${TOKEN_PATH}`;
  const revokeEndpoint = `${base}${REVOKE_PATH}`;
  const timeoutMs = deps.config.requestTimeoutMs;
  const makeGrant = (tokens, previous) => ({
    issuer: deps.config.issuerUrl,
    clientId: deps.config.clientId,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken ?? previous?.refreshToken ?? "",
    expiresAt: now() + tokens.expiresIn * 1e3
  });
  return {
    async start() {
      const { response, payload } = await formPost(deviceEndpoint, {
        client_id: deps.config.clientId,
        scope: deps.config.scopes.join(" ")
      }, fetchImpl, timeoutMs);
      if (!response.ok) {
        const { error, description } = oauthError(payload);
        const detail = [error, description].filter(Boolean).join(": ");
        throw new GoofTokenError("OIDC_FAILED", `OIDC \u8BBE\u5907\u6388\u6743\u5931\u8D25\uFF08HTTP ${response.status}${detail ? `\uFF0C${detail}` : ""}\uFF09`, {
          status: response.status,
          oauthError: error
        });
      }
      if (!isDict2(payload)) throw new GoofTokenError("OIDC_FAILED", "OIDC \u8BBE\u5907\u6388\u6743\u8FD4\u56DE\u4E86\u975E\u5BF9\u8C61", { status: response.status });
      const deviceCode = readString2(payload.device_code);
      const userCode = readString2(payload.user_code);
      const verificationUri = readString2(payload.verification_uri);
      if (!deviceCode || !userCode || !verificationUri) {
        throw new GoofTokenError("OIDC_FAILED", "OIDC \u8BBE\u5907\u6388\u6743\u7F3A\u5C11 device_code\u3001user_code \u6216 verification_uri", { status: response.status });
      }
      return {
        deviceCode,
        userCode,
        verificationUri,
        verificationUriComplete: readString2(payload.verification_uri_complete) ?? verificationUri,
        expiresIn: readPositiveInt(payload.expires_in, DEFAULT_EXPIRES_IN_SECONDS),
        interval: readPositiveInt(payload.interval, DEFAULT_INTERVAL_SECONDS)
      };
    },
    async poll(device, intervalMs) {
      void intervalMs;
      return requestToken({
        endpoint: tokenEndpoint,
        fetchImpl,
        timeoutMs,
        form: {
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          device_code: device.deviceCode,
          client_id: deps.config.clientId
        }
      });
    },
    async refresh(grant) {
      if (!grant.refreshToken) return null;
      let tokens;
      try {
        tokens = await requestToken({
          endpoint: tokenEndpoint,
          fetchImpl,
          timeoutMs,
          form: {
            grant_type: "refresh_token",
            refresh_token: grant.refreshToken,
            client_id: deps.config.clientId
          }
        });
      } catch (error) {
        if (error instanceof GoofTokenError && error.code === "OIDC_FAILED") {
          if (isTransientOidcFailure(error)) throw error;
          if (error.oauthError === "invalid_grant" || error.oauthError === "invalid_client" || error.status === 400) return null;
          throw error;
        }
        throw error;
      }
      return makeGrant(tokens, grant);
    },
    async revoke(grant) {
      const token = grant.refreshToken || grant.accessToken;
      if (!token) return;
      try {
        await fetchImpl(revokeEndpoint, {
          method: "POST",
          headers: { accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            token,
            token_type_hint: grant.refreshToken ? "refresh_token" : "access_token"
          }).toString(),
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch {
      }
    }
  };
}

// ../gooftoken-harness-core/src/account.ts
init_constants();
function isDict3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString3(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
async function fetchUserInfo(grant, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const response = await fetchImpl(`${grant.issuer.replace(/\/+$/, "")}${USERINFO_PATH}`, {
    headers: { authorization: `Bearer ${grant.accessToken}`, accept: "application/json" },
    signal: AbortSignal.timeout(options.timeoutMs ?? 1e4)
  });
  if (!response.ok) throw new Error(`GoofToken userinfo \u8FD4\u56DE HTTP ${response.status}`);
  const payload = await response.json();
  if (!isDict3(payload)) throw new Error("GoofToken userinfo \u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C");
  return {
    sub: readString3(payload.sub),
    email: readString3(payload.email),
    name: readString3(payload.name),
    preferredUsername: readString3(payload.preferred_username),
    picture: readString3(payload.picture)
  };
}

// ../gooftoken-harness-core/src/provision.ts
init_constants();
init_errors();
function isDict4(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString4(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function readNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function readBoolean(value) {
  return typeof value === "boolean" ? value : void 0;
}
function messageOfPayload(payload, fallback) {
  if (!isDict4(payload)) return fallback;
  return readString4(payload.message) ?? readString4(payload.error) ?? fallback;
}
function sleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
async function provisionAccount(grant, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const timeoutMs = deps.timeoutMs ?? 15e3;
  const wait = deps.sleep ?? sleep;
  const endpoint = `${grant.issuer.replace(/\/+$/, "")}${PROVISION_PATH}`;
  let response;
  let text = "";
  let lastError;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetchImpl(endpoint, {
        method: "POST",
        headers: {
          authorization: `Bearer ${grant.accessToken}`,
          accept: "application/json",
          "content-type": "application/json"
        },
        body: "{}",
        signal: AbortSignal.timeout(timeoutMs)
      });
      text = await response.text();
      break;
    } catch (error) {
      lastError = error;
      if (attempt >= 2) break;
      await wait(attempt === 0 ? 300 : 1e3);
    }
  }
  if (!response) {
    throw new GoofTokenError("PROVISION_FAILED", `\u65E0\u6CD5\u8FDE\u63A5 GoofToken \u8D26\u53F7\u670D\u52A1\uFF1A${messageOf(lastError)}`, { cause: lastError });
  }
  let payload;
  try {
    payload = text ? JSON.parse(text) : void 0;
  } catch {
    payload = void 0;
  }
  if (response.status === 404) {
    throw new GoofTokenError("PROVISION_UNAVAILABLE", "\u5F53\u524D GoofToken \u670D\u52A1\u7AEF\u672A\u542F\u7528\u4E00\u952E\u914D\u7F6E\u63A5\u53E3\uFF0C\u8BF7\u6539\u7528\u300C\u624B\u52A8 Key\u300D\u3002", { status: 404 });
  }
  if (response.status === 401) {
    throw new GoofTokenError("PROVISION_UNAUTHORIZED", "\u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55 GoofToken\u3002", { status: 401 });
  }
  if (response.status === 429) {
    throw new GoofTokenError("PROVISION_FAILED", "\u4E00\u952E\u914D\u7F6E\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u518D\u8BD5\u3002", { status: 429 });
  }
  if (!response.ok) {
    throw new GoofTokenError("PROVISION_FAILED", messageOfPayload(payload, `GoofToken \u8D26\u53F7\u670D\u52A1\u8FD4\u56DE HTTP ${response.status}`), {
      status: response.status
    });
  }
  if (!isDict4(payload) || readNumber(payload.code) !== 0 || !isDict4(payload.data)) {
    throw new GoofTokenError("PROVISION_MALFORMED", messageOfPayload(payload, "GoofToken \u8D26\u53F7\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C\u3002"));
  }
  const data = payload.data;
  const account = isDict4(data.account) ? data.account : {};
  const gateway = isDict4(data.gateway) ? data.gateway : {};
  const search = isDict4(data.search) ? data.search : {};
  const apiKey = isDict4(data.api_key) ? data.api_key : {};
  const value = readString4(apiKey.value);
  const gatewayBaseUrl = readString4(gateway.base_url);
  if (!value || !gatewayBaseUrl) {
    throw new GoofTokenError("PROVISION_MALFORMED", "GoofToken \u8D26\u53F7\u670D\u52A1\u6CA1\u6709\u8FD4\u56DE AI API Key \u6216\u7F51\u5173\u5730\u5740\u3002");
  }
  return {
    account: {
      userId: readNumber(account.user_id) ?? 0,
      email: readString4(account.email) ?? "",
      name: readString4(account.name) ?? "",
      tierCode: readString4(account.tier_code) ?? "",
      tierName: readString4(account.tier_name) ?? ""
    },
    gatewayBaseUrl: gatewayBaseUrl.replace(/\/+$/, ""),
    searchBaseUrl: (readString4(search.base_url) ?? `${gatewayBaseUrl.replace(/\/+$/, "")}/v1`).replace(/\/+$/, ""),
    apiKey: {
      id: readNumber(apiKey.id) ?? 0,
      name: readString4(apiKey.name) ?? (grant.clientId || GOOFTOKEN_API_KEY_NAME),
      value,
      reused: readBoolean(apiKey.reused) ?? false
    }
  };
}

// ../gooftoken-harness-core/src/index.ts
init_models();

// ../gooftoken-harness-core/src/usage.ts
function isDict6(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString6(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
function readNumber3(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function readBoolean2(value) {
  return value === true;
}
function readCny(value) {
  return readNumber3(value) ?? 0;
}
function parseTier(value) {
  if (!isDict6(value)) return void 0;
  return {
    tierCode: readString6(value.tier_code) ?? "",
    tierName: readString6(value.tier_name) ?? "",
    tierRank: readNumber3(value.tier_rank) ?? 0,
    fiveHourEnabled: readBoolean2(value.five_hour_enabled),
    weeklyEnabled: readBoolean2(value.weekly_enabled),
    monthlyEnabled: readBoolean2(value.monthly_enabled),
    quota5hCny: readCny(value.quota_5h_cny),
    quotaWeeklyCny: readCny(value.quota_weekly_cny),
    weeklyUsedCny: readCny(value.weekly_used_cny),
    quotaMonthlyCny: readCny(value.quota_monthly_cny),
    monthlyUsedCny: readCny(value.monthly_used_cny),
    quotaRemainingCny: readCny(value.quota_remaining_cny),
    quotaWindowStart: readString6(value.quota_window_start) ?? "",
    quotaWindowEnd: readString6(value.quota_window_end) ?? "",
    weeklyWindowStart: readString6(value.weekly_window_start) ?? "",
    weeklyWindowEnd: readString6(value.weekly_window_end) ?? "",
    expiresAt: readString6(value.expires_at) ?? ""
  };
}
function parseKeyQuota(value) {
  if (!isDict6(value)) return void 0;
  return {
    limit: readCny(value.limit),
    used: readCny(value.used),
    remaining: readCny(value.remaining),
    unit: readString6(value.unit) ?? "CNY"
  };
}
function costOf(value) {
  if (!isDict6(value)) return void 0;
  return readNumber3(value.actual_cost_cny) ?? readNumber3(value.cost);
}
var GatewayUsageError = class extends Error {
  status;
  constructor(message, status) {
    super(message);
    this.name = "GatewayUsageError";
    this.status = status;
  }
};
async function fetchGatewayUsage(gatewayBaseUrl, apiKey, options = {}) {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const url = `${gatewayBaseUrl.replace(/\/+$/, "")}/v1/usage`;
  let response;
  try {
    response = await fetchImpl(url, {
      headers: { authorization: `Bearer ${apiKey}`, accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? 1e4)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new GatewayUsageError(`\u8BFB\u53D6 GoofToken \u989D\u5EA6\u5931\u8D25\uFF1A${message}`);
  }
  if (response.status === 401 || response.status === 403) {
    throw new GatewayUsageError("AI API Key \u65E0\u6CD5\u8BFB\u53D6\u989D\u5EA6\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u6216\u91CD\u65B0\u7B7E\u53D1 Key\u3002", response.status);
  }
  if (!response.ok) throw new GatewayUsageError(`\u8BFB\u53D6 GoofToken \u989D\u5EA6\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`, response.status);
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new GatewayUsageError("GoofToken \u989D\u5EA6\u63A5\u53E3\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C\u3002", response.status);
  }
  if (!isDict6(payload)) throw new GatewayUsageError("GoofToken \u989D\u5EA6\u63A5\u53E3\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C\u3002", response.status);
  const usage = isDict6(payload.usage) ? payload.usage : void 0;
  const today = usage ? costOf(usage.today) : void 0;
  const total = usage ? costOf(usage.total) : void 0;
  const balance = readNumber3(payload.balance);
  const available = readNumber3(payload.available_balance) ?? (balance !== void 0 || readNumber3(payload.reward_balance) !== void 0 ? (balance ?? 0) + (readNumber3(payload.reward_balance) ?? 0) : void 0);
  return {
    mode: readString6(payload.mode) ?? "unknown",
    valid: payload.isValid !== false,
    planName: readString6(payload.planName) ?? "",
    unit: readString6(payload.unit) ?? "CNY",
    remaining: readNumber3(payload.remaining),
    balance,
    rewardBalance: readNumber3(payload.reward_balance),
    availableBalance: available,
    tier: parseTier(payload.tier),
    keyQuota: parseKeyQuota(payload.quota),
    todayCostCny: today,
    totalCostCny: total,
    observedAt: Date.now()
  };
}

// ../gooftoken-harness-core/src/search.ts
init_constants();
init_errors();
function isDict7(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function readString7(value) {
  return typeof value === "string" && value.trim() ? value.trim() : void 0;
}
async function searchWeb(gatewayBaseUrl, apiKey, query, options = {}) {
  const text = query.trim();
  if (!text) throw new GoofTokenError("SEARCH_FAILED", "\u641C\u7D22\u5173\u952E\u8BCD\u4E0D\u80FD\u4E3A\u7A7A\u3002");
  const limit = Math.min(Math.max(Math.trunc(options.limit ?? 5), 1), 20);
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const url = `${gatewayBaseUrl.replace(/\/+$/, "")}/v1/messages`;
  let response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        "anthropic-version": "2023-06-01",
        accept: "application/json"
      },
      body: JSON.stringify({
        model: GOOFTOKEN_SEARCH_MODEL,
        max_tokens: 4096,
        messages: [{
          role: "user",
          content: [{ type: "text", text: `Perform a web search for the query: ${text}` }]
        }],
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: limit }],
        thinking: { type: "disabled" }
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 3e4)
    });
  } catch (error) {
    throw new GoofTokenError("SEARCH_FAILED", `GoofToken \u7F51\u9875\u641C\u7D22\u5931\u8D25\uFF1A${messageOf(error)}`, { cause: error });
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = void 0;
  }
  if (!response.ok) {
    const message = isDict7(payload) && isDict7(payload.error) ? readString7(payload.error.message) : void 0;
    throw new GoofTokenError("SEARCH_FAILED", message ?? `GoofToken \u7F51\u9875\u641C\u7D22\u5931\u8D25\uFF08HTTP ${response.status}\uFF09\u3002`, {
      status: response.status
    });
  }
  if (!isDict7(payload) || !Array.isArray(payload.content)) {
    throw new GoofTokenError("SEARCH_FAILED", "GoofToken \u7F51\u9875\u641C\u7D22\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u7ED3\u679C\u3002");
  }
  const results = [];
  for (const block of payload.content) {
    if (!isDict7(block) || block.type !== "web_search_tool_result") continue;
    const content = block.content;
    if (!Array.isArray(content)) continue;
    for (const item of content) {
      if (!isDict7(item) || item.type !== "web_search_result") continue;
      const url2 = readString7(item.url);
      const title = readString7(item.title);
      if (!url2 || !title) continue;
      results.push({
        title,
        url: url2,
        snippet: readString7(item.snippet) ?? "",
        pageAge: readString7(item.page_age)
      });
    }
  }
  return { query: text, results, observedAt: Date.now() };
}

// ../gooftoken-harness-core/src/service.ts
init_errors();
init_models();
init_constants();
var LOGIN_REFRESH_MARGIN_MS = 6e4;
var MAX_TRANSIENT_LOGIN_FAILURES = 8;
function sleepDefault(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
function challengeOf(state) {
  if (!state.pendingLogin) return void 0;
  return {
    authorizationUrl: state.pendingLogin.authorizationUrl,
    userCode: state.pendingLogin.userCode,
    expiresAt: state.pendingLogin.expiresAt,
    intervalMs: state.pendingLogin.intervalMs
  };
}
function loginChallenge(state) {
  const challenge = challengeOf(state);
  if (!challenge) throw new GoofTokenError("LOGIN_PENDING", "\u5F53\u524D\u6CA1\u6709\u7B49\u5F85\u786E\u8BA4\u7684\u767B\u5F55\u3002");
  return challenge;
}
function oauthCodeOf(error) {
  return error?.oauthError;
}
function isTransient(error) {
  return isTransientOidcFailure(error);
}
function mergeAccount(current, incoming) {
  const next = { ...current };
  for (const [key, value] of Object.entries(incoming)) {
    if (value !== void 0 && value !== "") {
      ;
      next[key] = value;
    }
  }
  return next;
}
var GoofTokenService = class {
  harness;
  config;
  store;
  log;
  fetchImpl;
  now;
  sleep;
  oidc;
  modelsCache = null;
  usageCache = null;
  constructor(options) {
    this.harness = options.harness;
    this.config = resolveConfig({ ...options.config, harness: options.harness });
    this.store = options.store ?? createFileStore(options.statePath ?? defaultStatePath(options.harness));
    this.log = options.logger ?? silentLogger;
    this.fetchImpl = options.fetch ?? globalThis.fetch;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? sleepDefault;
    this.oidc = createOidcClient({ config: this.config, fetch: this.fetchImpl, now: this.now });
  }
  get statePath() {
    return this.store.path;
  }
  async getState() {
    return this.store.read();
  }
  async status() {
    const state = await this.store.read();
    return {
      harness: this.harness,
      loggedIn: Boolean(state.grant),
      loginPending: Boolean(state.pendingLogin && state.pendingLogin.expiresAt > this.now()),
      loginExpiresAt: state.pendingLogin?.expiresAt ?? 0,
      account: state.account,
      credential: state.credential ? {
        source: state.credential.source,
        keyId: state.credential.keyId,
        keyName: state.credential.keyName,
        gatewayBaseUrl: state.credential.gatewayBaseUrl
      } : void 0,
      selection: state.selection,
      statePath: this.store.path
    };
  }
  async beginLogin() {
    const state = await this.store.read();
    if (state.pendingLogin && state.pendingLogin.expiresAt > this.now()) {
      return challengeOf(state);
    }
    const device = await this.startDeviceWithRetry();
    const pending = {
      deviceCode: device.deviceCode,
      userCode: device.userCode,
      authorizationUrl: device.verificationUriComplete,
      expiresAt: this.now() + device.expiresIn * 1e3,
      intervalMs: Math.max(device.interval, 1) * 1e3,
      startedAt: this.now()
    };
    await this.store.write({ ...state, pendingLogin: pending });
    this.log.info(`GoofToken \u8BBE\u5907\u6388\u6743\u9875\uFF1A${pending.authorizationUrl}\uFF08\u9A8C\u8BC1\u7801 ${pending.userCode}\uFF09`);
    return challengeOf({ version: 1, pendingLogin: pending });
  }
  /** One polling attempt; safe to call repeatedly from an agent or status loop. */
  async pollLogin() {
    const state = await this.store.read();
    const pending = state.pendingLogin;
    if (!pending) return { status: "error", code: "LOGIN_PENDING", message: "\u5F53\u524D\u6CA1\u6709\u7B49\u5F85\u786E\u8BA4\u7684\u767B\u5F55\u3002" };
    if (pending.expiresAt <= this.now()) {
      const next2 = { ...state };
      delete next2.pendingLogin;
      await this.store.write(next2);
      return { status: "expired", code: "LOGIN_EXPIRED", message: "\u8BBE\u5907\u6388\u6743\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002" };
    }
    let tokens;
    try {
      tokens = await this.oidc.poll(
        {
          deviceCode: pending.deviceCode,
          userCode: pending.userCode,
          verificationUri: pending.authorizationUrl,
          verificationUriComplete: pending.authorizationUrl,
          expiresIn: Math.max(Math.ceil((pending.expiresAt - this.now()) / 1e3), 1),
          interval: Math.max(Math.ceil(pending.intervalMs / 1e3), 1)
        },
        pending.intervalMs
      );
    } catch (error) {
      const oauth = oauthCodeOf(error);
      if (oauth === "authorization_pending") {
        return { status: "pending", challenge: loginChallenge(state) };
      }
      if (oauth === "slow_down") {
        const intervalMs = pending.intervalMs + 5e3;
        await this.store.write({ ...state, pendingLogin: { ...pending, intervalMs } });
        return { status: "pending", challenge: loginChallenge({ ...state, pendingLogin: { ...pending, intervalMs } }) };
      }
      if (oauth === "access_denied") {
        const next3 = { ...state };
        delete next3.pendingLogin;
        await this.store.write(next3);
        return { status: "denied", code: "LOGIN_DENIED", message: "GoofToken \u767B\u5F55\u88AB\u62D2\u7EDD\u3002" };
      }
      if (oauth === "expired_token") {
        const next3 = { ...state };
        delete next3.pendingLogin;
        await this.store.write(next3);
        return { status: "expired", code: "LOGIN_EXPIRED", message: "\u8BBE\u5907\u6388\u6743\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002" };
      }
      if (isTransient(error) && error instanceof GoofTokenError) {
        return { status: "error", code: error.code, message: messageOf(error), retryable: true };
      }
      const next2 = { ...state };
      delete next2.pendingLogin;
      await this.store.write(next2);
      return {
        status: "error",
        code: error instanceof GoofTokenError ? error.code : "OIDC_FAILED",
        message: messageOf(error),
        retryable: false
      };
    }
    const grant = {
      issuer: this.config.issuerUrl,
      clientId: this.config.clientId,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken ?? "",
      expiresAt: this.now() + tokens.expiresIn * 1e3
    };
    const next = { ...state, grant };
    delete next.pendingLogin;
    delete next.credential;
    delete next.selection;
    let account = state.account;
    try {
      const info = await fetchUserInfo(grant, { fetch: this.fetchImpl, timeoutMs: this.config.requestTimeoutMs });
      account = mergeAccount(account, {
        sub: info.sub,
        email: info.email,
        name: info.name ?? info.preferredUsername,
        picture: info.picture
      });
      next.account = account;
    } catch (error) {
      this.log.debug(`\u8BFB\u53D6 GoofToken \u8D26\u53F7\u4FE1\u606F\u5931\u8D25\uFF1A${messageOf(error)}`);
    }
    await this.store.write(next);
    this.log.info("GoofToken OIDC \u767B\u5F55\u6210\u529F");
    return { status: "authorized", grant, account };
  }
  /** Wait for device authorization; useful for CLI and interactive commands. */
  async waitForLogin(options = {}) {
    const state = await this.store.read();
    if (state.pendingLogin && state.pendingLogin.expiresAt > this.now()) {
      await options.onChallenge?.(challengeOf(state));
    } else if (!state.grant) {
      const challenge = await this.beginLogin();
      await options.onChallenge?.(challenge);
    } else {
      return state.grant;
    }
    const deadline = Math.min(
      (await this.store.read()).pendingLogin?.expiresAt ?? Infinity,
      this.now() + (options.timeoutMs ?? 10 * 6e4)
    );
    let failures = 0;
    while (this.now() < deadline) {
      const poll = await this.pollLogin();
      if (poll.status === "authorized") return poll.grant;
      if (poll.status === "pending") {
        failures = 0;
        const interval = Math.max(poll.challenge.intervalMs, 1e3);
        await this.sleep(Math.min(interval, Math.max(deadline - this.now(), 0)));
        continue;
      }
      if (poll.status === "error" && poll.retryable) {
        failures += 1;
        if (failures >= MAX_TRANSIENT_LOGIN_FAILURES) {
          throw new GoofTokenError("OIDC_NETWORK", poll.message);
        }
        await this.sleep(Math.min(1e3 * failures, 1e4));
        continue;
      }
      throw new GoofTokenError(
        poll.status === "expired" ? "LOGIN_EXPIRED" : poll.status === "denied" ? "LOGIN_DENIED" : "LOGIN_CANCELLED",
        poll.message
      );
    }
    throw new GoofTokenError("LOGIN_EXPIRED", "\u767B\u5F55\u8D85\u65F6\uFF1A\u77ED\u7801\u5DF2\u8FC7\u671F\u6216\u7F51\u7EDC\u4E2D\u65AD\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002");
  }
  /** Device-code request can be retried safely: no code has been issued yet. */
  async startDeviceWithRetry() {
    let lastError;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.oidc.start();
      } catch (error) {
        lastError = error;
        if (!isTransient(error) || attempt >= 2) break;
        await this.sleep(attempt === 0 ? 300 : 1e3);
      }
    }
    if (lastError instanceof GoofTokenError) throw lastError;
    throw new GoofTokenError("OIDC_FAILED", `\u7533\u8BF7\u8BBE\u5907\u6388\u6743\u5931\u8D25\uFF1A${messageOf(lastError)}`, { cause: lastError });
  }
  async cancelLogin() {
    const state = await this.store.read();
    if (!state.pendingLogin) return;
    const next = { ...state };
    delete next.pendingLogin;
    await this.store.write(next);
  }
  /** Resolve a usable grant, refreshing it shortly before expiry. */
  async ensureGrant() {
    const state = await this.store.read();
    const grant = state.grant;
    if (!grant) throw new GoofTokenError("LOGIN_REQUIRED", "\u9700\u8981\u5148\u767B\u5F55 GoofToken\u3002");
    if (grant.expiresAt - this.now() > LOGIN_REFRESH_MARGIN_MS) return grant;
    if (!grant.refreshToken) {
      throw new GoofTokenError("LOGIN_REQUIRED", "GoofToken \u767B\u5F55\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002");
    }
    let refreshed;
    try {
      refreshed = await this.oidc.refresh(grant);
    } catch (error) {
      throw new GoofTokenError(isTransient(error) ? "OIDC_NETWORK" : "OIDC_FAILED", `\u5237\u65B0 GoofToken \u767B\u5F55\u5931\u8D25\uFF1A${messageOf(error)}`, {
        cause: error
      });
    }
    if (!refreshed) {
      const next2 = { ...state };
      delete next2.grant;
      await this.store.write(next2);
      throw new GoofTokenError("LOGIN_REQUIRED", "GoofToken \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002");
    }
    const next = {
      issuer: refreshed.issuer,
      clientId: refreshed.clientId,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
      expiresAt: refreshed.expiresAt
    };
    await this.store.write({ ...state, grant: next });
    this.log.debug("GoofToken access token \u5DF2\u5237\u65B0");
    return next;
  }
  /** Force a refresh even when the access token has not reached the expiry margin. */
  async refreshGrantNow() {
    const state = await this.store.read();
    const grant = state.grant;
    if (!grant?.refreshToken) throw new GoofTokenError("LOGIN_REQUIRED", "GoofToken \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002");
    const refreshed = await this.oidc.refresh(grant);
    if (!refreshed) {
      const next2 = { ...state };
      delete next2.grant;
      await this.store.write(next2);
      throw new GoofTokenError("LOGIN_REQUIRED", "GoofToken \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002");
    }
    const next = {
      issuer: refreshed.issuer,
      clientId: refreshed.clientId,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken,
      expiresAt: refreshed.expiresAt
    };
    await this.store.write({ ...state, grant: next });
    return next;
  }
  /** Manual key path used when the server does not expose provisioning. */
  async setManualCredential(apiKey, gatewayBaseUrl) {
    const key = apiKey.trim();
    if (!key) throw new GoofTokenError("SETUP_INVALID", "API Key \u4E0D\u80FD\u4E3A\u7A7A\u3002");
    if (!/^[\x21-\x7E]+$/.test(key)) throw new GoofTokenError("SETUP_INVALID", "API Key \u53EA\u80FD\u5305\u542B\u53EF\u6253\u5370 ASCII \u5B57\u7B26\u3002");
    const gateway = (gatewayBaseUrl?.trim() || this.config.gatewayUrl).replace(/\/+$/, "");
    const catalog = await fetchGatewayModels(gateway, key, { fetch: this.fetchImpl, timeoutMs: this.config.requestTimeoutMs });
    if (catalog.length === 0) throw new GoofTokenError("MODELS_FAILED", "GoofToken \u6A21\u578B\u76EE\u5F55\u4E3A\u7A7A\uFF0C\u65E0\u6CD5\u9A8C\u8BC1 Key\u3002");
    const state = await this.store.read();
    const configuredAt = this.now();
    const credential = { source: "manual", value: key, gatewayBaseUrl: gateway, configuredAt };
    await this.store.write({
      ...state,
      credential,
      account: mergeAccount(state.account, {
        keySource: "manual",
        gatewayBaseUrl: gateway,
        configuredAt
      })
    });
    this.invalidateCaches();
    return { key, gatewayBaseUrl: gateway, source: "manual", account: (await this.store.read()).account };
  }
  /**
   * Ensure a provisioned (or manual) key exists and return it.
   * Auto provisioning is idempotent on the server and reuses the user's key.
   */
  async ensureCredentials() {
    const state = await this.store.read();
    if (state.credential?.value) {
      return {
        key: state.credential.value,
        gatewayBaseUrl: state.credential.gatewayBaseUrl,
        source: state.credential.source,
        account: state.account
      };
    }
    const grant = await this.ensureGrant();
    let provisioned;
    try {
      provisioned = await provisionAccount(grant, { fetch: this.fetchImpl, timeoutMs: this.config.requestTimeoutMs, sleep: this.sleep });
    } catch (error) {
      if (error instanceof GoofTokenError && error.code === "PROVISION_UNAUTHORIZED" && grant.refreshToken) {
        const refreshed = await this.refreshGrantNow();
        provisioned = await provisionAccount(refreshed, {
          fetch: this.fetchImpl,
          timeoutMs: this.config.requestTimeoutMs,
          sleep: this.sleep
        });
      } else {
        throw error;
      }
    }
    const configuredAt = this.now();
    const credential = {
      source: "auto",
      value: provisioned.apiKey.value,
      keyId: provisioned.apiKey.id,
      keyName: provisioned.apiKey.name,
      gatewayBaseUrl: provisioned.gatewayBaseUrl,
      configuredAt
    };
    const account = mergeAccount(state.account, {
      userId: provisioned.account.userId || void 0,
      email: provisioned.account.email || void 0,
      name: provisioned.account.name || void 0,
      tierCode: provisioned.account.tierCode || void 0,
      tierName: provisioned.account.tierName || void 0,
      keyId: provisioned.apiKey.id || void 0,
      keyName: provisioned.apiKey.name,
      keySource: "auto",
      gatewayBaseUrl: provisioned.gatewayBaseUrl,
      configuredAt
    });
    const current = await this.store.read();
    await this.store.write({ ...current, credential, account });
    this.invalidateCaches();
    this.log.info(
      `\u5DF2\u83B7\u53D6 GoofToken AI API Key\uFF1A${provisioned.apiKey.name}\uFF08${provisioned.apiKey.reused ? "\u590D\u7528" : "\u65B0\u5EFA"}\uFF09`
    );
    return { key: credential.value, gatewayBaseUrl: credential.gatewayBaseUrl, source: "auto", account };
  }
  async refreshAccount() {
    const grant = await this.ensureGrant();
    const info = await fetchUserInfo(grant, { fetch: this.fetchImpl, timeoutMs: this.config.requestTimeoutMs });
    const state = await this.store.read();
    const account = mergeAccount(state.account, {
      sub: info.sub,
      email: info.email,
      name: info.name ?? info.preferredUsername,
      picture: info.picture
    });
    await this.store.write({ ...state, account });
    return account;
  }
  async models(options = {}) {
    if (!options.force && this.modelsCache && this.now() - this.modelsCache.at < MODELS_TTL_MS) {
      return this.modelsCache.models;
    }
    const credentials = await this.ensureCredentials();
    let models;
    try {
      models = await fetchGatewayModels(credentials.gatewayBaseUrl, credentials.key, {
        fetch: this.fetchImpl,
        timeoutMs: this.config.requestTimeoutMs
      });
    } catch (error) {
      throw new GoofTokenError("MODELS_FAILED", messageOf(error), { cause: error });
    }
    if (models.length === 0) throw new GoofTokenError("MODELS_FAILED", "GoofToken \u6A21\u578B\u76EE\u5F55\u4E3A\u7A7A\u3002");
    this.modelsCache = { models, at: this.now() };
    return models;
  }
  async usage(options = {}) {
    if (!options.force && this.usageCache && this.now() - this.usageCache.at < USAGE_SNAPSHOT_TTL_MS) {
      return this.usageCache.usage;
    }
    const credentials = await this.ensureCredentials();
    let usage;
    try {
      usage = await fetchGatewayUsage(credentials.gatewayBaseUrl, credentials.key, {
        fetch: this.fetchImpl,
        timeoutMs: this.config.requestTimeoutMs
      });
    } catch (error) {
      throw new GoofTokenError("USAGE_FAILED", messageOf(error), { cause: error });
    }
    this.usageCache = { usage, at: this.now() };
    return usage;
  }
  /** Catalog + a valid model selection, provisioning credentials when needed. */
  async setupSnapshot(ids, preferred = "") {
    const credentials = await this.ensureCredentials();
    const catalog = await this.models();
    let selection;
    if (ids && ids.length > 0) {
      const found = selectionFromIds(catalog, ids, preferred);
      if (!found) throw new GoofTokenError("SETUP_INVALID", "\u6A21\u578B\u76EE\u5F55\u5DF2\u53D8\u5316\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9\u3002");
      selection = found;
    } else {
      const state = await this.store.read();
      if (state.selection && selectionFromIds(catalog, state.selection.ids, preferred)) {
        selection = {
          ids: state.selection.ids,
          defaultModel: state.selection.defaultModel,
          fallback: state.selection.fallback
        };
      } else {
        const recommended = defaultModelSelection(catalog, preferred);
        selection = { ...recommended, fallback: true };
      }
    }
    await this.saveSelection(selection.ids, selection.defaultModel, selection.fallback);
    return { credentials, catalog, selection };
  }
  async saveSelection(ids, defaultModel, fallback = false) {
    const catalog = await this.models();
    const available = new Set(catalog.map((model) => model.id));
    const cleaned = [...new Set(ids.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim()))];
    if (cleaned.length === 0) throw new GoofTokenError("SETUP_INVALID", "\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u6A21\u578B\u3002");
    const unknown = cleaned.filter((id) => !available.has(id));
    if (unknown.length > 0) throw new GoofTokenError("SETUP_INVALID", `\u6A21\u578B\u76EE\u5F55\u4E2D\u6CA1\u6709\u8FD9\u4E9B\u8C03\u7528 ID\uFF1A${unknown.join("\u3001")}`);
    const selected = catalog.filter((model) => cleaned.includes(model.id));
    const chosenDefault = defaultModel?.trim();
    const next = {
      ids: selected.map((model) => model.id),
      defaultModel: chosenDefault && cleaned.includes(chosenDefault) ? chosenDefault : selected[0].id,
      fallback
    };
    const state = await this.store.read();
    await this.store.write({ ...state, selection: next });
    return next;
  }
  async search(query, limit) {
    const credentials = await this.ensureCredentials();
    return searchWeb(credentials.gatewayBaseUrl, credentials.key, query, {
      limit,
      fetch: this.fetchImpl,
      timeoutMs: Math.max(this.config.requestTimeoutMs, 3e4)
    });
  }
  async logout() {
    const state = await this.store.read();
    if (state.grant) {
      try {
        await this.oidc.revoke(state.grant);
      } catch (error) {
        this.log.debug(`\u540A\u9500 GoofToken \u767B\u5F55\u5931\u8D25\uFF1A${messageOf(error)}`);
      }
    }
    await this.store.clear();
    this.invalidateCaches();
  }
  /** Drop process-local caches after login, logout or credential changes. */
  invalidateCaches() {
    this.modelsCache = null;
    this.usageCache = null;
  }
};

// ../gooftoken-harness-core/src/index.ts
init_format();

// ../gooftoken-harness-core/src/cli.ts
init_errors();
init_format();
init_models();

// ../gooftoken-harness-core/src/index.ts
init_mcp();

// src/controller.ts
var vscode = __toESM(require("vscode"), 1);

// src/models.ts
function isImageModel(baseModel) {
  const base = baseModel.trim().toLowerCase();
  return base.startsWith("gpt-image-") || base.startsWith("grok-imagine-image") || base.endsWith("-image");
}
function supportsImageInput(model) {
  return modelInput(model)?.includes("image") ?? false;
}
function modelDisplayLabel(model) {
  const display = model.displayName.trim() || model.baseModel || model.id;
  const suffix = model.gradeSuffix.trim().replace(/^[-_\s]+/, "");
  const hasSuffix = suffix.length > 0 && display.toLowerCase().endsWith(suffix.toLowerCase());
  const grade = model.grade > 0 ? `\u6863\u4F4D ${model.grade}${suffix.length > 0 && !hasSuffix ? `\uFF08${suffix}\uFF09` : ""}` : hasSuffix ? "" : suffix;
  return grade ? `${display} \xB7 ${grade}` : display;
}
function modelDetail(model) {
  const parts = [model.baseModel || model.id];
  if (model.vendor) parts.push(model.vendor);
  if (supportsImageInput(model)) parts.push("\u56FE\u7247\u8F93\u5165");
  return parts.join(" \xB7 ");
}
function modelTooltip(model) {
  const contextWindow = modelContextWindow(model);
  const maxOutput = modelMaxOutputTokens(model);
  return [
    modelDisplayLabel(model),
    `\u8C03\u7528 ID\uFF1A${model.id}`,
    `\u57FA\u7840\u6A21\u578B\uFF1A${model.baseModel || model.id}`,
    `\u4E0A\u4E0B\u6587 ${contextWindow.toLocaleString("en-US")} tokens\uFF0C\u6700\u5927\u8F93\u51FA ${maxOutput.toLocaleString("en-US")} tokens`,
    supportsImageInput(model) ? "\u652F\u6301\u56FE\u7247\u8F93\u5165" : "\u4EC5\u6587\u672C\u8F93\u5165"
  ].join("\n");
}
function toChatModelInformation(model) {
  const base = model.baseModel || model.id;
  return {
    id: model.id,
    name: modelDisplayLabel(model),
    family: base,
    version: model.id,
    detail: modelDetail(model),
    tooltip: modelTooltip(model),
    maxInputTokens: modelContextWindow(model),
    maxOutputTokens: modelMaxOutputTokens(model),
    capabilities: {
      imageInput: supportsImageInput(model),
      toolCalling: !isImageModel(base)
    }
  };
}
function selectedCatalogModels(catalog, selection) {
  if (catalog.length === 0) return [];
  const ids = selection?.ids ?? [];
  if (ids.length > 0) {
    const wanted2 = new Set(ids);
    const chosen = catalog.filter((model) => wanted2.has(model.id));
    if (chosen.length > 0) return chosen;
  }
  const recommended = defaultModelSelection(catalog, selection?.defaultModel ?? "");
  const wanted = new Set(recommended.ids);
  return catalog.filter((model) => wanted.has(model.id));
}
function buildCatalogOptions(catalog, selection) {
  const selected = new Set(selection?.ids ?? []);
  const defaultModel = selection?.defaultModel ?? "";
  const groupLabels = new Map(groupModels(catalog).map((group) => [group.baseModel, modelOptionLabel(group)]));
  return catalog.map((model) => ({
    id: model.id,
    baseModel: model.baseModel,
    displayName: model.displayName,
    vendor: model.vendor,
    grade: model.grade,
    gradeSuffix: model.gradeSuffix,
    label: modelDisplayLabel(model),
    groupLabel: groupLabels.get(model.baseModel) ?? model.baseModel,
    selected: selected.has(model.id),
    isDefault: defaultModel === model.id,
    imageInput: supportsImageInput(model)
  }));
}

// src/panelState.ts
function credentialOf(input) {
  const credential = input.status.credential;
  if (!credential) return void 0;
  const result = {
    source: credential.source,
    gatewayBaseUrl: credential.gatewayBaseUrl
  };
  if (credential.keyName) result.keyName = credential.keyName;
  return result;
}
function buildPanelState(input) {
  const now = input.now ?? Date.now();
  const pending = input.pendingLogin && input.pendingLogin.expiresAt > now ? {
    userCode: input.pendingLogin.userCode,
    authorizationUrl: input.pendingLogin.authorizationUrl,
    expiresAt: input.pendingLogin.expiresAt
  } : void 0;
  const state = {
    version: input.version,
    loggedIn: input.status.loggedIn,
    hasAuth: input.status.loggedIn || Boolean(input.status.credential),
    loginPending: Boolean(pending),
    accountLines: formatAccount(input.status.account),
    usageLines: input.usage ? formatUsage(input.usage, now) : [],
    usageSummary: compactStatusLine(input.usage, input.status.account),
    catalog: input.catalog ? buildCatalogOptions(input.catalog, input.status.selection) : [],
    hasCatalog: Array.isArray(input.catalog) && input.catalog.length > 0,
    gatewayBaseUrl: input.gatewayBaseUrl
  };
  if (pending) state.login = pending;
  if (input.status.account) state.account = input.status.account;
  const credential = credentialOf(input);
  if (credential) state.credential = credential;
  if (input.usage) state.usageObservedAt = input.usage.observedAt;
  if (input.status.selection) state.selection = input.status.selection;
  if (input.error) state.error = input.error;
  return state;
}

// src/store.ts
var SECRET_KEYS = {
  grant: "gooftoken.grant",
  credential: "gooftoken.credential",
  pendingLogin: "gooftoken.pendingLogin"
};
var MEMENTO_KEYS = {
  account: "gooftoken.account",
  selection: "gooftoken.selection",
  usageCache: "gooftoken.usageCache"
};
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function parseObject(value) {
  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return void 0;
    try {
      const parsed = JSON.parse(text);
      return isRecord(parsed) ? parsed : void 0;
    } catch {
      return void 0;
    }
  }
  return isRecord(value) ? value : void 0;
}
function readString8(value) {
  return typeof value === "string" ? value : void 0;
}
function readNumber4(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function parseGrant2(raw) {
  const value = parseObject(raw);
  if (!value) return void 0;
  const accessToken = readString8(value.accessToken);
  if (!accessToken) return void 0;
  return {
    issuer: readString8(value.issuer) ?? "",
    clientId: readString8(value.clientId) ?? "",
    accessToken,
    refreshToken: readString8(value.refreshToken) ?? "",
    expiresAt: readNumber4(value.expiresAt) ?? 0
  };
}
function parseCredential2(raw) {
  const value = parseObject(raw);
  if (!value) return void 0;
  const source = value.source;
  const key = readString8(value.value);
  const gatewayBaseUrl = readString8(value.gatewayBaseUrl);
  if (source !== "auto" && source !== "manual" || !key || !gatewayBaseUrl) return void 0;
  const credential = {
    source,
    value: key,
    gatewayBaseUrl,
    configuredAt: readNumber4(value.configuredAt) ?? 0
  };
  const keyId = readNumber4(value.keyId);
  if (keyId !== void 0) credential.keyId = keyId;
  const keyName = readString8(value.keyName);
  if (keyName !== void 0) credential.keyName = keyName;
  return credential;
}
function parsePending2(raw) {
  const value = parseObject(raw);
  if (!value) return void 0;
  const deviceCode = readString8(value.deviceCode);
  const userCode = readString8(value.userCode);
  const authorizationUrl = readString8(value.authorizationUrl);
  if (!deviceCode || !userCode || !authorizationUrl) return void 0;
  return {
    deviceCode,
    userCode,
    authorizationUrl,
    expiresAt: readNumber4(value.expiresAt) ?? 0,
    intervalMs: readNumber4(value.intervalMs) ?? 5e3,
    startedAt: readNumber4(value.startedAt) ?? 0
  };
}
function parseAccount2(value) {
  const record = parseObject(value);
  if (!record) return void 0;
  return record;
}
function parseSelection2(value) {
  const record = parseObject(value);
  if (!record) return void 0;
  if (!Array.isArray(record.ids)) return void 0;
  const ids = record.ids.filter((id) => typeof id === "string" && id.trim().length > 0);
  if (ids.length === 0) return void 0;
  return {
    ids: [...new Set(ids)],
    defaultModel: readString8(record.defaultModel) ?? ids[0],
    fallback: record.fallback === true
  };
}
async function writeSecret(secrets, key, value) {
  if (value === void 0) await secrets.delete(key);
  else await secrets.store(key, JSON.stringify(value));
}
async function writeMemento(memento, key, value) {
  await memento.update(key, value === void 0 ? void 0 : value);
}
function createStateStore(secrets, memento) {
  let queue = Promise.resolve();
  const enqueue = (task) => {
    const result = queue.then(task, task);
    queue = result.then(() => void 0, () => void 0);
    return result;
  };
  return {
    read() {
      return enqueue(async () => {
        const [grantRaw, credentialRaw, pendingRaw] = await Promise.all([
          secrets.get(SECRET_KEYS.grant),
          secrets.get(SECRET_KEYS.credential),
          secrets.get(SECRET_KEYS.pendingLogin)
        ]);
        const state = { version: 1 };
        const grant = parseGrant2(grantRaw);
        if (grant) state.grant = grant;
        const credential = parseCredential2(credentialRaw);
        if (credential) state.credential = credential;
        const pendingLogin = parsePending2(pendingRaw);
        if (pendingLogin) state.pendingLogin = pendingLogin;
        const account = parseAccount2(memento.get(MEMENTO_KEYS.account));
        if (account) state.account = account;
        const selection = parseSelection2(memento.get(MEMENTO_KEYS.selection));
        if (selection) state.selection = selection;
        return state;
      });
    },
    write(state) {
      return enqueue(async () => {
        await writeSecret(secrets, SECRET_KEYS.grant, state.grant);
        await writeSecret(secrets, SECRET_KEYS.credential, state.credential);
        await writeSecret(secrets, SECRET_KEYS.pendingLogin, state.pendingLogin);
        await writeMemento(memento, MEMENTO_KEYS.account, state.account);
        await writeMemento(memento, MEMENTO_KEYS.selection, state.selection);
      });
    },
    clear() {
      return enqueue(async () => {
        await Promise.all([
          secrets.delete(SECRET_KEYS.grant),
          secrets.delete(SECRET_KEYS.credential),
          secrets.delete(SECRET_KEYS.pendingLogin)
        ]);
        await Promise.all([
          memento.update(MEMENTO_KEYS.account, void 0),
          memento.update(MEMENTO_KEYS.selection, void 0)
        ]);
      });
    }
  };
}
function readUsageCache(memento) {
  const value = parseObject(memento.get(MEMENTO_KEYS.usageCache));
  if (!value) return void 0;
  const usage = parseObject(value.usage);
  const at = readNumber4(value.at);
  if (!usage || at === void 0) return void 0;
  return { usage, at };
}
async function writeUsageCache(memento, usage, at = Date.now()) {
  await memento.update(MEMENTO_KEYS.usageCache, { usage, at });
}
async function clearUsageCache(memento) {
  await memento.update(MEMENTO_KEYS.usageCache, void 0);
}

// src/controller.ts
var MAX_TRANSIENT_LOGIN_FAILURES2 = 8;
function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
function errorMessage(error) {
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (typeof error === "string" && error.trim()) return error.trim();
  return "\u53D1\u751F\u672A\u77E5\u9519\u8BEF\u3002";
}
var GoofTokenController = class {
  constructor(options) {
    this.options = options;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? defaultSleep;
    this.usage = readUsageCache(options.memento)?.usage;
  }
  options;
  stateEmitter = new vscode.EventEmitter();
  onDidChange = this.stateEmitter.event;
  modelsEmitter = new vscode.EventEmitter();
  onDidChangeModels = this.modelsEmitter.event;
  catalog = null;
  usage;
  error;
  loginTask = null;
  loginRun = 0;
  refreshTask = null;
  now;
  sleep;
  get lastError() {
    return this.error;
  }
  emit() {
    this.stateEmitter.fire();
  }
  emitModels() {
    this.modelsEmitter.fire();
  }
  reportError(error) {
    this.error = errorMessage(error);
    this.emit();
  }
  async getPanelState() {
    const status = await this.options.service.status();
    const state = await this.options.service.getState();
    const pending = state.pendingLogin && state.pendingLogin.expiresAt > this.now() ? {
      userCode: state.pendingLogin.userCode,
      authorizationUrl: state.pendingLogin.authorizationUrl,
      expiresAt: state.pendingLogin.expiresAt
    } : void 0;
    return buildPanelState({
      version: this.options.version,
      status,
      pendingLogin: pending,
      usage: this.usage,
      catalog: this.catalog,
      error: this.error,
      gatewayBaseUrl: this.options.service.config.gatewayUrl,
      now: this.now()
    });
  }
  refresh(options = {}) {
    if (this.refreshTask) return this.refreshTask;
    const task = this.runRefresh(options.force === true).finally(() => {
      if (this.refreshTask === task) this.refreshTask = null;
    });
    this.refreshTask = task;
    return task;
  }
  async runRefresh(force) {
    const errors = [];
    try {
      const state = await this.options.service.getState();
      const hasAuth = Boolean(state.grant || state.credential?.value);
      if (!hasAuth) {
        this.catalog = null;
        this.error = void 0;
        this.emitModels();
        this.emit();
        return [];
      }
      let forcedError;
      if (force) {
        try {
          await this.options.service.models({ force: true });
        } catch (error) {
          forcedError = errorMessage(error);
        }
      }
      try {
        const snapshot = await this.options.service.setupSnapshot();
        this.catalog = snapshot.catalog;
      } catch (error) {
        errors.push(errorMessage(error));
      }
      try {
        const usage = await this.options.service.usage({ force });
        this.usage = usage;
        await writeUsageCache(this.options.memento, usage, this.now());
      } catch (error) {
        errors.push(errorMessage(error));
      }
      if (state.grant) {
        try {
          await this.options.service.refreshAccount();
        } catch (error) {
          this.options.logger.debug(`\u5237\u65B0 GoofToken \u8D26\u53F7\u4FE1\u606F\u5931\u8D25\uFF1A${messageOf(error)}`);
        }
      }
      if (forcedError) errors.push(forcedError);
      const uniqueErrors = [...new Set(errors)];
      this.error = uniqueErrors.length > 0 ? uniqueErrors.join("\uFF1B") : void 0;
      this.emitModels();
      this.emit();
      return uniqueErrors;
    } catch (error) {
      const message = errorMessage(error);
      this.error = message;
      this.emit();
      return [message];
    }
  }
  login() {
    if (this.loginTask) return this.loginTask;
    const task = this.runLogin().finally(() => {
      if (this.loginTask === task) this.loginTask = null;
    });
    this.loginTask = task;
    return task;
  }
  async runLogin() {
    const run = ++this.loginRun;
    this.error = void 0;
    this.emit();
    try {
      const challenge = await this.options.service.beginLogin();
      if (run !== this.loginRun) return true;
      try {
        await this.options.openExternal(challenge.authorizationUrl);
      } catch {
      }
      this.emit();
      let failures = 0;
      while (run === this.loginRun) {
        let poll;
        try {
          poll = await this.options.service.pollLogin();
        } catch (error) {
          if (run !== this.loginRun) return true;
          this.error = errorMessage(error);
          this.emit();
          return false;
        }
        if (run !== this.loginRun) return true;
        if (poll.status === "authorized") {
          this.options.service.invalidateCaches();
          await this.refresh({ force: true });
          return !this.error;
        }
        if (poll.status === "pending") {
          failures = 0;
          const remaining = Math.max(poll.challenge.expiresAt - this.now(), 0);
          const wait = Math.min(Math.max(poll.challenge.intervalMs, 1e3), remaining);
          if (wait > 0) await this.sleep(wait);
          continue;
        }
        if (poll.status === "error" && poll.retryable) {
          failures += 1;
          if (failures >= MAX_TRANSIENT_LOGIN_FAILURES2) {
            this.error = poll.message;
            this.emit();
            return false;
          }
          await this.sleep(Math.min(1e3 * failures, 1e4));
          continue;
        }
        this.error = poll.message;
        this.emit();
        return false;
      }
      return true;
    } catch (error) {
      if (run !== this.loginRun) return true;
      this.error = errorMessage(error);
      this.emit();
      return false;
    }
  }
  async cancelLogin() {
    this.loginRun += 1;
    this.loginTask = null;
    try {
      await this.options.service.cancelLogin();
    } catch (error) {
      this.options.logger.debug(`\u53D6\u6D88 GoofToken \u767B\u5F55\u5931\u8D25\uFF1A${messageOf(error)}`);
    }
    this.error = void 0;
    this.emit();
  }
  async logout() {
    this.loginRun += 1;
    this.loginTask = null;
    try {
      await this.options.service.logout();
    } catch (error) {
      this.options.logger.warn(`\u9000\u51FA GoofToken \u5931\u8D25\uFF1A${messageOf(error)}`);
    }
    this.catalog = null;
    this.usage = void 0;
    this.error = void 0;
    try {
      await clearUsageCache(this.options.memento);
    } catch (error) {
      this.options.logger.debug(`\u6E05\u9664 GoofToken \u989D\u5EA6\u7F13\u5B58\u5931\u8D25\uFF1A${messageOf(error)}`);
    }
    this.emitModels();
    this.emit();
  }
  async saveSelection(ids) {
    try {
      const cleaned = ids.filter((id) => typeof id === "string" && id.trim()).map((id) => id.trim());
      if (cleaned.length === 0) {
        this.error = "\u81F3\u5C11\u9009\u62E9\u4E00\u4E2A\u6A21\u578B\u3002";
        this.emit();
        return false;
      }
      await this.options.service.saveSelection(cleaned);
      this.catalog = await this.options.service.models();
      this.error = void 0;
      this.emitModels();
      this.emit();
      return true;
    } catch (error) {
      this.error = errorMessage(error);
      this.emit();
      return false;
    }
  }
  async setManualKey(key, gatewayBaseUrl) {
    const apiKey = key.trim();
    if (!apiKey) {
      this.error = "API Key \u4E0D\u80FD\u4E3A\u7A7A\u3002";
      this.emit();
      return false;
    }
    try {
      await this.options.service.setManualCredential(apiKey, gatewayBaseUrl?.trim() || void 0);
      this.options.service.invalidateCaches();
      this.error = void 0;
      this.emitModels();
      this.emit();
      await this.refresh({ force: true });
      return !this.error;
    } catch (error) {
      this.error = errorMessage(error);
      this.emit();
      return false;
    }
  }
  dispose() {
    this.stateEmitter.dispose();
    this.modelsEmitter.dispose();
  }
};

// src/panel.ts
var import_node_crypto = require("node:crypto");
var vscode2 = __toESM(require("vscode"), 1);

// src/panelHtml.ts
function escapeAttribute(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function buildPanelHtml(options) {
  const cspSource = escapeAttribute(options.cspSource);
  const iconUri = escapeAttribute(options.iconUri);
  const nonce = escapeAttribute(options.nonce);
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
    <h1>\u82E5\u667A\u8BCD\u5143</h1>
    <p class="subtitle">GoofToken \u8D26\u53F7 \xB7 \u989D\u5EA6 \xB7 \u6A21\u578B</p>
  </div>
</header>
<div id="banner" class="banner hidden" role="alert"></div>
<main>
  <section class="card">
    <div class="card-head"><h2>\u8D26\u53F7</h2><span id="auth-badge" class="badge muted">\u672A\u767B\u5F55</span></div>
    <div id="account-body"></div>
    <div class="row">
      <button id="login-btn" class="primary" type="button">\u767B\u5F55 GoofToken</button>
      <button id="logout-btn" class="secondary hidden" type="button">\u9000\u51FA\u767B\u5F55</button>
      <button id="refresh-btn" class="secondary" type="button">\u5237\u65B0</button>
    </div>
    <div id="login-pending" class="pending hidden">
      <div class="hint">\u5728\u6D4F\u89C8\u5668\u4E2D\u6253\u5F00\u6388\u6743\u9875\u5E76\u786E\u8BA4\u4EE5\u4E0B\u4EE3\u7801\uFF0C\u5B8C\u6210\u540E\u9762\u677F\u4F1A\u81EA\u52A8\u5237\u65B0\u3002</div>
      <div class="code-row">
        <code id="login-code"></code>
        <button id="copy-code-btn" class="secondary" type="button">\u590D\u5236\u4EE3\u7801</button>
      </div>
      <div class="row">
        <button id="open-auth-btn" class="primary" type="button">\u6253\u5F00\u6388\u6743\u9875</button>
        <button id="cancel-login-btn" class="secondary" type="button">\u53D6\u6D88\u767B\u5F55</button>
      </div>
      <div id="login-expiry" class="hint"></div>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>\u989D\u5EA6</h2><span id="usage-time" class="muted"></span></div>
    <div id="usage-body"></div>
    <div class="row">
      <button id="refresh-usage-btn" class="secondary" type="button">\u5237\u65B0\u989D\u5EA6</button>
    </div>
  </section>

  <section class="card">
    <div class="card-head"><h2>\u6A21\u578B</h2><span id="model-count" class="muted"></span></div>
    <div class="hint">\u52FE\u9009\u8981\u51FA\u73B0\u5728 Copilot Chat \u6A21\u578B\u9009\u62E9\u5668\u4E2D\u7684\u6A21\u578B\uFF0C\u4FDD\u5B58\u540E\u751F\u6548\u3002</div>
    <div id="models-body"></div>
    <div class="row">
      <button id="save-models-btn" class="primary" type="button">\u4FDD\u5B58\u6A21\u578B</button>
      <button id="reload-models-btn" class="secondary" type="button">\u5237\u65B0\u76EE\u5F55</button>
    </div>
  </section>

  <section class="card">
    <details id="manual-key-details">
      <summary>\u624B\u52A8 AI API Key\uFF08\u53EF\u9009\uFF09</summary>
      <div class="hint">\u4E0D\u767B\u5F55\u65F6\u4E5F\u53EF\u586B\u5165 GoofToken \u7F51\u5173\u7684 API Key\uFF1BKey \u4EC5\u4FDD\u5B58\u5728 VS Code SecretStorage\uFF0C\u4E0D\u4F1A\u5199\u5165\u8BBE\u7F6E\u6216\u65E5\u5FD7\u3002</div>
      <label class="field">API Key
        <input id="manual-key-input" type="password" placeholder="sk-\u2026" autocomplete="off" spellcheck="false" />
      </label>
      <label class="field">\u7F51\u5173\u5730\u5740
        <input id="manual-gateway-input" type="text" placeholder="https://code.gooftoken.cloud" spellcheck="false" />
      </label>
      <div class="row">
        <button id="save-key-btn" class="primary" type="button">\u4FDD\u5B58 Key</button>
      </div>
    </details>
  </section>

  <footer class="footer">
    <button id="settings-btn" class="link" type="button">\u6253\u5F00\u8BBE\u7F6E</button>
    <span class="muted">\u4E5F\u5728 Copilot Chat \u7684\u6A21\u578B\u9009\u62E9\u5668\u4E2D\u9009\u62E9 GoofToken \u6A21\u578B\uFF1Bstable API \u4E0D\u5C55\u793A\u601D\u8003\u8FC7\u7A0B\u3002</span>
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
    $('model-count').textContent = total ? ('\u5DF2\u9009 ' + selected.size + ' / ' + total) : '';
    $('save-models-btn').disabled = total === 0 || selected.size === 0;
  }
  function renderModels(state) {
    var body = $('models-body');
    clear(body);
    var options = state.catalog || [];
    $('model-count').textContent = options.length ? ('\u5DF2\u9009 ' + selected.size + ' / ' + options.length) : '';
    $('save-models-btn').disabled = options.length === 0 || selected.size === 0;
    if (!state.hasAuth) {
      body.appendChild(el('div', 'muted', '\u767B\u5F55 GoofToken \u6216\u4FDD\u5B58\u624B\u52A8 Key \u540E\u52A0\u8F7D\u6A21\u578B\u76EE\u5F55\u3002'));
      return;
    }
    if (!options.length) {
      body.appendChild(el('div', 'muted', '\u6682\u65E0\u6A21\u578B\u76EE\u5F55\uFF1A\u6B63\u5728\u52A0\u8F7D\uFF0C\u6216\u70B9\u51FB\u201C\u5237\u65B0\u76EE\u5F55\u201D\u3002'));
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
        if (option.isDefault) label.appendChild(el('span', 'tag', '\u9ED8\u8BA4'));
        if (option.imageInput) label.appendChild(el('span', 'tag soft', '\u56FE\u7247'));
        row.appendChild(label);
        row.appendChild(el('code', 'model-id', option.id));
        var copyBtn = el('button', 'secondary tiny', copiedId === option.id ? '\u5DF2\u590D\u5236' : '\u590D\u5236 ID');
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
    badge.textContent = state.loggedIn ? '\u5DF2\u767B\u5F55' : (state.hasAuth ? (isManual ? '\u624B\u52A8 Key' : '\u5DF2\u4FDD\u5B58 Key') : '\u672A\u767B\u5F55');
    badge.className = 'badge ' + (state.loggedIn ? 'ok' : (state.hasAuth ? 'warn' : 'muted'));

    var accountBody = $('account-body');
    clear(accountBody);
    var lines = state.accountLines || [];
    if (lines.length) {
      lines.forEach(function (line) { accountBody.appendChild(el('div', 'line', line)); });
    } else {
      accountBody.appendChild(el('div', 'muted', state.hasAuth ? '\u5DF2\u4FDD\u5B58\u624B\u52A8 Key\uFF0C\u672A\u767B\u5F55 GoofToken \u8D26\u53F7\u3002' : '\u5C1A\u672A\u767B\u5F55 GoofToken\u3002'));
    }
    if (state.credential && state.credential.gatewayBaseUrl) {
      accountBody.appendChild(el('div', 'muted small', '\u7F51\u5173\uFF1A' + state.credential.gatewayBaseUrl));
    }

    $('login-btn').classList.toggle('hidden', state.loggedIn || state.loginPending);
    var logoutBtn = $('logout-btn');
    logoutBtn.classList.toggle('hidden', !state.hasAuth);
    logoutBtn.textContent = state.loggedIn ? '\u9000\u51FA\u767B\u5F55' : '\u6E05\u9664\u51ED\u636E';

    if (state.loginPending && state.login) {
      $('login-pending').classList.remove('hidden');
      $('login-code').textContent = state.login.userCode;
      $('login-expiry').textContent = '\u6709\u6548\u671F\u81F3 ' + new Date(state.login.expiresAt).toLocaleTimeString();
    } else {
      $('login-pending').classList.add('hidden');
    }

    var usageBody = $('usage-body');
    clear(usageBody);
    if (state.usageLines && state.usageLines.length) {
      state.usageLines.forEach(function (line) { usageBody.appendChild(el('div', 'line', line)); });
      $('usage-time').textContent = state.usageObservedAt ? ('\u66F4\u65B0\u4E8E ' + new Date(state.usageObservedAt).toLocaleTimeString()) : '';
    } else {
      usageBody.appendChild(el('div', 'muted', state.hasAuth ? '\u6682\u65E0\u989D\u5EA6\u6570\u636E\uFF0C\u70B9\u51FB\u5237\u65B0\u3002' : '\u767B\u5F55\u540E\u53EF\u67E5\u770B\u989D\u5EA6\u3002'));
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
    if (!key) { showBanner('\u8BF7\u8F93\u5165 API Key\u3002'); return; }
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
      btn.textContent = '\u5DF2\u590D\u5236';
      setTimeout(function () { btn.textContent = '\u590D\u5236\u4EE3\u7801'; }, 1500);
    }
  });

  post({ type: 'ready' });
})();
</script>
</body>
</html>`;
}

// src/panel.ts
var VIEW_ID = "gooftoken.panel";
function safeExternalUrl(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return void 0;
  }
  if (url.protocol === "https:") return url.toString();
  if (url.protocol === "http:") {
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]") return url.toString();
  }
  return void 0;
}
var GoofTokenViewProvider = class {
  constructor(controller, extensionUri) {
    this.controller = controller;
    this.extensionUri = extensionUri;
  }
  controller;
  extensionUri;
  view;
  disposables = [];
  resolveWebviewView(webviewView) {
    this.cleanup();
    this.view = webviewView;
    const mediaRoot = vscode2.Uri.joinPath(this.extensionUri, "media");
    webviewView.webview.options = { enableScripts: true, localResourceRoots: [mediaRoot] };
    const iconUri = webviewView.webview.asWebviewUri(vscode2.Uri.joinPath(mediaRoot, "icon.svg")).toString();
    const nonce = (0, import_node_crypto.randomBytes)(16).toString("base64");
    webviewView.webview.html = buildPanelHtml({
      cspSource: webviewView.webview.cspSource,
      iconUri,
      nonce
    });
    this.disposables.push(
      webviewView.webview.onDidReceiveMessage((message) => {
        void this.handleMessage(message);
      }),
      webviewView.onDidDispose(() => {
        this.cleanup();
      }),
      this.controller.onDidChange(() => {
        void this.postState();
      })
    );
    void this.postState();
  }
  dispose() {
    this.cleanup();
  }
  cleanup() {
    for (const disposable of this.disposables) disposable.dispose();
    this.disposables = [];
    this.view = void 0;
  }
  async postState() {
    const view = this.view;
    if (!view) return;
    try {
      const state = await this.controller.getPanelState();
      if (this.view !== view) return;
      await view.webview.postMessage({ type: "state", state });
    } catch {
    }
  }
  async postToWebview(message) {
    const view = this.view;
    if (!view) return;
    try {
      await view.webview.postMessage(message);
    } catch {
    }
  }
  async handleMessage(raw) {
    if (!raw || typeof raw !== "object") return;
    const message = raw;
    try {
      switch (message.type) {
        case "ready": {
          await this.postState();
          const state = await this.controller.getPanelState();
          if (state.hasAuth) await this.controller.refresh({ force: false });
          break;
        }
        case "login":
          void this.controller.login();
          break;
        case "cancelLogin":
          await this.controller.cancelLogin();
          break;
        case "logout":
          await this.controller.logout();
          break;
        case "refresh":
          await this.controller.refresh({ force: true });
          break;
        case "saveSelection": {
          const ids = Array.isArray(message.ids) ? message.ids.filter((id) => typeof id === "string") : [];
          await this.controller.saveSelection(ids);
          break;
        }
        case "setManualKey": {
          if (typeof message.key !== "string" || !message.key.trim()) {
            this.controller.reportError("API Key \u4E0D\u80FD\u4E3A\u7A7A\u3002");
            break;
          }
          const gateway = typeof message.gateway === "string" ? message.gateway : void 0;
          await this.controller.setManualKey(message.key, gateway);
          break;
        }
        case "copyModelId": {
          if (typeof message.id !== "string" || !message.id) break;
          await vscode2.env.clipboard.writeText(message.id);
          await this.postToWebview({ type: "copied", id: message.id });
          break;
        }
        case "copyText": {
          if (typeof message.text !== "string" || !message.text || message.text.length > 512) break;
          await vscode2.env.clipboard.writeText(message.text);
          await this.postToWebview({ type: "copiedText" });
          break;
        }
        case "openExternal": {
          if (typeof message.url !== "string") break;
          const url = safeExternalUrl(message.url);
          if (url) await vscode2.env.openExternal(vscode2.Uri.parse(url));
          break;
        }
        case "openSettings":
          await vscode2.commands.executeCommand("workbench.action.openSettings", "gooftoken");
          break;
        default:
          break;
      }
    } catch (error) {
      this.controller.reportError(error);
    }
  }
};

// src/provider.ts
var vscode3 = __toESM(require("vscode"), 1);

// src/chat.ts
function recordOf(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
}
function isToolCallPart(value) {
  return typeof value.callId === "string" && typeof value.name === "string" && "input" in value;
}
function isToolResultPart(value) {
  return typeof value.callId === "string" && "content" in value && typeof value.name !== "string";
}
function isDataPart(value) {
  return typeof value.mimeType === "string" && "data" in value;
}
function contentParts(content) {
  if (typeof content === "string") return [content];
  return Array.isArray(content) ? content : [];
}
function textOfPart(value) {
  if (typeof value === "string") return value;
  const record = recordOf(value);
  if (!record) return void 0;
  if (typeof record.value === "string") return record.value;
  if (typeof record.text === "string") return record.text;
  return void 0;
}
function mapRole(role) {
  if (role === 2 || role === "assistant") return "assistant";
  if (role === 3 || role === "system") return "system";
  return "user";
}
function base64Of(data) {
  if (typeof data === "string") {
    if (data.startsWith("data:")) return data.slice(data.indexOf(",") + 1);
    return data;
  }
  if (data instanceof Uint8Array) return Buffer.from(data).toString("base64");
  if (data instanceof ArrayBuffer) return Buffer.from(new Uint8Array(data)).toString("base64");
  if (Array.isArray(data) && data.every((item) => typeof item === "number")) {
    return Buffer.from(data).toString("base64");
  }
  return void 0;
}
function imageUrlOf(part) {
  const record = recordOf(part);
  if (!record || !isDataPart(record)) return void 0;
  const mime = record.mimeType.trim().toLowerCase();
  if (!mime.startsWith("image/")) return void 0;
  if (typeof record.data === "string" && record.data.startsWith("data:")) return record.data;
  const base64 = base64Of(record.data);
  return base64 ? `data:${mime};base64,${base64}` : void 0;
}
function toolResultText(content) {
  if (typeof content === "string") return content;
  const parts = Array.isArray(content) ? content : [content];
  const texts = [];
  for (const part of parts) {
    const text = textOfPart(part);
    if (text !== void 0) texts.push(text);
  }
  return texts.join("\n");
}
function serializeToolInput(input) {
  if (typeof input === "string") return input.trim() ? input : "{}";
  if (input === void 0) return "{}";
  try {
    return JSON.stringify(input) ?? "{}";
  } catch {
    return "{}";
  }
}
function convertMessages(messages) {
  const out = [];
  for (const message of messages) {
    const role = mapRole(message.role);
    const parts = contentParts(message.content);
    if (role === "system") {
      const texts = [];
      for (const part of parts) {
        const text = textOfPart(part);
        if (text !== void 0 && text.length > 0) texts.push(text);
      }
      if (texts.length > 0) out.push({ role: "system", content: texts.join("\n") });
      continue;
    }
    if (role === "assistant") {
      const texts = [];
      const toolCalls = [];
      for (const part of parts) {
        const record = recordOf(part);
        if (record && isToolCallPart(record)) {
          toolCalls.push({
            id: record.callId,
            type: "function",
            function: { name: record.name, arguments: serializeToolInput(record.input) }
          });
          continue;
        }
        const text = textOfPart(part);
        if (text !== void 0 && text.length > 0) texts.push(text);
      }
      const content = texts.join("\n");
      if (!content && toolCalls.length === 0) continue;
      const converted = {
        role: "assistant",
        content: content.length > 0 ? content : null
      };
      if (toolCalls.length > 0) converted.tool_calls = toolCalls;
      out.push(converted);
      continue;
    }
    const toolMessages = [];
    const collected = [];
    const addText = (text) => {
      const last = collected[collected.length - 1];
      if (last && last.type === "text") {
        last.text = last.text ? `${last.text}
${text}` : text;
      } else {
        collected.push({ type: "text", text });
      }
    };
    for (const part of parts) {
      const record = recordOf(part);
      if (record && isToolResultPart(record)) {
        toolMessages.push({ role: "tool", tool_call_id: record.callId, content: toolResultText(record.content) });
        continue;
      }
      const imageUrl = imageUrlOf(part);
      if (imageUrl) {
        collected.push({ type: "image_url", image_url: { url: imageUrl } });
        continue;
      }
      const text = textOfPart(part);
      if (text !== void 0 && text.length > 0) addText(text);
    }
    out.push(...toolMessages);
    if (collected.length === 0) continue;
    if (collected.every((part) => part.type === "text")) {
      out.push({ role: "user", content: collected.map((part) => part.text).join("\n") });
    } else {
      out.push({ role: "user", content: collected });
    }
  }
  return out;
}
function convertTools(tools, toolMode) {
  if (!tools || tools.length === 0) return {};
  const definitions = [];
  for (const tool of tools) {
    if (typeof tool.name !== "string" || !tool.name.trim()) continue;
    const schema = recordOf(tool.inputSchema);
    definitions.push({
      type: "function",
      function: {
        name: tool.name,
        description: tool.description ?? "",
        parameters: schema ?? { type: "object", properties: {} }
      }
    });
  }
  if (definitions.length === 0) return {};
  const result = { tools: definitions };
  if (toolMode === 2 || typeof toolMode === "string" && toolMode.toLowerCase() === "required") {
    result.tool_choice = "required";
  }
  return result;
}
function buildChatRequest(input) {
  const request = {
    model: input.model,
    messages: convertMessages(input.messages),
    stream: true
  };
  const converted = convertTools(input.tools, input.toolMode);
  if (converted.tools) request.tools = converted.tools;
  if (converted.tool_choice) request.tool_choice = converted.tool_choice;
  return request;
}

// src/stream.ts
function recordOf2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
}
function errorText(value) {
  if (typeof value === "string" && value.trim()) return value.trim();
  const record = recordOf2(value);
  if (!record) return void 0;
  for (const key of ["message", "error", "detail"]) {
    const field = record[key];
    if (typeof field === "string" && field.trim()) return field.trim();
  }
  return void 0;
}
function contentText(value) {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";
  const texts = [];
  for (const part of value) {
    if (typeof part === "string") {
      texts.push(part);
      continue;
    }
    const record = recordOf2(part);
    if (record && typeof record.text === "string") texts.push(record.text);
  }
  return texts.join("");
}
function createSseDecoder() {
  let buffer = "";
  let dataLines = [];
  const dispatch = (out) => {
    if (dataLines.length === 0) return;
    out.push(dataLines.join("\n"));
    dataLines = [];
  };
  const processLine = (rawLine, out) => {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") {
      dispatch(out);
      return;
    }
    if (line.startsWith(":")) return;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") dataLines.push(value);
  };
  return {
    push(chunk) {
      const out = [];
      buffer += chunk;
      let newline = buffer.indexOf("\n");
      while (newline !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        processLine(line, out);
        newline = buffer.indexOf("\n");
      }
      return out;
    },
    flush() {
      const out = [];
      if (buffer.length > 0) {
        const line = buffer;
        buffer = "";
        processLine(line, out);
      }
      dispatch(out);
      return out;
    }
  };
}
function parseChatCompletionChunk(payload) {
  const empty = { text: "", reasoning: "", toolCalls: [] };
  const trimmed = payload.trim();
  if (!trimmed) return empty;
  if (trimmed === "[DONE]") return { ...empty, done: true };
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return empty;
  }
  const record = recordOf2(parsed);
  if (!record) return empty;
  if (record.error !== void 0) {
    const message = errorText(record.error) ?? (typeof record.error === "string" ? record.error : "GoofToken \u7F51\u5173\u8FD4\u56DE\u4E86\u9519\u8BEF\u3002");
    return { ...empty, error: message };
  }
  const choices = Array.isArray(record.choices) ? record.choices : [];
  const first = recordOf2(choices[0]);
  const delta = recordOf2(first?.delta) ?? recordOf2(first?.message) ?? {};
  const reasoningSource = delta.reasoning_content ?? delta.reasoning;
  const reasoning = typeof reasoningSource === "string" ? reasoningSource : "";
  const toolCalls = [];
  if (Array.isArray(delta.tool_calls)) {
    delta.tool_calls.forEach((raw, position) => {
      const item = recordOf2(raw);
      if (!item) return;
      const fn = recordOf2(item.function);
      const index = typeof item.index === "number" && Number.isFinite(item.index) ? item.index : position;
      const toolCall = { index };
      if (typeof item.id === "string" && item.id) toolCall.id = item.id;
      if (fn && typeof fn.name === "string" && fn.name) toolCall.name = fn.name;
      if (fn && typeof fn.arguments === "string") toolCall.arguments = fn.arguments;
      toolCalls.push(toolCall);
    });
  }
  const result = {
    text: contentText(delta.content),
    reasoning,
    toolCalls
  };
  const finishReason = typeof first?.finish_reason === "string" && first.finish_reason ? first.finish_reason : void 0;
  if (finishReason) result.finishReason = finishReason;
  if (record.usage !== void 0 && record.usage !== null) result.usage = record.usage;
  return result;
}
function parseToolArguments(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    const parsed = JSON.parse(trimmed);
    const record = recordOf2(parsed);
    if (record) return record;
    return { value: parsed };
  } catch {
    return { raw };
  }
}
var ToolCallAccumulator = class {
  calls = /* @__PURE__ */ new Map();
  add(deltas) {
    for (const delta of deltas) {
      const current = this.calls.get(delta.index) ?? { name: "", arguments: "" };
      if (delta.id) current.id = delta.id;
      if (delta.name) current.name += delta.name;
      if (delta.arguments) current.arguments += delta.arguments;
      this.calls.set(delta.index, current);
    }
  }
  finish() {
    return [...this.calls.entries()].sort(([a], [b]) => a - b).filter(([, call]) => call.name.trim().length > 0).map(([index, call]) => ({
      id: call.id || `call_${index}`,
      name: call.name.trim(),
      input: parseToolArguments(call.arguments)
    }));
  }
};
var ChatCompletionStream = class {
  constructor(onText = () => void 0) {
    this.onText = onText;
  }
  onText;
  decoder = createSseDecoder();
  accumulator = new ToolCallAccumulator();
  done = false;
  failure;
  finishReason;
  usage;
  get isDone() {
    return this.done;
  }
  get error() {
    return this.failure;
  }
  push(chunk) {
    for (const data of this.decoder.push(chunk)) this.consume(data);
  }
  end() {
    for (const data of this.decoder.flush()) this.consume(data);
  }
  consume(data) {
    if (this.done) return;
    const delta = parseChatCompletionChunk(data);
    if (delta.done) {
      this.done = true;
      return;
    }
    if (delta.error) {
      this.failure = delta.error;
      this.done = true;
      return;
    }
    if (delta.text) this.onText(delta.text);
    if (delta.toolCalls.length > 0) this.accumulator.add(delta.toolCalls);
    if (delta.finishReason) this.finishReason = delta.finishReason;
    if (delta.usage !== void 0 && delta.usage !== null) this.usage = delta.usage;
  }
  get result() {
    const result = { toolCalls: this.accumulator.finish() };
    if (this.finishReason) result.finishReason = this.finishReason;
    if (this.usage !== void 0) result.usage = this.usage;
    return result;
  }
};
function parseChatCompletionResponse(payload) {
  let parsed;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { text: "", toolCalls: [], error: "GoofToken \u7F51\u5173\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u54CD\u5E94\u3002" };
  }
  const record = recordOf2(parsed);
  if (!record) return { text: "", toolCalls: [], error: "GoofToken \u7F51\u5173\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u54CD\u5E94\u3002" };
  if (record.error !== void 0) {
    return { text: "", toolCalls: [], error: errorText(record.error) ?? "GoofToken \u7F51\u5173\u8FD4\u56DE\u4E86\u9519\u8BEF\u3002" };
  }
  const choices = Array.isArray(record.choices) ? record.choices : [];
  const first = recordOf2(choices[0]);
  const message = recordOf2(first?.message) ?? {};
  const toolCalls = [];
  if (Array.isArray(message.tool_calls)) {
    message.tool_calls.forEach((raw, index) => {
      const item = recordOf2(raw);
      if (!item) return;
      const fn = recordOf2(item.function);
      const name = fn && typeof fn.name === "string" ? fn.name : "";
      if (!name) return;
      const id = typeof item.id === "string" && item.id ? item.id : `call_${index}`;
      const args = fn && typeof fn.arguments === "string" ? fn.arguments : "";
      toolCalls.push({ id, name, input: parseToolArguments(args) });
    });
  }
  const result = { text: contentText(message.content), toolCalls };
  const finishReason = typeof first?.finish_reason === "string" && first.finish_reason ? first.finish_reason : void 0;
  if (finishReason) result.finishReason = finishReason;
  if (record.usage !== void 0 && record.usage !== null) result.usage = record.usage;
  return result;
}

// src/tokens.ts
function isCjkCodePoint(code) {
  return code >= 11904 && code <= 12031 || code >= 12288 && code <= 12351 || code >= 12352 && code <= 12543 || code >= 13312 && code <= 19903 || code >= 19968 && code <= 40959 || code >= 44032 && code <= 55215 || code >= 63744 && code <= 64255 || code >= 65280 && code <= 65519 || code >= 131072 && code <= 191471;
}
function estimateTextTokens(text) {
  if (!text) return 0;
  let cjk = 0;
  let other = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (isCjkCodePoint(code)) cjk += 1;
    else other += 1;
  }
  return Math.max(1, Math.ceil(cjk + other / 4));
}
function textFromPart(value) {
  if (typeof value === "string") return value;
  if (typeof value !== "object" || value === null) return "";
  const record = value;
  if (typeof record.value === "string") return record.value;
  if (typeof record.text === "string") return record.text;
  if (typeof record.callId === "string" && typeof record.name === "string") {
    try {
      return `${record.name}${JSON.stringify(record.input ?? {})}`;
    } catch {
      return "";
    }
  }
  if (typeof record.callId === "string" && Array.isArray(record.content)) {
    return record.content.map(textFromPart).filter(Boolean).join("\n");
  }
  return "";
}
function estimateMessageTokens(message) {
  const parts = Array.isArray(message.content) ? message.content : typeof message.content === "string" ? [message.content] : [];
  const text = parts.map(textFromPart).filter(Boolean).join("\n");
  return 4 + estimateTextTokens(text);
}
function estimateInputTokens(input) {
  return typeof input === "string" ? estimateTextTokens(input) : estimateMessageTokens(input);
}

// src/provider.ts
async function describeHttpError(response) {
  let detail = "";
  try {
    const text = await response.text();
    if (text) {
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        payload = void 0;
      }
      if (typeof payload === "object" && payload !== null) {
        const record = payload;
        const error = record.error;
        if (typeof error === "string") detail = error;
        else if (typeof error === "object" && error !== null) {
          const message = error.message;
          if (typeof message === "string") detail = message;
        } else if (typeof record.message === "string") {
          detail = record.message;
        }
      }
      if (!detail) detail = text.slice(0, 200).trim();
    }
  } catch {
  }
  const suffix = detail ? `\uFF1A${detail}` : "";
  if (response.status === 401 || response.status === 403) {
    return `GoofToken \u9274\u6743\u5931\u8D25\uFF08HTTP ${response.status}\uFF09${suffix}\u3002\u8BF7\u767B\u5F55\u6216\u68C0\u67E5 API Key\u3002`;
  }
  if (response.status === 404) {
    return `GoofToken \u7F51\u5173\u672A\u627E\u5230\u8BE5\u6A21\u578B\u6216\u63A5\u53E3\uFF08HTTP 404\uFF09${suffix}\u3002`;
  }
  if (response.status === 429) {
    return `GoofToken \u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\u6216\u989D\u5EA6\u4E0D\u8DB3\uFF08HTTP 429\uFF09${suffix}\u3002`;
  }
  return `GoofToken \u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09${suffix}\u3002`;
}
var GoofTokenChatProvider = class {
  constructor(options) {
    this.options = options;
  }
  options;
  infoEmitter = new vscode3.EventEmitter();
  onDidChangeLanguageModelChatInformation = this.infoEmitter.event;
  loginPrompted = false;
  keyPrompted = false;
  notifyModelsChanged() {
    this.infoEmitter.fire();
  }
  dispose() {
    this.infoEmitter.dispose();
  }
  async provideLanguageModelChatInformation(options, token) {
    if (token.isCancellationRequested) return [];
    let state;
    try {
      state = await this.options.service.getState();
    } catch (error) {
      this.log("warn", `\u8BFB\u53D6 GoofToken \u72B6\u6001\u5931\u8D25\uFF1A${messageOf(error)}`);
      return [];
    }
    if (!state.grant && !state.credential?.value) {
      if (!options.silent) this.promptLogin();
      return [];
    }
    try {
      const snapshot = await this.options.service.setupSnapshot();
      if (token.isCancellationRequested) return [];
      return selectedCatalogModels(snapshot.catalog, snapshot.selection).map(toChatModelInformation);
    } catch (error) {
      this.log("warn", `\u8BFB\u53D6 GoofToken \u6A21\u578B\u76EE\u5F55\u5931\u8D25\uFF1A${messageOf(error)}`);
      if (!options.silent && error instanceof GoofTokenError && error.code === "PROVISION_UNAVAILABLE") {
        this.promptManualKey();
      }
      return [];
    }
  }
  async provideLanguageModelChatResponse(model, messages, options, progress, token) {
    if (token.isCancellationRequested) throw new vscode3.CancellationError();
    let credentials;
    try {
      credentials = await this.options.service.ensureCredentials();
    } catch (error) {
      throw new Error(messageOf(error), { cause: error });
    }
    if (token.isCancellationRequested) throw new vscode3.CancellationError();
    const requestBody = buildChatRequest({
      model: model.id,
      messages,
      tools: options.tools,
      toolMode: options.toolMode
    });
    const abort = new AbortController();
    const subscription = token.onCancellationRequested(() => abort.abort());
    try {
      const url = `${credentials.gatewayBaseUrl.replace(/\/+$/, "")}/v1/chat/completions`;
      let response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers: {
            authorization: `Bearer ${credentials.key}`,
            "content-type": "application/json",
            accept: "text/event-stream, application/json"
          },
          body: JSON.stringify(requestBody),
          signal: abort.signal
        });
      } catch (error) {
        if (token.isCancellationRequested) throw new vscode3.CancellationError();
        throw new Error(`\u65E0\u6CD5\u8FDE\u63A5 GoofToken \u7F51\u5173\uFF1A${messageOf(error)}`, { cause: error });
      }
      if (!response.ok) throw new Error(await describeHttpError(response));
      const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
      if (contentType.includes("application/json")) {
        this.reportParsedResponse(parseChatCompletionResponse(await response.text()), progress, token);
        return;
      }
      await this.streamResponse(response, progress, token, abort);
    } finally {
      subscription.dispose();
    }
  }
  async provideTokenCount(_model, text, _token) {
    return estimateInputTokens(text);
  }
  reportParsedResponse(parsed, progress, token) {
    if (parsed.error) throw new Error(parsed.error);
    if (token.isCancellationRequested) throw new vscode3.CancellationError();
    if (parsed.text) progress.report(new vscode3.LanguageModelTextPart(parsed.text));
    for (const call of parsed.toolCalls) {
      progress.report(new vscode3.LanguageModelToolCallPart(call.id, call.name, call.input));
    }
  }
  async streamResponse(response, progress, token, abort) {
    const body = response.body;
    if (!body) {
      const parsed = parseChatCompletionResponse(await response.text());
      this.reportParsedResponse(parsed, progress, token);
      return;
    }
    const reader = body.getReader();
    const decoder = new TextDecoder();
    const stream = new ChatCompletionStream((text) => {
      if (text) progress.report(new vscode3.LanguageModelTextPart(text));
    });
    try {
      while (true) {
        if (token.isCancellationRequested) throw new vscode3.CancellationError();
        const { done, value } = await reader.read();
        if (done) break;
        if (value) stream.push(decoder.decode(value, { stream: true }));
        if (stream.isDone) {
          await reader.cancel().catch(() => void 0);
          break;
        }
      }
      stream.push(decoder.decode());
      stream.end();
    } catch (error) {
      if (error instanceof vscode3.CancellationError || token.isCancellationRequested) {
        throw new vscode3.CancellationError();
      }
      abort.abort();
      throw new Error(`\u8BFB\u53D6 GoofToken \u54CD\u5E94\u5931\u8D25\uFF1A${messageOf(error)}`, { cause: error });
    } finally {
      try {
        reader.releaseLock();
      } catch {
      }
    }
    if (stream.error) throw new Error(stream.error);
    if (token.isCancellationRequested) throw new vscode3.CancellationError();
    for (const call of stream.result.toolCalls) {
      progress.report(new vscode3.LanguageModelToolCallPart(call.id, call.name, call.input));
    }
  }
  log(level, message) {
    const logger = this.options.logger;
    if (!logger) return;
    logger[level](message);
  }
  promptLogin() {
    if (this.loginPrompted) return;
    this.loginPrompted = true;
    void vscode3.window.showInformationMessage(
      "GoofToken \u5C1A\u672A\u767B\u5F55\u3002\u767B\u5F55\u540E\u5373\u53EF\u5728 Copilot Chat \u4E2D\u4F7F\u7528 GoofToken \u6A21\u578B\u3002",
      "\u767B\u5F55 GoofToken"
    ).then((choice) => {
      this.loginPrompted = false;
      if (choice) void vscode3.commands.executeCommand("gooftoken.login");
    });
  }
  promptManualKey() {
    if (this.keyPrompted) return;
    this.keyPrompted = true;
    void vscode3.window.showWarningMessage(
      "GoofToken \u4E00\u952E\u914D\u7F6E\u63A5\u53E3\u4E0D\u53EF\u7528\uFF0C\u8BF7\u4F7F\u7528\u624B\u52A8 API Key\u3002",
      "\u8BBE\u7F6E\u624B\u52A8 API Key"
    ).then((choice) => {
      this.keyPrompted = false;
      if (choice) void vscode3.commands.executeCommand("gooftoken.setManualKey");
    });
  }
};

// src/search.ts
var vscode4 = __toESM(require("vscode"), 1);
var SEARCH_TOOL_NAME = "gooftoken_web_search";
function searchResultLimit() {
  const configured = vscode4.workspace.getConfiguration("gooftoken").get("searchResultLimit", 5);
  const value = typeof configured === "number" && Number.isFinite(configured) ? Math.trunc(configured) : 5;
  return Math.min(Math.max(value, 1), 20);
}
function registerSearchTool(service, logger) {
  return vscode4.lm.registerTool(SEARCH_TOOL_NAME, {
    async invoke(options, token) {
      const query = typeof options.input?.query === "string" ? options.input.query.trim() : "";
      if (!query) throw new Error("\u641C\u7D22\u5173\u952E\u8BCD\u4E0D\u80FD\u4E3A\u7A7A\u3002");
      if (token.isCancellationRequested) throw new vscode4.CancellationError();
      try {
        const response = await service.search(query, searchResultLimit());
        if (token.isCancellationRequested) throw new vscode4.CancellationError();
        return new vscode4.LanguageModelToolResult([
          new vscode4.LanguageModelTextPart(formatSearchResults(response))
        ]);
      } catch (error) {
        if (token.isCancellationRequested) throw new vscode4.CancellationError();
        logger?.warn(`GoofToken \u7F51\u9875\u641C\u7D22\u5931\u8D25\uFF1A${messageOf(error)}`);
        throw new Error(messageOf(error), { cause: error });
      }
    },
    prepareInvocation(options) {
      const query = typeof options.input?.query === "string" ? options.input.query.trim() : "";
      return { invocationMessage: query ? `GoofToken \u641C\u7D22\uFF1A${query}` : "GoofToken \u7F51\u9875\u641C\u7D22" };
    }
  });
}

// src/extension.ts
var VENDOR = "gooftoken";
function redact(text) {
  return text.replace(/sk-[A-Za-z0-9_-]{8,}/g, "sk-***").replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, "Bearer ***");
}
function createLogger(output) {
  const write = (level, args) => {
    if (args.length === 0) return;
    const text = args.map((arg) => typeof arg === "string" ? arg : arg instanceof Error ? arg.message : String(arg)).join(" ");
    output.appendLine(`[${level}] ${redact(text)}`);
  };
  return {
    debug: (...args) => write("debug", args),
    info: (...args) => write("info", args),
    warn: (...args) => write("warn", args),
    error: (...args) => write("error", args)
  };
}
function activate(context) {
  const output = vscode5.window.createOutputChannel("GoofToken");
  context.subscriptions.push(output);
  const logger = createLogger(output);
  const store = createStateStore(context.secrets, context.globalState);
  const service = new GoofTokenService({ harness: "vscode-copilot", store, logger });
  const version = typeof context.extension?.packageJSON?.version === "string" ? context.extension.packageJSON.version : "0.1.0";
  const controller = new GoofTokenController({
    service,
    memento: context.globalState,
    version,
    logger,
    openExternal: (url) => Promise.resolve(vscode5.env.openExternal(vscode5.Uri.parse(url)))
  });
  context.subscriptions.push(controller);
  const provider = new GoofTokenChatProvider({ service, logger });
  context.subscriptions.push(provider);
  context.subscriptions.push(vscode5.lm.registerLanguageModelChatProvider(VENDOR, provider));
  context.subscriptions.push(controller.onDidChangeModels(() => provider.notifyModelsChanged()));
  context.subscriptions.push(registerSearchTool(service, logger));
  const panel = new GoofTokenViewProvider(controller, context.extensionUri);
  context.subscriptions.push(panel);
  context.subscriptions.push(vscode5.window.registerWebviewViewProvider(VIEW_ID, panel));
  const statusBar = vscode5.window.createStatusBarItem(vscode5.StatusBarAlignment.Right, 100);
  statusBar.name = "GoofToken";
  statusBar.command = "gooftoken.openPanel";
  context.subscriptions.push(statusBar);
  let statusSequence = 0;
  const updateStatusBar = async () => {
    const enabled = vscode5.workspace.getConfiguration("gooftoken").get("statusBar.enabled", true);
    if (!enabled) {
      statusBar.hide();
      return;
    }
    const sequence = ++statusSequence;
    try {
      const state = await controller.getPanelState();
      if (sequence !== statusSequence) return;
      statusBar.text = state.usageSummary;
      statusBar.tooltip = ["GoofToken", ...state.accountLines, ...state.usageLines, "\u70B9\u51FB\u6253\u5F00 GoofToken \u9762\u677F"].join("\n");
      statusBar.show();
    } catch (error) {
      logger.debug(`\u66F4\u65B0\u72B6\u6001\u680F\u5931\u8D25\uFF1A${error instanceof Error ? error.message : String(error)}`);
    }
  };
  context.subscriptions.push(controller.onDidChange(() => {
    void updateStatusBar();
  }));
  context.subscriptions.push(vscode5.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration("gooftoken.statusBar.enabled")) void updateStatusBar();
  }));
  const notifyError = () => {
    if (controller.lastError) void vscode5.window.showErrorMessage(`GoofToken\uFF1A${controller.lastError}`);
  };
  context.subscriptions.push(
    vscode5.commands.registerCommand("gooftoken.login", async () => {
      const ok = await controller.login();
      if (!ok) notifyError();
    }),
    vscode5.commands.registerCommand("gooftoken.logout", async () => {
      await controller.logout();
      await updateStatusBar();
    }),
    vscode5.commands.registerCommand("gooftoken.refresh", async () => {
      const errors = await controller.refresh({ force: true });
      if (errors.length > 0) void vscode5.window.showErrorMessage(`GoofToken\uFF1A${errors.join("\uFF1B")}`);
      await updateStatusBar();
    }),
    vscode5.commands.registerCommand("gooftoken.setManualKey", async () => {
      const key = await vscode5.window.showInputBox({
        title: "GoofToken \u624B\u52A8 API Key",
        prompt: "\u7C98\u8D34 GoofToken \u7F51\u5173\u7684 API Key\uFF1B\u4EC5\u4FDD\u5B58\u5728 VS Code SecretStorage \u4E2D\u3002",
        password: true,
        ignoreFocusOut: true,
        validateInput: (value) => value.trim().length > 0 ? void 0 : "API Key \u4E0D\u80FD\u4E3A\u7A7A\u3002"
      });
      if (key === void 0) return;
      const ok = await controller.setManualKey(key);
      if (!ok) notifyError();
      await updateStatusBar();
    }),
    vscode5.commands.registerCommand("gooftoken.openPanel", async () => {
      await vscode5.commands.executeCommand(`${VIEW_ID}.focus`);
    }),
    vscode5.commands.registerCommand("gooftoken.openSettings", async () => {
      await vscode5.commands.executeCommand("workbench.action.openSettings", "gooftoken");
    })
  );
  void updateStatusBar();
  void controller.refresh({ force: false }).then((errors) => {
    if (errors.length > 0) logger.debug(`\u540E\u53F0\u5237\u65B0 GoofToken \u5931\u8D25\uFF1A${errors.join("\uFF1B")}`);
  });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  activate
});
