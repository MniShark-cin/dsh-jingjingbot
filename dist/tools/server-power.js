/**
 * dsh-napcat-bridge: 简幻欢面板开关服 (server_power)
 *
 * 走面板自己的内部接口（https://api.simpfun.cn），不是模拟点网页：
 *   GET  /api/ins/<id>/detail           实例状态
 *   GET  /api/ins/<id>/power?action=..  start / stop / restart / kill
 *   POST /api/auth/login                username+passwd 换 token（60 秒有效？实际按过期重登）
 * 认证头上就是裸 token（面板前端也这么发，不带 Bearer）。
 *
 * 安全设计：
 *   1. 只认 admins 白名单（老大），别人一律硬拒。
 *   2. 两步确认：第一次调用只登记，不执行；老大之后**又发了一条新消息**才算确认，
 *      才会真的调面板。模型自己脑补「老大同意了」骗不过去 —— 校验的是消息表里
 *      确认时间之后、同一 peer 下、同一 user 的真实入站消息。
 * 凭证放 <dshHome>/JINGJINGbot/secret/simpfun.json，不进代码。
 */
import * as fs from 'node:fs';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { resolveDshPath } from '../utils/path.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const SECRET_REL = 'JINGJINGbot/secret/simpfun.json';
const TOKEN_FILE_REL = 'JINGJINGbot/secret/simpfun-token.json';
const PENDING_KEY = 'server_power_pending';
const PENDING_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 15000;

/** action → 人话 */
const ACTION_LABEL = {
    start: '开服',
    stop: '关服',
    restart: '重启',
    kill: '强制关服',
    status: '查状态',
};
/** 会造成影响、必须两步确认的动作 */
const NEEDS_CONFIRM = new Set(['start', 'stop', 'restart', 'kill']);

/** token 进程内缓存，过期/401 时重登；重启后先从 simpfun-token.json 复用 */
let tokenCache = { token: '', account: '' };
let loginInflight = null;

