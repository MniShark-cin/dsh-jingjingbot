/**
 * dsh-napcat-bridge: 服务器控制台指令 (server_cmd)
 *
 * 走简幻欢面板自己的控制台 WebSocket（跟网页里终端是同一个通道）：
 *   GET  /api/ins/<id>/ws                 → { code:200, data:{ socket, token } }
 *   WS   {event:"auth", args:[token]}     → 服务端回 {event:"auth success"}
 *   发   {event:"send command", args:["list"]}
 *   收   {event:"console output", args:["[05:11:43] [Server thread/INFO] ..."]}
 * 登录/token 复用逻辑跟 server_power 一样（进程内 → 落盘 → 重登），凭证也同一份。
 *
 * 权限（2026-11-26 老大定）：
 *   - 只读查询（list / seed / tps / time query / difficulty / gamerule 查值 / whitelist list / banlist）
 *     **谁都能问**，不用确认。
 *   - 其他一切改服务器的指令**只认 admins（老大）**，别人让动手一律拒绝。
 *   - 危险指令（op/deop/ban/whitelist/reload/stop/kill/execute/function/datapack...）
 *     老大也要两步确认：先登记，等他真的又发了一条新消息，才执行。
 *   - 普通指令（say/tp/give/time set/weather/kick/gamemode...）老大说一句就直接执行。
 */
import * as fs from 'node:fs';
import WebSocket from 'ws';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { resolveDshPath } from '../utils/path.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const SECRET_REL = 'JINGJINGbot/secret/simpfun.json';
const TOKEN_FILE_REL = 'JINGJINGbot/secret/simpfun-token.json';
const PENDING_KEY = 'server_cmd_pending';
const PENDING_TTL_MS = 10 * 60 * 1000;
const HTTP_TIMEOUT_MS = 15000;
const CONNECT_TIMEOUT_MS = 7000;
const COLLECT_MS = 2600;
const MAX_LINES = 15;
const MAX_LINE_CHARS = 400;

/** 只读：任何人问都能查，不确认 */
const READONLY_RULES = [
    /^list$/i,
    /^seed$/i,
    /^tps$/i,
    /^forge\s+tps$/i,
    /^spark\s+tps$/i,
    /^time\s+query\s+\S+$/i,
    /^difficulty$/i,
    /^gamerule$/i,
    /^gamerule\s+[a-z0-9_]+$/i,
    /^weather\s+query$/i,
    /^whitelist\s+list$/i,
    /^banlist$/i,
    /^banlist\s+ips$/i,
    // BlueMap：裸 bluemap 就是「状态/渲染进度」，只读；reload / debug 才是改状态（见 DANGEROUS_RULES）
    /^bluemap$/i,
    /^bluemap\s+(version|help)$/i,
];

/** 只读规则看不出、但会改状态或清缓存/重载的子指令（老大也要二次确认） */
const DANGEROUS_RULES = [
    /^bluemap\s+(reload|debug)\b/i,
];

/** 危险：改权限 / 封人 / 重载 / 停服 / 批量操作，老大也要二次确认 */
const DANGEROUS_HEADS = new Set([
    'op',
    'deop',
    'ban',
    'ban-ip',
    'pardon',
    'pardon-ip',
    'whitelist',
    'reload',
    'stop',
    'kill',
    'execute',
    'datapack',
    'function',
    'forceload',
    'save-off',
    'save-on',
    'setidletimeout',
    'transfer',
    'debug',
]);

/** token 进程内缓存，过期/401 时重登；重启后先从 simpfun-token.json 复用 */
let tokenCache = { token: '', account: '' };
let loginInflight = null;

