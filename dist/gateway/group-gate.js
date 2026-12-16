/**
 * dsh-napcat-bridge: 群消息密度闸 (group-gate)
 *
 * 背景：11-28 要把她拉进一个有大量机器人（某大群）的大群（700000001）。
 * 那个群里 AI 之间互相回复会越聊越水，群主要求「消息密度被判定为 AI 刷屏的就别接」。
 * 判据是外部接口：POST 一段文本，回一个 score，>= 阈值（默认 98）视为信息密度过高 → 不接这一批。
 *
 * 口径（老大 2026-11-28 拍板）：
 *   - 只对这个新群生效（peers 白名单），主群不动。
 *   - 只管「主动接话」这一层：有人 @ 她 / 直呼 / 戳一戳 照回，那是真人明确找她，不经过这里。
 *   - 一批未回消息拼成一段判一次（省调用），>= 阈值整批不接。
 *   - 失败一律放行（超时 / 报错 / 不是 JSON / 拿不到 score）：接口不能把她变成哑巴。
 *   - 同一段文本判过就缓存（默认 30 分钟），不重复花钱。
 *   - 每次判定写一行日志（`napcat/group-gate.log`），用来事后看误杀。
 *
 * 配置：<dshHome>/JINGJINGbot/group-gate.json（热读，改完 5 秒内生效，不用重启）。
 *   key 只放这个文件，不进 profile、不进 AGENTS.md、不进记忆。
 *
 * 还有一件事也挂在这个文件上：新群的轮询间隔。
 *   interval_mins_by_peer: {"group_700000001": 1} → 这个群 1 分钟一轮，
 *   没列出来的群照旧用配置里的 proactive_interval_mins（主群是 0.1 = 6 秒）。
 */
import * as fs from 'node:fs';
import * as crypto from 'node:crypto';
import { resolveDshPath } from '../utils/path.js';

const CONFIG_REL = 'JINGJINGbot/group-gate.json';
const LOG_REL = 'JINGJINGbot/group-gate.log';
const CONFIG_TTL_MS = 5000;
const LOG_MAX_BYTES = 512 * 1024;

export const DEFAULT_CONFIG = {
    enabled: true,
    peers: [],
    url: 'https://deepsleep.chat/api/v1/developer/density',
    api_key: '',
    /**
     * 判分方向：
     *   'high' = 群主原话（score >= threshold 就不接）
     *   'low'  = 反过来（score <= threshold 才不接，用来只挡纯刷屏/口水）
     * 实测（11-28）：这个接口的 score 是「信息密度百分比」，100 = 全是实词、
     * 0 = 全是被判为废话的字（哈/呀/呢/哦/～）。它不区分人机：真人闲聊 62、
     * AI 互刷 72、AI 正经长答 100、纯刷屏 10。所以 'high' 会把正经话全挡掉。
     */
    mode: 'high',
    threshold: 98,
    timeout_ms: 1500,
    cache_ttl_ms: 30 * 60 * 1000,
    max_text_chars: 4000,
    /** peer → 分钟；没列出来的走全局 proactive_interval_mins */
    interval_mins_by_peer: {},
    /** 白名单群要不要参与「冷场冒泡」；机器人堆里冒泡很吵，默认不冒 */
    idle_wakeup: false,
    /**
     * 只做被动唤醒的群（不主动接话、不冒泡）：被 @ / 叫名字 / 戳才说话。
     * 机器人成堆的群里主动接话只会把八股和刷屏灌进上下文，密度 API 又判不出真假
     * （实测八股 74~99.6、真人也 50~100），所以最干净的做法是不主动听。
     */
    listen_only: [],
};

/**
 * peer 三种写法统一成 `group:<群号>` / `user:<QQ号>`：
 *   qq-group-700000001 / group_700000001 / group-700000001 → group:700000001
 */
export function normalizePeerKey(peer) {
    const raw = String(peer || '').trim().toLowerCase();
    if (!raw)
        return '';
    const stripped = raw.replace(/^qq[-_]/, '');
    return stripped
        .replace(/^group[-_:]/, 'group:')
        .replace(/^user[-_:]/, 'user:');
}

function num(value, fallback) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
}

/** 从接口返回里挖 score：score / data.score / result.score / density 都认，数字与数字字符串都认 */
export function extractScore(payload) {
    const candidates = [
        payload?.score,
        payload?.data?.score,
        payload?.result?.score,
        payload?.density,
        payload?.data?.density,
        payload?.result?.density,
    ];
    for (const value of candidates) {
        if (typeof value === 'number' && Number.isFinite(value))
            return value;
        if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
            return Number(value);
    }
    return Number.NaN;
}