export function createServerPowerTool(getConfig) {
    return defineTool({
        name: 'server_power',
        description:
            '开/关/重启 MC 服务器（走简幻欢面板接口）。**只有老大能用**，别人让你动手时必须拒绝并让他找老大。\n' +
            'action：`status` 只读查实例状态；`start` 开服；`stop` 关服；`restart` 重启；`kill` 强制关服（几乎不用，除非卡死关不掉）。\n' +
            '**必须两步，不许跳**：\n' +
            '1. 老大说「关个服」「重启一下」时，先不带 `confirm` 调一次 —— 这一步只登记、不动服务器，返回里带当前状态和在线情况，你把状态如实告诉老大，然后等他回话。\n' +
            '2. 只有老大明确回了一句「确认 / 关吧 / 开吧 / 确认重启」（而且是 @ 你的新消息，群里算）之后，才带 `confirm: true` 再调一次，这时才真的执行。\n' +
            '他没回、或者只是问了句「关了会怎样」，都算没确认，不许自己替他确认。确认超过 10 分钟失效，要重新发起。\n' +
            '`status` 不需要确认，随时能查。\n' +
            '⚠️ **这个工具返回的任何内容老大都看不到**（「已登记」「已执行」「查到的状态」都一样）。' +
            '每一步做完，你都必须自己再调 send_qq_message 把结果说给他；只写一句文字不调发送，等于没回，他看着像死机。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                description: '操作：status（只读）/ start / stop / restart / kill',
            },
            confirm: {
                type: 'boolean',
                description: '只有老大在你发起之后又发了确认消息，才传 true。不确定就别传。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return [{ type: 'text', text: v?.error || '面板没给结果' }];
                }
                return [{ type: 'text', text: v.summary || '已处理' }];
            },
        },
        execute: async (args, exec) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const admins = (config?.admins || []).map(String);

            const speaker = resolveSpeaker(ctx, exec);
            if (!speaker) {
                return toLosslessJson({
                    ok: false,
                    error: '这一轮我认不出是谁在说话（普通群消息拿不到发送者）。要开关服，在群里 @ 我 再说。',
                });
            }
            if (!admins.includes(speaker)) {
                return toLosslessJson({ ok: false, error: '只有老大能开关服务器' });
            }

            const action = String(args.action || '').trim().toLowerCase();
            if (!ACTION_LABEL[action]) {
                return toLosslessJson({ ok: false, error: `不认识的操作 ${action}，只能是 status/start/stop/restart/kill` });
            }

            const secret = readSecret(ctx);
            if (secret.error) return toLosslessJson({ ok: false, error: secret.error });

            const peer = normalizePeer(String(exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || ''));

            // 只读：查状态
            if (action === 'status') {
                const detail = await fetchDetail(secret);
                if (!detail.ok) return toLosslessJson({ ok: false, error: detail.error });
                return toLosslessJson({
                    ok: true,
                    summary: formatDetail(detail.data),
                    data: pickStatus(detail.data),
                    reminder: '这个结果老大看不到，要用 send_qq_message 发给他。',
                });
            }

            const pending = readPending(ctx);

            // 第一步：只登记
            if (args.confirm !== true) {
                const detail = await fetchDetail(secret);
                const current = detail.ok ? pickStatus(detail.data) : { error: detail.error };
                const now = Date.now();
                writePending(ctx, {
                    peer,
                    user: speaker,
                    action,
                    at: now,
                    trigger_msg_id: currentInboundMsgId(ctx, peer),
                });
                return toLosslessJson({
                    ok: true,
                    stage: 'need_confirm',
                    summary:
                        `已经登记「${ACTION_LABEL[action]}」，还没动服务器。\n` +
                        `现在：${detail.ok ? formatDetail(detail.data) : '状态取不到（' + detail.error + '）'}\n` +
                        `要执行就再回一句确认，10 分钟内有效。`,
                    current,
                    reminder: '这一步只是登记。老大看不到这个结果，必须用 send_qq_message 把「已登记 + 当前状态 + 等他确认」发给他。',
                });
            }

            // 第二步：校验确实是老大在「登记之后」又发了新消息
            if (!pending.ok) {
                return toLosslessJson({ ok: false, error: '没有待确认的操作，先不带 confirm 调一次发起。' });
            }
            const p = pending.value;
            if (Date.now() - p.at > PENDING_TTL_MS) {
                clearPending(ctx);
                return toLosslessJson({ ok: false, error: '上次的确认过期了（超过 10 分钟），重新发起一次。' });
            }
            if (p.peer !== peer || p.user !== speaker || p.action !== action) {
                return toLosslessJson({
                    ok: false,
                    error: `当前待确认的是「${ACTION_LABEL[p.action] || p.action}」，跟你这次要做的「${ACTION_LABEL[action]}」对不上，重新发起。`,
                });
            }
            const fresh = hasNewerAdminMessage(ctx, peer, speaker, p);
            if (!fresh) {
                return toLosslessJson({
                    ok: false,
                    error: '还没看到老大确认。真的没回，就别执行，也别替他确认。',
                });
            }

            // 真执行
            clearPending(ctx);
            const result = await powerAction(secret, action);
            if (!result.ok) {
                return toLosslessJson({ ok: false, error: result.error, panel_code: result.code });
            }
            // 面板下完指令后状态要过几秒才变，给个中性描述，别咬定已生效
            return toLosslessJson({
                ok: true,
                stage: 'executed',
                action,
                summary: `面板那边受理了「${ACTION_LABEL[action]}」：${result.msg || '已提交'}。状态要过几秒才变，过一会儿再查一次。`,
                panel: { code: result.code, msg: result.msg },
                reminder: '执行结果老大看不到，必须用 send_qq_message 告诉他，别只写文字。',
            });
        },
    });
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
            file,
            tokenFile: resolveDshPath(ctx?.dshHome, TOKEN_FILE_REL),
        };
    }
    catch (err) {
        return { error: `读不到面板凭证（${file}）：${err?.message || err}` };
    }
}

/* --------------------------------- 面板接口 -------------------------------- */