export function createServerCmdTool(getConfig) {
    return defineTool({
        name: 'server_cmd',
        description:
            '在 MC 服务器控制台里执行一条指令（走简幻欢面板控制台，等于在后台终端里敲）。\n' +
            '**谁能用**：\n' +
            '- 只读查询谁都能问：`list` 谁在线、`seed` 种子、`tps`、`time query daytime`、`difficulty`、`gamerule <名字>`（只查值）、`whitelist list`、`banlist`。玩家问「有人在线吗」「现在几点」「种子多少」直接查。\n' +
            '- 改服务器的一切（say/tp/give/time set/weather/kick/gamemode 等）**只有老大能用**，别人让你动手就拒绝，让他找老大。\n' +
            '- 危险指令（op/deop/ban/pardon/whitelist 增删/reload/stop/kill/execute/function/datapack 等）**老大也要两步确认**：先不带 `confirm` 调一次（只登记、不动服务器），等你把「准备执行什么」告诉他、他明确回一句确认之后，再带 `confirm: true` 调第二次。他没回就不许执行，也不许替他确认。\n' +
            '指令不用带开头的 `/`，一行一条，不要塞换行。\n' +
            '⚠️ **这个工具返回的内容老大看不到**。每一步做完都要用 send_qq_message 把结果发出去（查到几个人、指令回显是什么），只写一句文字不调发送等于没回。',
        parameters: {
            command: {
                type: 'string',
                required: true,
                description: '要执行的指令，比如 list、time query daytime、say 开饭了、tp Steve Alex。不要带 /。',
            },
            confirm: {
                type: 'boolean',
                description: '只有危险指令才用。老大在你发起之后又发了确认消息，才传 true。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) return [{ type: 'text', text: v?.error || '没执行成功' }];
                return [{ type: 'text', text: v.summary || '已执行' }];
            },
        },
        execute: async (args, exec) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const admins = (config?.admins || []).map(String);

            const command = normalizeCommand(args?.command);
            if (!command.ok) return toLosslessJson({ ok: false, error: command.error });

            const speaker = resolveSpeaker(ctx, exec);
            const isAdmin = Boolean(speaker) && admins.includes(speaker);
            const readOnly = isReadOnly(command.value);
            const dangerous = isDangerous(command.value);

            if (!isAdmin && !readOnly) {
                return toLosslessJson({
                    ok: false,
                    error: '这条指令只有老大能让我执行。你要是想查服务器状态，问我「谁在线」「现在几点」就行。',
                });
            }

            const secret = readSecret(ctx);
            if (secret.error) return toLosslessJson({ ok: false, error: secret.error });

            const peer = normalizePeer(String(exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || ''));

            // 只读 / 老大直说的普通指令：直接执行
            if (!isAdmin || !dangerous) {
                const res = await runConsoleCommand(secret, command.value);
                if (!res.ok) return toLosslessJson({ ok: false, error: res.error });
                return toLosslessJson({
                    ok: true,
                    command: command.value,
                    read_only: readOnly,
                    lines: res.lines,
                    summary: formatResult(command.value, res),
                    reminder: '回显老大看不到，要用 send_qq_message 把结果发出去。',
                });
            }

            // 危险指令：两步确认
            const pending = readPending(ctx);

            if (args.confirm !== true) {
                writePending(ctx, {
                    peer,
                    user: speaker,
                    command: command.value,
                    at: Date.now(),
                    trigger_msg_id: currentInboundMsgId(ctx, peer),
                });
                const status = await fetchDetail(secret);
                return toLosslessJson({
                    ok: true,
                    stage: 'need_confirm',
                    command: command.value,
                    summary:
                        `已经登记「${command.value}」，还没执行。` +
                        (status.ok ? `\n现在：${formatDetail(status.data)}` : '') +
                        '\n要真执行，等老大回一句确认，10 分钟内有效。',
                    reminder: '这一步只是登记。老大看不到这个结果，必须用 send_qq_message 告诉他「准备执行什么、等他确认」。',
                });
            }

            if (!pending.ok) {
                return toLosslessJson({ ok: false, error: '没有待确认的指令，先不带 confirm 调一次发起。' });
            }
            const p = pending.value;
            if (Date.now() - p.at > PENDING_TTL_MS) {
                clearPending(ctx);
                return toLosslessJson({ ok: false, error: '上次的确认过期了（超过 10 分钟），重新发起一次。' });
            }
            if (p.peer !== peer || p.user !== speaker || p.command !== command.value) {
                return toLosslessJson({
                    ok: false,
                    error: `当前待确认的是「${p.command}」，跟你这次要执行的「${command.value}」对不上，重新发起。`,
                });
            }
            if (!hasNewerAdminMessage(ctx, peer, speaker, p)) {
                return toLosslessJson({
                    ok: false,
                    error: '还没看到老大确认。真的没回，就别执行，也别替他确认。',
                });
            }

            clearPending(ctx);
            const res = await runConsoleCommand(secret, command.value);
            if (!res.ok) return toLosslessJson({ ok: false, error: res.error });
            return toLosslessJson({
                ok: true,
                stage: 'executed',
                command: command.value,
                lines: res.lines,
                summary: formatResult(command.value, res),
                reminder: '执行结果老大看不到，必须用 send_qq_message 告诉他。',
            });
        },
    });
}