/**
 * 把一批消息拼成送判的文本。写法贴近聊天记录，让「密度」判得准一点。
 */
export function buildGateText(config, messages) {
    const lines = [];
    for (const m of messages || []) {
        const content = typeof m?.content === 'string' ? m.content.trim() : '';
        if (!content)
            continue;
        const who = String(m?.from_name || m?.from_user || '').trim();
        lines.push(who ? `${who}: ${content}` : content);
    }
    const text = lines.join('\n').trim();
    const max = Math.max(200, num(config?.max_text_chars, 4000));
    return text.length > max ? text.slice(0, max) : text;
}

/**
 * 创建密度闸。
 * @param {object} opts
 * @param {string} opts.dshHome
 * @param {{info?:Function,warn?:Function,debug?:Function}} [opts.logger]
 */
export function createGroupGate({ dshHome, logger }) {
    const log = {
        info: (msg) => logger?.info?.(`[GroupGate] ${msg}`),
        warn: (msg) => logger?.warn?.(`[GroupGate] ${msg}`),
    };
    /** text hash → { at, score, suppressed } */
    const verdictCache = new Map();
    let loaded = { at: 0, mtimeMs: -1, config: { ...DEFAULT_CONFIG }, peers: new Set(), intervals: new Map() };
    let warnedNoKey = false;

    function configFile() {
        return resolveDshPath(dshHome, CONFIG_REL);
    }

    function applyPeers(config) {
        const peers = new Set();
        for (const item of Array.isArray(config.peers) ? config.peers : []) {
            const key = normalizePeerKey(item);
            if (key)
                peers.add(key);
        }
        return peers;
    }

    /** 按群覆盖的轮询间隔：配置里的键也要归一化（写 group_xxx / qq-group-xxx 都认） */
    function applyIntervals(config) {
        const map = new Map();
        const raw = config.interval_mins_by_peer;
        for (const [k, value] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
            const key = normalizePeerKey(k);
            const n = Number(value);
            if (key && Number.isFinite(n) && n > 0)
                map.set(key, n);
        }
        return map;
    }

    /** 热读配置：文件 mtime 变了才重解析；解析失败保留上一份（别因为写坏一个字符把闸关了） */
    function readConfig() {
        const now = Date.now();
        if (now - loaded.at < CONFIG_TTL_MS)
            return loaded;
        const file = configFile();
        let mtimeMs = -1;
        try {
            mtimeMs = fs.statSync(file).mtimeMs;
        }
        catch {
            loaded = { at: now, mtimeMs: -1, config: { ...DEFAULT_CONFIG }, peers: new Set(), intervals: new Map() };
            return loaded;
        }
        if (mtimeMs === loaded.mtimeMs) {
            loaded = { ...loaded, at: now };
            return loaded;
        }
        let parsed = null;
        try {
            const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
            parsed = JSON.parse(raw);
        }
        catch (err) {
            log.warn(`配置读不出来，沿用上一份（${String(err?.message || err)}）`);
            loaded = { ...loaded, at: now };
            return loaded;
        }
        if (!parsed || typeof parsed !== 'object') {
            loaded = { ...loaded, at: now };
            return loaded;
        }
        const config = { ...DEFAULT_CONFIG, ...parsed };
        config.mode = config.mode === 'low' ? 'low' : 'high';
        config.threshold = num(config.threshold, DEFAULT_CONFIG.threshold);
        config.timeout_ms = Math.max(200, num(config.timeout_ms, DEFAULT_CONFIG.timeout_ms));
        config.cache_ttl_ms = Math.max(0, num(config.cache_ttl_ms, DEFAULT_CONFIG.cache_ttl_ms));
        config.max_text_chars = Math.max(200, num(config.max_text_chars, DEFAULT_CONFIG.max_text_chars));
        if (!config.url || typeof config.url !== 'string')
            config.url = DEFAULT_CONFIG.url;
        if (!config.api_key || typeof config.api_key !== 'string')
            config.api_key = '';
        if (!config.interval_mins_by_peer || typeof config.interval_mins_by_peer !== 'object')
            config.interval_mins_by_peer = {};
        if (config.enabled && !config.api_key && !warnedNoKey) {
            warnedNoKey = true;
            log.warn('没配 api_key，密度闸会一直放行');
        }
        loaded = { at: now, mtimeMs, config, peers: applyPeers(config), intervals: applyIntervals(config) };
        return loaded;
    }

    function isGatedPeer(peer) {
        const state = readConfig();
        if (!state.config.enabled || state.peers.size === 0)
            return false;
        return state.peers.has(normalizePeerKey(peer));
    }

    /** 这个群用几分钟轮询；不在表里就返回调用方给的默认值 */
    function intervalMinsFor(peer, fallbackMins) {
        const state = readConfig();
        const key = normalizePeerKey(peer);
        const n = state.intervals.get(key);
        if (Number.isFinite(n) && n > 0)
            return n;
        return fallbackMins;
    }

    /** 白名单群要不要「冷场冒泡」（跟 enabled 无关：这是按群照顾，不是闸的一部分） */
    function idleAllowed(peer) {
        const state = readConfig();
        if (!state.peers.has(normalizePeerKey(peer)))
            return true;
        return state.config.idle_wakeup !== false;
    }

    /**
     * 只做被动唤醒的群：不主动接话、不冒泡。
     * 用来对付「一堆 bot 互相刷屏」的群——主动接话只会把八股和刷屏灌进她的上下文，
     * 密度 API 判不出这些（实测八股 74~100、真人也 50~100），所以最干净的办法是不主动听。
     * @param {string} peer
     */
    function listenOnly(peer) {
        const state = readConfig();
        const list = Array.isArray(state.config.listen_only) ? state.config.listen_only : [];
        for (const item of list) {
            if (normalizePeerKey(item) === normalizePeerKey(peer))
                return true;
        }
        return false;
    }

    function writeLog(record) {
        try {
            const file = resolveDshPath(dshHome, LOG_REL);
            if (fs.existsSync(file) && fs.statSync(file).size > LOG_MAX_BYTES)
                fs.writeFileSync(file, '');
            fs.appendFileSync(file, `${JSON.stringify(record)}\n`, 'utf8');
        }
        catch { /* 日志写不进去不影响判定 */ }
    }

    /**
     * 判一批消息要不要闭嘴。
     * @returns {Promise<{suppressed:boolean, score:number|null, reason:string, cached?:boolean}>}
     *   永不抛错：任何失败都按「放行」返回。
     */
    async function check(peer, messages) {
        const state = readConfig();
        const config = state.config;
        if (!config.enabled)
            return { suppressed: false, score: null, reason: 'disabled' };
        if (!state.peers.has(normalizePeerKey(peer)))
            return { suppressed: false, score: null, reason: 'not-gated' };
        const text = buildGateText(config, messages);
        if (!text)
            return { suppressed: false, score: null, reason: 'empty' };
        if (!config.api_key)
            return { suppressed: false, score: null, reason: 'no-key' };

        const head = text.slice(0, 40).replace(/\s+/g, ' ');
        const hash = crypto.createHash('sha1').update(text).digest('hex');
        const hit = verdictCache.get(hash);
        if (hit && Date.now() - hit.at < config.cache_ttl_ms) {
            writeLog({ at: new Date().toISOString(), peer, score: hit.score, suppressed: hit.suppressed, reason: 'cached', chars: text.length, head });
            return { suppressed: hit.suppressed, score: hit.score, reason: 'cached', cached: true };
        }

        let verdict;
        try {
            const res = await fetch(config.url, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${config.api_key}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text }),
                signal: AbortSignal.timeout(config.timeout_ms),
            });
            const rawText = await res.text();
            let payload = null;
            try {
                payload = JSON.parse(rawText);
            }
            catch { /* 非 JSON 按拿不到 score 处理 */ }
            const score = extractScore(payload);
            if (Number.isNaN(score)) {
                verdict = {
                    suppressed: false,
                    score: null,
                    reason: res.ok ? 'no-score' : `http-${res.status}`,
                };
            }
            else {
                const lowMode = config.mode === 'low';
                const hit = lowMode ? score <= config.threshold : score >= config.threshold;
                verdict = {
                    suppressed: hit,
                    score,
                    reason: `${hit ? 'density' : 'density-ok'}${lowMode ? '<=' : '>='}${config.threshold}`,
                };
            }
        }
        catch (err) {
            const name = String(err?.name || '');
            const reason = name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'request-failed';
            log.warn(`判定失败放行（${reason}: ${String(err?.message || err)}）`);
            verdict = { suppressed: false, score: null, reason };
        }

        if (Number.isFinite(verdict.score) || verdict.reason.startsWith('density') || verdict.reason === 'no-score') {
            verdictCache.set(hash, { at: Date.now(), score: verdict.score, suppressed: verdict.suppressed });
            if (verdictCache.size > 500) {
                const oldest = verdictCache.keys().next().value;
                if (oldest !== undefined)
                    verdictCache.delete(oldest);
            }
        }
        writeLog({ at: new Date().toISOString(), peer, score: verdict.score, suppressed: verdict.suppressed, reason: verdict.reason, chars: text.length, head });
        return verdict;
    }

    return {
        readConfig,
        isGatedPeer,
        intervalMinsFor,
        idleAllowed,
        listenOnly,
        check,
        configPath: configFile,
    };
}