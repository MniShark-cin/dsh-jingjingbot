/**
 * dsh-napcat-bridge: 游戏内聊天桥 (mc_chat)
 *
 * 目的：老大在 MC 聊天栏里说话，鲸鲸也能"听见"，并能在游戏里回一句。
 *
 * 通道：跟 server_cmd 同一个简幻欢面板控制台 WebSocket（wss://simpfun.cn:1011/...）。
 *   1. 服务端会往这条 WS 推所有控制台输出，玩家聊天在日志里长这样：
 *        [22:18:32] [Server thread/INFO] [minecraft/MinecraftServer]: <exampleUser> 鲸鲸 在吗？
 *   2. 因此只要挂一条常驻 WS（被动旁听，不敲指令）就能拿到聊天。
 *   3. 回话走同一条 WS 发 `tellraw`（全服或指定玩家）。
 *
 * 触发策略（老大 2026-11-26 晚定）：
 *   - 任何人叫「鲸鲸 / 小鲸鱼 / 哦鲸鲸」就唤醒；没人叫就不插嘴（省钱）。
 *   - 她说完整句后 45 秒内，别人接着说的都算"接着聊"。
 *   - 01:00–08:00 免打扰（跟 QQ 那边一致）。
 *   - 一次唤醒攒 2 秒，把最近 12 行一起给她看。
 *
 * 配置：<dshHome>/napcat/mc-chat.json（可缺省，缺省用下面的 DEFAULT_CONFIG）。
 * 凭证：复用 <dshHome>/napcat/secret/simpfun.json 和 simpfun-token.json。
 */
import * as fs from 'node:fs';
import WebSocket from 'ws';
import { resolveDshPath } from '../utils/path.js';
import { isNightDnd as isNightDndShared } from '../utils/dnd.js';

const SECRET_REL = 'JINGJINGbot/secret/simpfun.json';
const TOKEN_FILE_REL = 'JINGJINGbot/secret/simpfun-token.json';
const CONFIG_REL = 'JINGJINGbot/mc-chat.json';

const HTTP_TIMEOUT_MS = 15000;
const CONNECT_TIMEOUT_MS = 8000;
const SUPERVISE_MS = 15000;
const DEAD_GAP_MS = 90000;
const MAX_BUFFER = 80;
const MAX_SEND_CHARS = 120;
const SEND_MIN_GAP_MS = 2500;
const SEND_WINDOW_MS = 5 * 60 * 1000;
const SEND_WINDOW_MAX = 8;
const WAKE_MEMORY_MS = 90 * 1000;

export const DEFAULT_CONFIG = {
    enabled: true,
    group_peer: 'qq-group-700000002',
    dnd: true,
    wake_names: ['鲸鲸', '小鲸鱼', '哦鲸鲸'],
    prefix: '[鲸鲸] ',
    context_lines: 12,
    collect_ms: 2000,
    min_gap_ms: 10000,
    convo_window_ms: 45000,
};

const CHAT_RE = /^<([A-Za-z0-9_]{1,24})>\s?(.*)$/;

/**
 * 创建游戏内聊天桥。
 * @param {object} opts
 * @param {string} opts.dshHome
 * @param {{info?:Function,warn?:Function,debug?:Function}} opts.logger
 * @param {(payload:{peer:string,lines:Array<{name:string,text:string,at:number,self:boolean}>,at:number})=>Promise<void>} opts.dispatch
 */