/* -------------------------------- 指令分类 -------------------------------- */

function normalizeCommand(raw) {
    let s = String(raw ?? '').trim();
    if (!s) return { ok: false, error: '指令是空的' };
    if (s.startsWith('/')) s = s.slice(1).trim();
    if (/[\r\n]/.test(s)) return { ok: false, error: '一次只能一条指令，不要带换行' };
    if (s.length > 256) return { ok: false, error: '指令太长了（上限 256 字符）' };
    return { ok: true, value: s };
}

function headOf(command) {
    return String(command).trim().split(/\s+/)[0].toLowerCase();
}

function isReadOnly(command) {
    const s = String(command).trim();
    return READONLY_RULES.some((re) => re.test(s));
}

function isDangerous(command) {
    if (DANGEROUS_HEADS.has(headOf(command))) return true;
    // 同名插件下会改状态的子指令：光看第一个词分不出来，单独用整句匹配
    return DANGEROUS_RULES.some((re) => re.test(String(command).trim()));
}

/* ---------------------------------- 凭证 ---------------------------------- */

function readSecret(ctx) {
    const file = resolveDshPath(ctx?.dshHome, SECRET_REL);
    try {
        const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
        const cfg = JSON.parse(raw);
        if (!cfg?.username || !cfg?.password) {
            return { error: `凭证文件缺 username/password：${file}` };
        }
        return {
            apiBase: String(cfg.api_base || 'https://api.simpfun.cn').replace(/\/+$/, ''),
            username: String(cfg.username),
            password: String(cfg.password),
            instanceId: String(cfg.instance_id || ''),
            tokenFile: resolveDshPath(ctx?.dshHome, TOKEN_FILE_REL),
        };
    }
    catch (err) {
        return { error: `读不到面板凭证：${err?.message || err}` };
    }
}

/* --------------------------------- 面板接口 -------------------------------- */

async function login(secret) {
    const cacheKey = `${secret.apiBase}|${secret.username}`;
    if (tokenCache.token && tokenCache.account === cacheKey) return { ok: true, token: tokenCache.token };
    if (loadTokenFromDisk(secret)) return { ok: true, token: tokenCache.token };
    if (!loginInflight) {
        loginInflight = doLogin(secret, cacheKey).finally(() => { loginInflight = null; });
    }
    return loginInflight;
}

async function doLogin(secret, cacheKey) {
    const body = new URLSearchParams({ username: secret.username, passwd: secret.password });
    const res = await request(secret.apiBase + '/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            accept: 'application/json',
        },
        body: String(body),
    });
    if (!res.ok) return res;
    const json = res.json;
    if (json?.code === 429) return { ok: false, error: '面板登录被限流（429），等一两分钟再试' };
    if (json?.code !== 200 || !json?.token) {
        return { ok: false, error: `面板登录失败：${json?.msg || '没有返回 token'}` };
    }
    tokenCache = { token: json.token, account: cacheKey };
    saveTokenToDisk(secret, cacheKey, json.token);
    return { ok: true, token: json.token };
}

function loadTokenFromDisk(secret) {
    try {
        const raw = fs.readFileSync(secret.tokenFile, 'utf8').replace(/^\uFEFF/, '');
        const saved = JSON.parse(raw);
        const cacheKey = `${secret.apiBase}|${secret.username}`;
        if (saved?.account === cacheKey && saved?.token) {
            tokenCache = { token: String(saved.token), account: cacheKey };
            return true;
        }
    }
    catch { /* 没文件 / 坏了都当没有 */ }
    return false;
}

function saveTokenToDisk(secret, account, token) {
    try {
        fs.mkdirSync(pathDir(secret.tokenFile), { recursive: true });
        fs.writeFileSync(secret.tokenFile, JSON.stringify({ account, token, at: Date.now() }), 'utf8');
    }
    catch { /* 存不下不影响用 */ }
}

function clearTokenCache() {
    tokenCache = { token: '', account: '' };
}

function pathDir(file) {
    const i = Math.max(file.lastIndexOf('\\'), file.lastIndexOf('/'));
    return i > 0 ? file.slice(0, i) : '.';
}

async function apiGet(secret, path, retried = false) {
    const auth = await login(secret);
    if (!auth.ok) return auth;
    const res = await request(`${secret.apiBase}${path}`, {
        method: 'GET',
        cache: 'no-cache',
        headers: { accept: 'application/json', Authorization: auth.token },
    });
    if (!res.ok) return res;
    if ((res.json?.code === 401 || res.json?.code === 403) && !retried) {
        clearTokenCache();
        return apiGet(secret, path, true);
    }
    return { ok: true, json: res.json };
}