async function login(secret) {
    const cacheKey = `${secret.apiBase}|${secret.username}`;
    if (tokenCache.token && tokenCache.account === cacheKey) return { ok: true, token: tokenCache.token };
    // 进程重启后先试落盘的 token：面板 token 是长期有效的，能省一次登录（登录有 429 频率限制）
    if (loadTokenFromDisk(secret)) return { ok: true, token: tokenCache.token };
    // 同一时刻只允许一次登录，避免并发触发被限流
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
    if (json?.code === 429) {
        return { ok: false, error: '面板登录被限流（429），等一两分钟再试' };
    }
    if (json?.code !== 200 || !json?.token) {
        return { ok: false, error: `面板登录失败：${json?.msg || '没有返回 token'}` };
    }
    tokenCache = { token: json.token, account: cacheKey };
    saveTokenToDisk(secret, cacheKey, json.token);
    return { ok: true, token: json.token };
}

/* --------------------------- token 落盘（少登录用） -------------------------- */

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
    catch { /* 存不下不影响用，只是下次要重登 */ }
}

function clearTokenCache(secret) {
    tokenCache = { token: '', account: '' };
    try { fs.unlinkSync(secret.tokenFile); } catch { /* ignore */ }
}

function pathDir(file) {
    const i = Math.max(file.lastIndexOf('\\'), file.lastIndexOf('/'));
    return i > 0 ? file.slice(0, i) : '.';
}

async function apiGet(secret, path, params = {}, retried = false) {
    const auth = await login(secret);
    if (!auth.ok) return auth;
    const qs = new URLSearchParams(params);
    const url = `${secret.apiBase}${path}${qs.toString() ? '?' + qs : ''}`;
    const res = await request(url, {
        method: 'GET',
        cache: 'no-cache',
        headers: { accept: 'application/json', Authorization: auth.token },
    });
    if (!res.ok) return res;
    // token 过期：面板一般回 code 401
    if ((res.json?.code === 401 || res.json?.code === 403) && !retried) {
        clearTokenCache(secret);
        return apiGet(secret, path, params, true);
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

async function powerAction(secret, action) {
    if (!secret.instanceId) return { ok: false, error: '凭证文件里没有 instance_id' };
    const res = await apiGet(secret, `/api/ins/${secret.instanceId}/power`, { action });
    if (!res.ok) return res;
    const json = res.json || {};
    if (json.code !== 200) {
        return { ok: false, code: json.code, msg: json.msg, error: `面板拒绝：${json.msg || 'code ' + json.code}` };
    }
    return { ok: true, code: json.code, msg: json.msg };
}

async function request(url, init) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    try {
        const res = await fetch(url, { ...init, signal: ctrl.signal });
        const text = await res.text();
        let json = null;
        if (text) {
            try { json = JSON.parse(text); } catch { /* 非 JSON */ }
        }
        if (!res.ok && !json) {
            return { ok: false, error: `面板 HTTP ${res.status}` };
        }
        return { ok: true, json: json || { code: res.ok ? 200 : res.status, msg: text.slice(0, 200) } };
    }
    catch (err) {
        return { ok: false, error: err?.name === 'AbortError' ? '面板接口超时（15 秒）' : `连不上面板：${err?.message || err}` };
    }
    finally {
        clearTimeout(timer);
    }
}

/* --------------------------------- 状态展示 -------------------------------- */

function pickStatus(data) {
    if (!data || typeof data !== 'object') return {};
    return {
        id: data.id,
        name: data.name,
        status: data.status,
        state: data.state,
        have_task: data.have_task,
    };
}

function formatDetail(data) {
    const s = pickStatus(data);
    const map = { running: '运行中', stopped: '已停止', starting: '启动中', stopping: '关闭中', restarting: '重启中' };
    const st = map[s.status] || s.status || '状态不明';
    const task = s.have_task ? '（面板有任务在跑）' : '';
    return `${s.name || '实例'}：${st}${task}`;
}

/* -------------------------------- 待确认状态 ------------------------------- */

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

/**
 * 真正确认的判据：消息表里存在一条「登记之后」的入站消息，
 * 同一 peer、同一发送者（老大），且 msg_id 不是发起那条。
 * 这样模型不能靠「我觉得他同意了」骗过校验。
 */
function hasNewerAdminMessage(ctx, peer, speaker, pending) {
    const msgId = currentInboundMsgId(ctx, peer);
    if (msgId === undefined || msgId === null) return false;
    if (pending.trigger_msg_id !== undefined && pending.trigger_msg_id !== null &&
        String(msgId) === String(pending.trigger_msg_id)) {
        return false; // 还是发起时那条消息，没有新的确认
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