export function createMcChatService({ dshHome, logger, dispatch }) {
    const log = {
        info: (msg) => logger?.info?.(`[McChat] ${msg}`),
        warn: (msg) => logger?.warn?.(`[McChat] ${msg}`),
    };
    const state = {
        stopped: true,
        connecting: false,
        authed: false,
        sock: null,
        config: { ...DEFAULT_CONFIG },
        buffer: [],
        pending: null,
        pendingTimer: null,
        lastDispatchAt: 0,
        lastWakeAt: 0,
        lastWakePeer: '',
        lastMsgAt: 0,
        convoUntil: 0,
        lastSendAt: 0,
        sendTimes: [],
        superviseTimer: null,
        watchTimer: null,
        status: '',
        lastError: '',
    };
    let tokenCache = { token: '', account: '' };

    /* ------------------------------- 配置 / 凭证 ------------------------------- */

    function readConfig() {
        const file = resolveDshPath(dshHome, CONFIG_REL);
        let raw;
        try {
            raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
        }
        catch {
            state.config = { ...DEFAULT_CONFIG };
            return state.config;
        }
        try {
            const parsed = JSON.parse(raw);
            const merged = { ...DEFAULT_CONFIG, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
            if (!/^qq-(group|user)-[0-9A-Za-z_-]+$/.test(String(merged.group_peer || ''))) {
                merged.group_peer = DEFAULT_CONFIG.group_peer;
            }
            if (!Array.isArray(merged.wake_names) || merged.wake_names.length === 0) {
                merged.wake_names = DEFAULT_CONFIG.wake_names.slice();
            }
            merged.wake_names = merged.wake_names.map((s) => String(s || '').trim()).filter(Boolean);
            merged.collect_ms = clamp(Number(merged.collect_ms) || DEFAULT_CONFIG.collect_ms, 500, 8000);
            merged.min_gap_ms = clamp(Number(merged.min_gap_ms) || DEFAULT_CONFIG.min_gap_ms, 3000, 120000);
            merged.convo_window_ms = clamp(Number(merged.convo_window_ms) || DEFAULT_CONFIG.convo_window_ms, 0, 600000);
            merged.context_lines = clamp(Number(merged.context_lines) || DEFAULT_CONFIG.context_lines, 3, 30);
            if (typeof merged.prefix !== 'string') merged.prefix = DEFAULT_CONFIG.prefix;
            state.config = merged;
        }
        catch {
            state.config = { ...DEFAULT_CONFIG };
        }
        return state.config;
    }

    function readSecret() {
        const file = resolveDshPath(dshHome, SECRET_REL);
        try {
            const cfg = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
            if (!cfg?.username || !cfg?.password) return { ok: false, error: '凭证文件缺 username/password' };
            return {
                ok: true,
                value: {
                    apiBase: String(cfg.api_base || 'https://api.simpfun.cn').replace(/\/+$/, ''),
                    username: String(cfg.username),
                    password: String(cfg.password),
                    instanceId: String(cfg.instance_id || ''),
                    tokenFile: resolveDshPath(dshHome, TOKEN_FILE_REL),
                },
            };
        }
        catch (err) {
            return { ok: false, error: `读不到面板凭证：${err?.message || err}` };
        }
    }

    /* --------------------------------- 面板接口 -------------------------------- */

    async function login(secret) {
        const key = `${secret.apiBase}|${secret.username}`;
        if (tokenCache.token && tokenCache.account === key) return { ok: true, token: tokenCache.token };
        try {
            const saved = JSON.parse(fs.readFileSync(secret.tokenFile, 'utf8').replace(/^\uFEFF/, ''));
            if (saved?.account === key && saved?.token) {
                tokenCache = { token: String(saved.token), account: key };
                return { ok: true, token: tokenCache.token };
            }
        }
        catch { /* 没缓存就重登 */ }
        const body = new URLSearchParams({ username: secret.username, passwd: secret.password });
        const res = await request(secret.apiBase + '/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded', accept: 'application/json' },
            body: String(body),
        });
        if (!res.ok) return res;
        const json = res.json;
        if (json?.code === 429) return { ok: false, error: '面板登录被限流（429）' };
        if (json?.code !== 200 || !json?.token) return { ok: false, error: `面板登录失败：${json?.msg || '没有返回 token'}` };
        tokenCache = { token: json.token, account: key };
        try {
            fs.mkdirSync(dirOf(secret.tokenFile), { recursive: true });
            fs.writeFileSync(secret.tokenFile, JSON.stringify({ account: key, token: json.token, at: Date.now() }), 'utf8');
        }
        catch { /* 存不下不影响用 */ }
        return { ok: true, token: json.token };
    }

    async function apiGet(secret, path, retried = false) {
        const auth = await login(secret);
        if (!auth.ok) return auth;
        const res = await request(`${secret.apiBase}${path}`, {
            method: 'GET',
            headers: { accept: 'application/json', Authorization: auth.token },
        });
        if (!res.ok) return res;
        if ((res.json?.code === 401 || res.json?.code === 403) && !retried) {
            tokenCache = { token: '', account: '' };
            return apiGet(secret, path, true);
        }
        return { ok: true, json: res.json };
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
            return { ok: true, json: json || { code: res.ok ? 200 : res.status, msg: String(text).slice(0, 200) } };
        }
        catch (err) {
            return { ok: false, error: err?.name === 'AbortError' ? '面板接口超时' : `连不上面板：${err?.message || err}` };
        }
        finally {
            clearTimeout(timer);
        }
    }

    /* ------------------------------- 常驻旁听连接 ------------------------------- */

    async function connect() {
        if (state.stopped || state.connecting || state.authed) return;
        // 上一次 openSocket 后没等到 auth success：先清掉旧连接，否则每 15 秒叠一个 WS
        if (state.sock) {
            dropSocket('重连前清掉没认证成功的旧连接');
        }
        state.connecting = true;
        try {
            const secret = readSecret();
            if (!secret.ok) {
                noteError(secret.error);
                return;
            }
            if (!secret.value.instanceId) {
                noteError('凭证里没有 instance_id');
                return;
            }
            const info = await apiGet(secret.value, `/api/ins/${secret.value.instanceId}/ws`);
            if (!info.ok) {
                noteError(info.error);
                return;
            }
            if (info.json?.code !== 200) {
                noteError(`面板没给控制台地址（code ${info.json?.code}）`);
                return;
            }
            const socketUrl = info.json?.data?.socket;
            const wsToken = info.json?.data?.token;
            if (!socketUrl || !wsToken) {
                noteError('面板返回里没有控制台地址或 token');
                return;
            }
            openSocket(socketUrl, wsToken);
        }
        catch (err) {
            noteError(err?.message || String(err));
        }
        finally {
            state.connecting = false;
        }
    }

    function openSocket(socketUrl, wsToken) {
        let ws;
        try {
            ws = new WebSocket(socketUrl, { handshakeTimeout: CONNECT_TIMEOUT_MS });
        }
        catch (err) {
            noteError(`建连接失败：${err?.message || err}`);
            return;
        }
        state.sock = ws;
        state.status = '';
        ws.on('open', () => {
            try { ws.send(JSON.stringify({ event: 'auth', args: [wsToken] })); } catch { }
        });
        ws.on('message', (raw) => {
            let m;
            try { m = JSON.parse(String(raw)); } catch { return; }
            state.lastMsgAt = Date.now();
            if (m?.event === 'auth success') {
                state.authed = true;
                state.lastError = '';
                log.info('控制台旁听已连上');
                return;
            }
            if (m?.event === 'status') {
                state.status = String(Array.isArray(m.args) ? m.args[0] : m.args || '');
                return;
            }
            if (m?.event !== 'console output') return;
            const text = Array.isArray(m.args) ? m.args.join('') : String(m.args ?? '');
            for (const line of text.split(/\r?\n/)) handleConsoleLine(line);
        });
        ws.on('error', (err) => noteError(`旁听连接出错：${err?.message || err}`));
        ws.on('close', () => {
            if (state.sock === ws) {
                state.sock = null;
                state.authed = false;
            }
        });
    }

    function dropSocket(reason) {
        const ws = state.sock;
        state.sock = null;
        state.authed = false;
        if (reason) log.warn(reason);
        try { ws?.removeAllListeners?.(); ws?.close(); } catch { }
    }

    /* --------------------------------- 聊天解析 -------------------------------- */

    function handleConsoleLine(raw) {
        const parsed = parseChatLine(raw);
        if (!parsed) return;
        onPlayerChat(parsed);
    }

    function onPlayerChat({ name, text }) {
        const entry = { name, text, at: Date.now(), self: false };
        pushBuffer(entry);
        const cfg = state.config;
        if (!cfg.enabled) return;
        if (cfg.dnd && isNightDnd()) return;
        if (!state.authed) return;
        const convo = Date.now() < state.convoUntil;
        if (!convo && !isAddressed(text, cfg.wake_names)) return;
        if (Date.now() - state.lastDispatchAt < cfg.min_gap_ms) return;
        if (state.pending) return;
        state.pending = { at: Date.now(), entry };
        state.pendingTimer = setTimeout(() => { void flushWake(); }, cfg.collect_ms);
        state.pendingTimer.unref?.();
    }

    async function flushWake() {
        state.pendingTimer = null;
        const pending = state.pending;
        state.pending = null;
        if (!pending || state.stopped) return;
        const cfg = state.config;
        const peer = cfg.group_peer;
        state.lastDispatchAt = Date.now();
        state.lastWakeAt = Date.now();
        state.lastWakePeer = peer;
        const lines = state.buffer.slice(-cfg.context_lines);
        try {
            await dispatch({ peer, lines, at: Date.now() });
            log.info(`已把 ${lines.length} 行游戏聊天递给鲸鲸（${pending.entry.name} 叫她）`);
        }
        catch (err) {
            log.warn(`唤醒失败：${err?.message || err}`);
        }
    }

    function pushBuffer(entry) {
        state.buffer.push(entry);
        if (state.buffer.length > MAX_BUFFER) state.buffer.splice(0, state.buffer.length - MAX_BUFFER);
    }

    /* --------------------------------- 往游戏里说 ------------------------------- */

    async function send(text, to) {
        const cfg = state.config;
        if (!cfg.enabled) return { ok: false, error: '游戏内聊天没开' };
        const msg = sanitizeOutgoing(text);
        if (!msg) return { ok: false, error: '内容是空的' };
        const target = normalizeTarget(to);
        if (!target.ok) return { ok: false, error: target.error };
        if (!state.authed || !state.sock || state.sock.readyState !== WebSocket.OPEN) {
            return { ok: false, error: '现在没连上控制台（服务器可能没开），这句话没发出去' };
        }
        const now = Date.now();
        if (now - state.lastSendAt < SEND_MIN_GAP_MS) {
            return { ok: false, error: '刚说完一句，缓一下再说' };
        }
        state.sendTimes = state.sendTimes.filter((t) => now - t < SEND_WINDOW_MS);
        if (state.sendTimes.length >= SEND_WINDOW_MAX) {
            return { ok: false, error: '游戏里说太多了，等一下再开口' };
        }
        const json = JSON.stringify([
            { text: String(cfg.prefix || ''), color: 'aqua' },
            { text: msg },
        ]);
        const command = `tellraw ${target.value} ${json}`;
        try {
            state.sock.send(JSON.stringify({ event: 'send command', args: [command] }));
        }
        catch (err) {
            return { ok: false, error: `发不出去：${err?.message || err}` };
        }
        state.lastSendAt = now;
        state.sendTimes.push(now);
        state.convoUntil = now + cfg.convo_window_ms;
        pushBuffer({ name: '鲸鲸', text: msg, at: now, self: true });
        return { ok: true, target: target.value === '@a' ? 'all' : target.value, text: msg };
    }

    /* ---------------------------------- 生命周期 -------------------------------- */

    function start() {
        if (!state.stopped) return;
        state.stopped = false;
        readConfig();
        log.info(`已启动（${state.config.enabled ? '开关开' : '开关关'}）`);
        state.superviseTimer = setInterval(() => { void supervise(); }, SUPERVISE_MS);
        state.superviseTimer.unref?.();
        state.watchTimer = setInterval(() => {
            if (!state.authed) return;
            if (Date.now() - state.lastMsgAt > DEAD_GAP_MS) dropSocket('旁听连接 90 秒没动静，重连');
        }, SUPERVISE_MS);
        state.watchTimer.unref?.();
        void supervise();
    }

    async function supervise() {
        if (state.stopped) return;
        readConfig();
        if (!state.config.enabled) {
            if (state.authed) dropSocket('开关关掉，断开旁听');
            return;
        }
        if (state.authed) return;
        await connect();
    }

    function stop() {
        state.stopped = true;
        if (state.superviseTimer) clearInterval(state.superviseTimer);
        if (state.watchTimer) clearInterval(state.watchTimer);
        if (state.pendingTimer) clearTimeout(state.pendingTimer);
        state.superviseTimer = null;
        state.watchTimer = null;
        state.pendingTimer = null;
        state.pending = null;
        dropSocket();
    }

    function noteError(msg) {
        if (state.lastError === msg) return;
        state.lastError = msg;
        log.warn(msg);
    }

    return {
        start,
        stop,
        send,
        isReady: () => Boolean(state.authed && state.sock),
        recentlyWoken: (peer, ms = WAKE_MEMORY_MS) => Boolean(peer) &&
            canonicalPeer(state.lastWakePeer) === canonicalPeer(peer) &&
            Date.now() - state.lastWakeAt < ms,
        getRecent: (n = 10) => state.buffer.slice(-Math.max(1, n)).map((e) => ({ ...e })),
        getStatus: () => ({
            enabled: state.config.enabled,
            connected: Boolean(state.authed),
            status: state.status,
            buffered: state.buffer.length,
            last_wake_at: state.lastWakeAt,
        }),
    };
}