async function fetchDetail(secret) {
    if (!secret.instanceId) return { ok: false, error: '凭证文件里没有 instance_id' };
    const res = await apiGet(secret, `/api/ins/${secret.instanceId}/detail`);
    if (!res.ok) return res;
    if (res.json?.code !== 200) return { ok: false, error: `面板回 ${res.json?.code}：${res.json?.msg || '取不到实例状态'}` };
    return { ok: true, data: res.json.data || {} };
}

async function request(url, init) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), HTTP_TIMEOUT_MS);
    try {
        const res = await fetch(url, { ...init, signal: ctrl.signal });
        const text = await res.text();
        let json = null;
        if (text) {
            try { json = JSON.parse(text); } catch { /* 非 JSON */ }
        }
        if (!res.ok && !json) return { ok: false, error: `面板 HTTP ${res.status}` };
        return { ok: true, json: json || { code: res.ok ? 200 : res.status, msg: text.slice(0, 200) } };
    }
    catch (err) {
        return { ok: false, error: err?.name === 'AbortError' ? '面板接口超时（15 秒）' : `连不上面板：${err?.message || err}` };
    }
    finally {
        clearTimeout(timer);
    }
}

/* ------------------------------ 控制台 WebSocket ----------------------------- */

async function runConsoleCommand(secret, command) {
    if (!secret.instanceId) return { ok: false, error: '凭证文件里没有 instance_id' };
    const wsInfo = await apiGet(secret, `/api/ins/${secret.instanceId}/ws`);
    if (!wsInfo.ok) return wsInfo;
    if (wsInfo.json?.code !== 200) {
        return { ok: false, error: `面板没给控制台地址（code ${wsInfo.json?.code}）：${wsInfo.json?.msg || '未知'}` };
    }
    const socketUrl = wsInfo.json?.data?.socket;
    const wsToken = wsInfo.json?.data?.token;
    if (!socketUrl || !wsToken) return { ok: false, error: '面板返回里没有控制台地址或 token' };

    return await new Promise((resolve) => {
        const lines = [];
        let settled = false;
        let authed = false;
        let sentAt = 0;
        let ws = null;
        let collectTimer = null;
        const totalTimer = setTimeout(() => finish(okResult(lines, command)), 16000);
        const connectTimer = setTimeout(() => finish({ ok: false, error: '连面板控制台超时' }), CONNECT_TIMEOUT_MS);

        const finish = (result) => {
            if (settled) return;
            settled = true;
            clearTimeout(totalTimer);
            clearTimeout(connectTimer);
            clearTimeout(collectTimer);
            try { ws?.removeAllListeners?.(); ws?.close(); } catch { }
            resolve(result);
        };

        try {
            ws = new WebSocket(socketUrl, { handshakeTimeout: CONNECT_TIMEOUT_MS });
        }
        catch (err) {
            finish({ ok: false, error: `建连接失败：${err?.message || err}` });
            return;
        }

        ws.on('open', () => {
            clearTimeout(connectTimer);
            try { ws.send(JSON.stringify({ event: 'auth', args: [wsToken] })); } catch { }
        });

        ws.on('message', (raw) => {
            let m;
            try { m = JSON.parse(String(raw)); } catch { return; }
            if (m?.event === 'auth success') {
                authed = true;
                clearTimeout(connectTimer);
                setTimeout(() => {
                    if (settled) return;
                    sentAt = Date.now();
                    try { ws.send(JSON.stringify({ event: 'send command', args: [command] })); } catch { }
                }, 150);
                collectTimer = setTimeout(() => finish(okResult(lines, command)), COLLECT_MS + 200);
                return;
            }
            if (m?.event === 'console output' && sentAt) {
                const text = Array.isArray(m.args) ? m.args.join('') : String(m.args ?? '');
                for (const line of text.split(/\r?\n/)) {
                    const cleaned = cleanLine(line);
                    if (cleaned) lines.push(cleaned);
                }
            }
        });

        ws.on('error', (err) => {
            finish({ ok: false, error: `控制台连接出错：${err?.message || err}` });
        });

        ws.on('close', () => {
            if (settled) return;
            if (!authed) finish({ ok: false, error: '面板控制台还没握手就断了，可能是服务器没开' });
            else finish(okResult(lines, command));
        });
    });
}

function okResult(lines, command) {
    return { ok: true, lines: trimLines(lines, command) };
}

function cleanLine(line) {
    return String(line)
        .replace(/\u001b\[[0-9;]*m/g, '')
        .replace(/^\[\d{2}:\d{2}:\d{2}\]\s+\[[^\]]+\]\s*(\[[^\]]+\]:?\s*)?/, '')
        .trim();
}

function trimLines(lines, command) {
    const echo = String(command).trim();
    const out = [];
    for (const line of lines) {
        if (!line || line === echo || line === `> ${echo}`) continue;
        out.push(line.length > MAX_LINE_CHARS ? line.slice(0, MAX_LINE_CHARS) + '…' : line);
        if (out.length >= MAX_LINES) break;
    }
    return out;
}

function formatResult(command, res) {
    const lines = res.lines || [];
    if (!lines.length) return `指令「${command}」发出去了，服务器没回显（有些指令本来就没输出）。`;
    return `执行「${command}」，服务器回：\n${lines.join('\n')}`;
}

/* -------------------------------- 状态 / 待确认 ------------------------------- */

function formatDetail(data) {
    const map = { running: '运行中', stopped: '已停止', starting: '启动中', stopping: '关闭中', restarting: '重启中' };
    const st = map[data?.status] || data?.status || '状态不明';
    return `${data?.name || '实例'}：${st}`;
}

function readPending(ctx) {
    try {
        const raw = ctx?.db?.getPluginConfig?.(PENDING_KEY);
        if (!raw) return { ok: false };
        const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!value || typeof value !== 'object') return { ok: false };
        return { ok: true, value };
    }
    catch {
        return { ok: false };
    }
}

function writePending(ctx, value) {
    try { ctx?.db?.setPluginConfig?.(PENDING_KEY, JSON.stringify(value)); } catch { /* 记不下就别执行 */ }
}

function clearPending(ctx) {
    try { ctx?.db?.setPluginConfig?.(PENDING_KEY, ''); } catch { /* ignore */ }
}

function currentInboundMsgId(ctx, peer) {
    try {
        const getter = ctx?.inboundMsgIdGetter;
        return typeof getter === 'function' && peer ? getter(peer) : undefined;
    }
    catch {
        return undefined;
    }
}

function hasNewerAdminMessage(ctx, peer, speaker, pending) {
    const msgId = currentInboundMsgId(ctx, peer);
    if (msgId === undefined || msgId === null) return false;
    if (pending.trigger_msg_id !== undefined && pending.trigger_msg_id !== null &&
        String(msgId) === String(pending.trigger_msg_id)) {
        return false;
    }
    try {
        const record = ctx?.db?.getMessage?.(msgId);
        if (!record) return false;
        if (String(record.user_id ?? '') !== String(speaker)) return false;
        if (record.self) return false;
        const t = Number(record.time || 0);
        if (t && t < pending.at) return false;
        return true;
    }
    catch {
        return false;
    }
}

/* ---------------------------------- 发言人 --------------------------------- */

function resolveSpeaker(ctx, exec) {
    const raw = exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || '';
    const peer = normalizePeer(String(raw));
    try {
        const getter = ctx?.inboundMsgIdGetter;
        const msgId = typeof getter === 'function' && peer ? getter(peer) : undefined;
        if (msgId !== undefined && msgId !== null && ctx?.db?.getMessage) {
            const record = ctx.db.getMessage(msgId);
            const uid = record?.user_id;
            if (uid !== undefined && uid !== null && String(uid) !== '') {
                return String(uid).trim();
            }
        }
    }
    catch { /* 落到兜底 */ }
    // 轮询唤醒没有 inbound 消息 id：用这一批未回复消息里最后一条的发送者认人
    try {
        const hint = ctx?.speakerHintGetter;
        const hinted = typeof hint === 'function' && peer ? hint(peer) : undefined;
        if (hinted !== undefined && hinted !== null && String(hinted).trim() !== '') {
            return String(hinted).trim();
        }
    }
    catch { /* 落到兜底 */ }
    const direct = ctx?.from_user ?? ctx?.userId ?? ctx?.user_id;
    return direct === undefined || direct === null ? '' : String(direct).trim();
}

function normalizePeer(peer) {
    const g = String(peer).match(/^qq-group-([^-]+)/);
    if (g) return `group_${g[1]}`;
    const u = String(peer).match(/^qq-user-([^-]+)/);
    if (u) return `user_${u[1]}`;
    return String(peer);
}