/* ---------------------------------- 工具函数 --------------------------------- */

export function parseChatLine(raw) {
    let s = String(raw ?? '').replace(/\u001b\[[0-9;]*m/g, '').trim();
    if (!s) return null;
    const idx = s.indexOf('<');
    if (idx > 0) {
        const head = s.slice(0, idx);
        if (/^(\[[^\]]*\]\s*)+:?\s*$/.test(head)) s = s.slice(idx);
    }
    const m = CHAT_RE.exec(s);
    if (!m) return null;
    const name = m[1];
    const text = String(m[2] || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
    if (!text) return null;
    return { name, text };
}

export function isAddressed(text, names) {
    const s = String(text || '');
    const list = Array.isArray(names) && names.length ? names : DEFAULT_CONFIG.wake_names;
    return list.some((n) => s.includes(n));
}

export function isNightDnd(now = new Date()) {
    // 统一走 utils/dnd.js（11-26 三份 copy 不同步，|| 写成全天静音）
    return isNightDndShared(now);
}

export function sanitizeOutgoing(text) {
    const s = String(text ?? '')
        .replace(/\u00a7./g, '')
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (s.length <= MAX_SEND_CHARS) return s;
    return s.slice(0, MAX_SEND_CHARS - 1) + '…';
}

function normalizeTarget(to) {
    const raw = String(to ?? '').trim();
    if (!raw || raw.toLowerCase() === 'all' || raw === '@a' || raw === '全服') {
        return { ok: true, value: '@a' };
    }
    if (!/^[A-Za-z0-9_]{1,24}$/.test(raw)) {
        return { ok: false, error: '玩家 ID 不像游戏里的名字' };
    }
    return { ok: true, value: raw };
}

function dirOf(file) {
    const i = Math.max(file.lastIndexOf('\\'), file.lastIndexOf('/'));
    return i > 0 ? file.slice(0, i) : '.';
}

/**
 * 把各种写法的 peer 归一成一个样子再比：
 *   qq-group-700000002 / group_700000002 / qq-group-700000002-10-51de4f → group_700000002
 * 2026-11-26 的坑：唤醒时记的是配置里的 qq-group-…，工具里算出来是 group_…，直接比字符串永远不等，
 * 害得她在游戏里想回话却被当成「群里别人指挥」拒了。
 */
export function canonicalPeer(peer) {
    const s = String(peer ?? '').trim();
    const g = s.match(/^(?:qq-)?group[-_]([0-9A-Za-z]+)/);
    if (g) return `group_${g[1]}`;
    const u = s.match(/^(?:qq-)?user[-_]([0-9A-Za-z]+)/);
    if (u) return `user_${u[1]}`;
    return s;
}

function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
}

export const __testing = { parseChatLine, isAddressed, isNightDnd, sanitizeOutgoing, normalizeTarget, canonicalPeer };
