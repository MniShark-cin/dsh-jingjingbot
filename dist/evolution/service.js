/**
 * 鲸鲸人格进化 v0.4.0 · 汇总层（service）
 *
 * 把 store（持久化）/ director（模式与倾向）/ roles（群友印象）三块拼成
 * 工具与快照通道直接调用的方法：remember / recall / resolve / completeRoutine /
 * setMode / getMode / setLevel / getLevel / getLevels / getCare / observeInbound /
 * renderContext。
 *
 * 纪律：这里不做任何进程级副作用；renderContext / getCare / getMode / observeInbound
 * 永远不抛；logger 可能不存在。
 */
import * as storeModuleExports from './store.js';
import { EvolutionStore, EVOLUTION_KINDS, MEMBER_LEVELS } from './store.js';
import { MODE_DEFINITIONS, normalizeModeName, inferAutoMode, decideDirector, summarizeTemperature } from './director.js';
import { buildRoleGraph, renderRoleGraph } from './roles.js';
import { formatPromptSection } from '../prompt/formatter.js';
import { parseDue as parseDueTime, shortTime } from '../gateway/follow-up.js';

void parseDueTime; // 契约要求从 follow-up 引入 parseDue；service 本身只接收已解析好的时间戳

/** 可经 remember 写入的全部 kind（前 9 个进同名数组，meme → memes）。 */
const ALL_KINDS = [...EVOLUTION_KINDS, 'care', 'routine'];

/** 非 routine/care 的 kind → state 数组字段名。 */
const KIND_TO_FIELD = {
    fact: 'facts', relation: 'relations', event: 'events', promise: 'promises',
    change: 'changes', opinion: 'opinions', history: 'history',
    correction: 'corrections', meme: 'memes',
};
for (const k of EVOLUTION_KINDS) {
    if (!KIND_TO_FIELD[k]) {
        throw new Error(`[evolution] 未映射的记忆类型: ${k}`);
    }
}

/** renderContext 里关系记忆要列的类别、中文标签和每类上限（契约 D 节）。 */
const MEMORY_SECTIONS = [
    ['facts', '事实', 3],
    ['relations', '关系', 3],
    ['events', '事件', 2],
    ['promises', '承诺', 3],
    ['changes', '变化', 2],
];

/** 只用于 recall 的数组（care 也可以被翻出来）。 */
const RECALL_FIELDS = [...Object.values(KIND_TO_FIELD), 'care'];

/** 由数组带来的 kind 名（快照内容里不存 kind，靠数组反推）。 */
const FIELD_TO_KIND = {};
for (const [kind, field] of Object.entries(KIND_TO_FIELD)) {
    FIELD_TO_KIND[field] = kind;
}
FIELD_TO_KIND.care = 'care';

const LEVEL_ALIASES = {
    mention: 'mention', 只被提及: 'mention', 被提及: 'mention', 提及: 'mention',
    只在被提及时记得: 'mention', 只在被提及时: 'mention', 只被提及时: 'mention',
    care: 'care', 偶尔关心: 'care', 关心: 'care',
    initiate: 'initiate', 主动发起: 'initiate', 主动: 'initiate', 发起: 'initiate',
    会主动发起话题: 'initiate', 会主动发起: 'initiate',
};

const LEVEL_LABELS = {
    mention: '只在被提及时记得',
    care: '偶尔关心',
    initiate: '会主动发起话题',
};

/** 群内梗跳过的高频无意义短语（归一化后比较）。 */
const MEME_STOPWORDS = new Set([
    '哈哈', '哈哈哈', '好的', '谢谢', '可以的', '嗯嗯', '对', '草', '笑死', '确实', '收到', '好', '行', '6',
]);
const MEME_STOP_CHARS = /^[哈草嗯对好行6？?]+$/;

/** renderContext 的总内容预算（字符，含小标题）；超出就逐级砍列表条数。 */
const PROMPT_BUDGET = 1600;

function pad2(n) {
    return String(n).padStart(2, '0');
}

/** 本地日期 yyyy-mm-dd。 */
function ymd(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** MM-DD，用来在注入文本里标日期。 */
function shortDay(ts) {
    const n = Number(ts) || 0;
    if (n <= 0) {
        return '';
    }
    const d = new Date(n);
    if (Number.isNaN(d.getTime())) {
        return '';
    }
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** 文本清洗：优先用 store 导出的 cleanText，没有就自己兜底。 */
function clean(value, max, fallbackClean) {
    const v = value === null || value === undefined ? '' : String(value);
    if (typeof fallbackClean === 'function') {
        return fallbackClean(v, max);
    }
    return v
        .replace(/[\u0000-\u001f\u007f]/g, ' ')
        .replace(/</g, '‹')
        .replace(/>/g, '›')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max);
}

/** 数字型时间戳；认不出给 0。 */
function toNum(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
}

const PEER_RE = /^(group|user)_\d+$/;

/**
 * 规范化 peer：group_123 / user_123，以及 qq-group-123 / qq-user-123 写法。
 * 其他一律返回 ''（视为无效）。
 */
function normalizePeer(peer) {
    const text = String(peer || '').trim();
    const qq = text.match(/^qq-(group|user)-(\d+)$/);
    if (qq) {
        return `${qq[1]}_${qq[2]}`;
    }
    return PEER_RE.test(text) ? text : '';
}

/**
 * 创建进化服务。只组装对象，不启动任何定时器或 IO。
 */
export function createEvolutionService({ dshHome, db, getConfig, logger } = {}) {
    void getConfig; // 预留：契约签名里有，service 本身不读配置
    const store = new EvolutionStore({ dshHome, logger });
    const log = {
        info: (msg, ...rest) => { try { logger?.info?.(msg, ...rest); } catch { /* 忽略 */ } },
        warn: (msg, ...rest) => { try { logger?.warn?.(msg, ...rest); } catch { /* 忽略 */ } },
        debug: (msg, ...rest) => { try { logger?.debug?.(msg, ...rest); } catch { /* 忽略 */ } },
    };
    // 统一清洗入口（store 没导出 cleanText 时走兜底）
    const { cleanText } = storeModuleExports;
    const sanitize = (value, max) => clean(value, max, cleanText);
    // db 可能是 better-sqlite3 实例（db.db）也可能是包装对象；每次现取，拿不到就跳过 SQL 类
    const getRawDb = () => {
        try {
            if (!db) {
                return null;
            }
            return db.db || (typeof db.prepare === 'function' ? db : null);
        }
        catch {
            return null;
        }
    };

    /** 找状态里可写的 peer；无效直接 throw。 */
    function requirePeer(peer) {
        const p = normalizePeer(peer);
        if (!p) {
            throw new Error('peer 无效，只认 group_数字 / user_数字');
        }
        return p;
    }

    /** state.levels 里某个 qq 的等级；未设置或非法一律默认 care。 */
    function levelOf(state, qq) {
        const v = state?.levels && typeof state.levels === 'object' ? state.levels[String(qq ?? '')] : '';
        return MEMBER_LEVELS.includes(v) ? v : 'care';
    }

    /**
     * 把主动程度设成 'mention' 的人不主动关心。
     * about 既可能是 QQ 号，也可能是名字：名字要借 state.members 的 QQ↔名字映射找回来，
     * 否则管理员按 QQ 设了「只在被提及时记得」、记忆里却写的是名字时会对不上。
     */
    function muted(state, about) {
        const a = String(about ?? '').trim();
        if (!a) {
            return false;
        }
        if (levelOf(state, a) === 'mention') {
            return true;
        }
        try {
            const members = state?.members && typeof state.members === 'object' ? state.members : {};
            for (const [qq, m] of Object.entries(members)) {
                if (!m || typeof m !== 'object') {
                    continue;
                }
                const aliases = Array.isArray(m.aliases) ? m.aliases : [];
                const names = [m.name, m.lastName, ...aliases].filter((n) => typeof n === 'string' && n);
                if (names.includes(a) && levelOf(state, qq) === 'mention') {
                    return true;
                }
            }
        }
        catch { /* 映射失败就只按 QQ 兜底 */ }
        return false;
    }

    /** 让 state 的数组字段保证是数组（store 失败/老数据兜底）。 */
    function arrOf(state, field) {
        if (!state || typeof state !== 'object') {
            return [];
        }
        if (!Array.isArray(state[field])) {
            state[field] = [];
        }
        return state[field];
    }

    /**
     * 跨天重置 routine：旧的一天进 previous（旧 date 为空则 previous 为 null）。
     * 老数据只留 date/plan/extra/done/note 五个字段，够渲染与回顾。
     */
    function ensureRoutineDay(state, now) {
        const today = ymd(new Date(now));
        const r = state.routine && typeof state.routine === 'object' ? state.routine : null;
        if (r && r.date === today) {
            return state.routine;
        }
        let previous = null;
        if (r && r.date) {
            previous = { date: r.date, plan: r.plan || '', extra: r.extra || '', done: r.done === true, note: r.note || '' };
        }
        state.routine = { date: today, plan: '', extra: '', done: false, doneAt: 0, note: '', previous };
        return state.routine;
    }

    // ───────────────────────── 记忆：写 / 查 / 划掉 ─────────────────────────

    /**
     * 记一条记忆（或 routine）。返回新条目 / 被去重命中的条目 / routine 对象。
     */
    function remember({ peer, kind, content, about = '', topic = '', quote = '', relatedTo = '', dueAt = 0, care = '', careAt = 0 } = {}) {
        const p = requirePeer(peer);
        const k = String(kind || 'fact').trim();
        if (!ALL_KINDS.includes(k)) {
            throw new Error(`不认识的记忆类型：${k}`);
        }
        const text = sanitize(content, 300);
        if (!text) {
            throw new Error('要记的内容不能是空的');
        }
        const now = Date.now();
        const aboutText = sanitize(about === null || about === undefined ? '' : about, 60);
        const topicText = sanitize(topic === null || topic === undefined ? '' : topic, 60);
        const quoteText = sanitize(quote === null || quote === undefined ? '' : quote, 60);
        const relatedText = sanitize(relatedTo === null || relatedTo === undefined ? '' : relatedTo, 60);
        const cleanValue = (v) => (v === null || v === undefined ? '' : String(v)).trim();

        let result = null;

        store.update(p, (state) => {
            if (k === 'routine') {
                // routine：当日第一次写入定 plan，第二条不同内容进 extra，之后再写只刷新 updatedAt
                const routine = ensureRoutineDay(state, now);
                if (!routine.plan) {
                    routine.plan = text;
                    routine.updatedAt = now;
                }
                else if (routine.plan !== text && !routine.extra) {
                    routine.extra = text;
                    routine.updatedAt = now;
                }
                else {
                    routine.updatedAt = now;
                }
                result = routine;
                return state;
            }

            if (k === 'care') {
                // 要留心问一句的事：独立数组 state.care，字段按契约最小形状
                const list = arrOf(state, 'care');
                const hit = list.find((it) => it && it.content === text && (it.about || '') === aboutText && !it.resolved);
                if (hit) {
                    hit.updatedAt = now;
                    hit.repeat = (toNum(hit.repeat) || 1) + 1;
                    const newDue = toNum(careAt) || toNum(dueAt);
                    if (newDue > 0) {
                        hit.dueAt = newDue;
                    }
                    result = hit;
                    return state;
                }
                const item = {
                    // 与 store 的 id 生成规则同形：ev_care_<now>_<4位随机>
                    id: `ev_care_${now}_${Math.random().toString(36).slice(2, 6)}`,
                    content: text,
                    about: aboutText,
                    dueAt: toNum(careAt) || toNum(dueAt),
                    resolved: false,
                    resolvedAt: 0,
                    at: now,
                };
                list.push(item);
                result = item;
                return state;
            }

            const field = KIND_TO_FIELD[k];
            const list = arrOf(state, field);
            const existing = list.find((it) => it && it.content === text && (it.about || '') === aboutText && !it.resolved);
            if (existing) {
                // 去重：内容与 about 都相同且未划掉的，叠次数并刷新可更新的字段
                existing.updatedAt = now;
                existing.repeat = (toNum(existing.repeat) || 1) + 1;
                const newCare = cleanValue(care);
                if (newCare) {
                    existing.careNote = existing.careNote || newCare;
                }
                if (toNum(careAt)) {
                    existing.careAt = toNum(careAt);
                }
                else if (toNum(dueAt)) {
                    existing.careAt = toNum(dueAt);
                }
                if (toNum(dueAt)) {
                    existing.dueAt = toNum(dueAt);
                }
                result = existing;
                return state;
            }
            const newDue = toNum(dueAt);
            const item = {
                id: `ev_${k}_${now}_${Math.random().toString(36).slice(2, 6)}`,
                content: text,
                about: aboutText,
                topic: topicText,
                quote: quoteText,
                relatedTo: relatedText,
                at: now,
                updatedAt: now,
                repeat: 1,
                dueAt: newDue,
                careNote: cleanValue(care),
                careAt: toNum(careAt) || newDue,
                resolved: false,
                resolvedAt: 0,
                resolvedNote: '',
            };
            if (k === 'promise') {
                item.status = 'open';
            }
            list.push(item);
            result = item;
            return state;
        });
        return result;
    }

    /**
     * 翻旧账：按内容/关于/主题/原话匹配，按 at 降序；每条附 kind。
     */
    function recall({ peer, kind = '', query = '', limit = 10 } = {}) {
        const p = normalizePeer(peer);
        if (!p) {
            throw new Error('peer 无效，只认 group_数字 / user_数字');
        }
        const k = String(kind || '').trim();
        let fields;
        if (!k || k === 'all') {
            fields = RECALL_FIELDS;
        }
        else if (k === 'routine') {
            fields = null; // routine 不在数组里，下面单独处理（旧版恒返回 []，跟 schema 对不上）
        }
        else if (k === 'care') {
            fields = ['care'];
        }
        else if (KIND_TO_FIELD[k]) {
            fields = [KIND_TO_FIELD[k]];
        }
        else {
            return [];
        }
        const q = String(query ?? '').trim().toLowerCase();
        // limit 不给 / 不是数 → 默认 10；给了就夹在 1..30（0 也要夹成 1，不能当成「没给」）。
        const rawLimit = (limit === undefined || limit === null || limit === '') ? NaN : Number(limit);
        const lim = Number.isFinite(rawLimit) ? Math.min(30, Math.max(1, Math.trunc(rawLimit))) : 10;
        let state;
        try {
            state = store.load(p);
        }
        catch (err) {
            log.warn('[evolution] recall 读状态失败：', err);
            return [];
        }
        if (fields === null) {
            const r = state && state.routine && typeof state.routine === 'object' ? state.routine : null;
            const parts = [];
            if (r && r.plan) {
                parts.push(r.plan);
            }
            if (r && r.extra) {
                parts.push(r.extra);
            }
            const content = parts.join('；').trim();
            if (!content || (q && !content.toLowerCase().includes(q))) {
                return [];
            }
            return [{
                id: `routine:${r.date || 'today'}`,
                kind: 'routine',
                content,
                about: '',
                at: toNum(r.updatedAt) || toNum(r.doneAt) || 0,
                dueAt: 0,
                resolved: r.done === true,
            }];
        }
        const hits = [];
        for (const field of fields) {
            const list = state && Array.isArray(state[field]) ? state[field] : [];
            const itemKind = FIELD_TO_KIND[field];
            for (const it of list) {
                if (!it || typeof it !== 'object') {
                    continue;
                }
                if (q) {
                    const hay = [it.content, it.about, it.topic, it.quote]
                        .map((v) => String(v ?? '').toLowerCase())
                        .join('\n');
                    if (!hay.includes(q)) {
                        continue;
                    }
                }
                hits.push({ ...it, kind: itemKind });
            }
        }
        hits.sort((a, b) => toNum(b.at) - toNum(a.at));
        return hits.slice(0, lim);
    }

    /**
     * 按模型给的 id 找条目：先精确匹配；再认「唯一后缀」以及 `promise:xxxx` / `[promise] xxxx`
     * 这类带 kind 前缀的写法（模型从 render 里抄短 id 时可能带上）。找不到返回 null。
     */
    function findMemoryRef(state, target) {
        const raw = String(target || '').trim();
        if (!raw || !state || typeof state !== 'object') {
            return null;
        }
        const fields = Object.keys(FIELD_TO_KIND);
        for (const field of fields) {
            const list = arrOf(state, field);
            const idx = list.findIndex((it) => it && it.id === raw);
            if (idx >= 0) {
                return { field, it: list[idx] };
            }
        }
        let needle = raw.replace(/^\[/, '').replace(/\]$/, '').trim();
        const prefixed = needle.match(/^([a-z]+)\s*[#:：]\s*(.+)$/i);
        if (prefixed) {
            needle = prefixed[2].trim();
        }
        needle = needle.toLowerCase();
        if (needle.length < 4) {
            return null;
        }
        const hits = [];
        for (const field of fields) {
            for (const it of arrOf(state, field)) {
                if (it && typeof it.id === 'string' && it.id.toLowerCase().endsWith(needle)) {
                    hits.push({ field, it });
                }
            }
        }
        return hits.length === 1 ? hits[0] : null;
    }

    /**
     * 划掉一条记忆（所有数组里找 id）。承诺顺手置 done。
     * 先只读找一遍：找不到就不写盘（旧版先 update 再抛，假 id 也会刷 meta.updatedAt）。
     */
    function resolve({ peer, id, note = '' } = {}) {
        const p = requirePeer(peer);
        const target = String(id || '').trim();
        if (!target) {
            throw new Error('没找到这条记忆');
        }
        if (!findMemoryRef(store.load(p), target)) {
            throw new Error('没找到这条记忆');
        }
        const now = Date.now();
        const noteText = sanitize(note, 120);
        let found = null;
        store.update(p, (state) => {
            const hit = findMemoryRef(state, target);
            if (!hit) {
                return state;
            }
            const it = hit.it;
            it.resolved = true;
            it.resolvedAt = now;
            it.resolvedNote = noteText;
            it.updatedAt = now;
            if (hit.field === 'promises') {
                it.status = 'done';
                it.doneAt = now;
            }
            found = it;
            return state;
        });
        if (!found) {
            throw new Error('没找到这条记忆');
        }
        return found;
    }

    /**
     * 今天的小目标做完了：跨天重置后打勾。参数不合法直接 throw。
     */
    function completeRoutine({ peer, note = '' } = {}) {
        const p = requirePeer(peer);
        const now = Date.now();
        const noteText = sanitize(note, 120);
        let result = null;
        store.update(p, (state) => {
            const routine = ensureRoutineDay(state, now);
            routine.done = true;
            routine.doneAt = now;
            routine.note = noteText;
            routine.updatedAt = now;
            result = routine;
            return state;
        });
        return result;
    }

    // ───────────────────────── 模式 ─────────────────────────

    function modeView(name, state, explicit) {
        const def = MODE_DEFINITIONS[name] || MODE_DEFINITIONS.auto;
        const m = state?.mode && typeof state.mode === 'object' ? state.mode : {};
        return {
            name,
            explicit: !!explicit,
            label: def.label,
            hint: def.hint,
            setBy: explicit ? String(m.setBy || '') : '',
            setAt: explicit ? toNum(m.setAt) : 0,
            expiresAt: explicit ? toNum(m.expiresAt) : 0,
        };
    }

    /**
     * 换状态：ttlHours > 0 则到点失效，否则一直有效；auto 永远不设过期。
     */
    function setMode({ peer, mode, setBy = '', ttlHours = 0 } = {}) {
        const p = requirePeer(peer);
        const name = normalizeModeName(mode);
        if (!name) {
            throw new Error('不认识的模式，可选：自动/普通群友/小管家/夜间陪聊/吐槽/认真/庆祝');
        }
        const now = Date.now();
        const ttl = toNum(ttlHours);
        const expiresAt = name !== 'auto' && ttl > 0 ? Math.round(now + ttl * 3600e3) : 0;
        const next = { name, setBy: String(setBy || ''), setAt: now, ttlHours: ttl > 0 ? ttl : 0, expiresAt };
        store.update(p, (state) => {
            state.mode = next;
            return state;
        });
        return next;
    }

    /**
     * 看当前模式：显式设的没过期就用；auto / 过期 / 不认识 → 回落到 auto。
     * 永不抛。
     */
    function getMode(peer, now = Date.now()) {
        try {
            const p = normalizePeer(peer);
            let state = null;
            if (p) {
                try {
                    state = store.load(p);
                }
                catch (err) {
                    log.warn('[evolution] getMode 读状态失败：', err);
                }
            }
            const m = state?.mode && typeof state.mode === 'object' ? state.mode : null;
            const t = toNum(now) || Date.now();
            if (m && m.name && m.name !== 'auto' && MODE_DEFINITIONS[m.name]) {
                const exp = toNum(m.expiresAt);
                if (exp === 0 || exp > t) {
                    return modeView(m.name, state, true);
                }
            }
            return modeView('auto', state, false);
        }
        catch (err) {
            log.warn('[evolution] getMode 失败：', err);
            return {
                name: 'auto', explicit: false,
                label: MODE_DEFINITIONS.auto.label, hint: MODE_DEFINITIONS.auto.hint,
                setBy: '', setAt: 0, expiresAt: 0,
            };
        }
    }

    // ───────────────────────── 主动程度 ─────────────────────────

    /**
     * 给某个 QQ 设主动程度：mention / care / initiate，也认中文别名。
     */
    function setLevel({ peer, qq, level } = {}) {
        const p = requirePeer(peer);
        const q = String(qq ?? '').trim();
        if (!/^\d+$/.test(q)) {
            throw new Error('QQ 号只认数字');
        }
        const raw = String(level ?? '').trim();
        // 只认自有键：constructor / toString 这类原型链上的名字不能当等级
        const aliasOf = (key) => (Object.prototype.hasOwnProperty.call(LEVEL_ALIASES, key) ? LEVEL_ALIASES[key] : '');
        const normalized = aliasOf(raw) || aliasOf(raw.toLowerCase());
        if (!normalized) {
            throw new Error('不认识的程度，可选：mention（提及）/ care（关心）/ initiate（主动）');
        }
        store.update(p, (state) => {
            if (!state.levels || typeof state.levels !== 'object' || Array.isArray(state.levels)) {
                state.levels = {};
            }
            state.levels[q] = normalized;
            return state;
        });
        return { ok: true, qq: q, level: normalized };
    }

    /** 某个 QQ 的主动程度，默认 care。永不抛（读失败也回默认）。 */
    function getLevel(peer, qq) {
        try {
            const p = normalizePeer(peer);
            if (!p) {
                return 'care';
            }
            return levelOf(store.load(p), String(qq ?? '').trim());
        }
        catch {
            return 'care';
        }
    }

    /** 整个 peer 的等级表副本（只保留合法值）。永不抛。 */
    function getLevels(peer) {
        try {
            const p = normalizePeer(peer);
            if (!p) {
                return {};
            }
            const state = store.load(p);
            const levels = state?.levels && typeof state.levels === 'object' ? state.levels : {};
            const out = {};
            for (const [q, lv] of Object.entries(levels)) {
                if (MEMBER_LEVELS.includes(lv)) {
                    out[q] = lv;
                }
            }
            return out;
        }
        catch {
            return {};
        }
    }

    // ───────────────────────── 有依据的关心 ─────────────────────────

    /**
     * 读 raw db 查潜水成员：最近 21 天发言 ≥3 条、最后发言在 3–14 天前，取发言数前 2。
     * 返回 [{ qq, name, lastTime }]；db 缺失或查询失败返回 []。
     */
    function queryLurkers(peer, now) {
        try {
            const raw = getRawDb();
            if (!raw || typeof raw.prepare !== 'function' || !String(peer).startsWith('group_')) {
                return [];
            }
            const WINDOW = 21 * 86400e3;
            const LOOKBACK = 14 * 86400e3;
            const SILENT = 3 * 86400e3;
            // 只带一个 MAX 聚合时，SQLite 的裸列 sender_name 取自 MAX(time) 那一行 = 最新名字
            // （旧版 MAX(sender_name) 是字典序最大，改名后会显示旧名/错名）
            const sql = 'SELECT user_id, sender_name AS name, COUNT(*) AS cnt, MAX(time) AS last_time '
                + "FROM messages WHERE peer=? AND self=0 AND source='qq' AND time>=? "
                + 'GROUP BY user_id HAVING cnt>=3 AND last_time<=? AND last_time>=? '
                + 'ORDER BY cnt DESC LIMIT 2';
            const rows = raw.prepare(sql).all(peer, now - WINDOW, now - SILENT, now - LOOKBACK) || [];
            const out = [];
            for (const row of rows) {
                const qq = String(row?.user_id ?? row?.userId ?? '').trim();
                if (!qq) {
                    continue;
                }
                out.push({ qq, name: String(row?.name ?? '').trim(), lastTime: toNum(row?.last_time ?? row?.lastTime) });
            }
            return out;
        }
        catch (err) {
            log.warn('[evolution] 潜水成员查询失败，已跳过：', err);
            return [];
        }
    }

    /**
     * 此刻值得关心的事（最多 6 条，按来源优先级）。
     * 来源：到期/到回访时间的承诺 → 带 careNote 的任意条目 → care 数组 → 近 7 天变化 → 群潜水成员。
     * mention 等级的人（按 about 或潜水成员 QQ）跳过；同名 label 去重。永不抛。
     */
    function getCare(peer, now = Date.now()) {
        try {
            const p = normalizePeer(peer);
            if (!p) {
                return [];
            }
            let state;
            try {
                state = store.load(p);
            }
            catch (err) {
                log.warn('[evolution] getCare 读状态失败：', err);
                return [];
            }
            const t = toNum(now) || Date.now();
            const out = [];
            const seen = new Set();
            const push = (kind, label, priority = 0) => {
                const text = String(label || '').trim();
                if (!text || seen.has(text)) {
                    return false;
                }
                seen.add(text);
                out.push({ id: `care_${kind}_${out.length}`, kind, label: text, priority });
                return true;
            };

            // 1. 到期/到回访时间的未解决承诺
            for (const it of arrOf(state, 'promises')) {
                if (!it || it.status !== 'open' || it.resolved) {
                    continue;
                }
                if (muted(state, it.about)) {
                    continue;
                }
                const due = toNum(it.dueAt);
                const careAt = toNum(it.careAt);
                const dueHit = due > 0 && due <= t;
                const careHit = !!it.careNote && careAt > 0 && careAt <= t;
                if (!dueHit && !careHit) {
                    continue;
                }
                const about = it.about ? `${it.about}：` : '';
                const when = due > 0 ? `（原定 ${shortTime(due)} 问一句）` : '';
                // content 本身常写成「答应过…」，label 已经带了「答应过」，别再叠一遍
                const what = String(it.content || '').replace(/^答应过/, '');
                push('promise', `答应过${about}${what}${when}`, 3);
            }

            // 2. 任何数组里带 careNote、未划掉、到点的
            for (const field of Object.keys(FIELD_TO_KIND)) {
                if (field === 'promises' || field === 'changes') {
                    continue; // 承诺已在第 1 类处理、变化在第 4 类处理，避免同一件事出现两次
                }
                for (const it of arrOf(state, field)) {
                    if (!it || it.resolved || !it.careNote || muted(state, it.about)) {
                        continue;
                    }
                    const careAt = toNum(it.careAt);
                    if (careAt && careAt > t) {
                        continue;
                    }
                    push('note', `关于${it.about ? it.about : '这位'}：${it.content} —— ${it.careNote}`, 2);
                }
            }

            // 3. state.care 数组
            for (const it of arrOf(state, 'care')) {
                if (!it || it.resolved || muted(state, it.about)) {
                    continue;
                }
                const due = toNum(it.dueAt);
                if (due && due > t) {
                    continue;
                }
                push('care', `关于${it.about ? it.about : '群里'}：${it.content}`, 2);
            }

            // 4. 最近 7 天的变化（没有 careNote 的也算）
            for (const it of arrOf(state, 'changes')) {
                if (!it || it.resolved || muted(state, it.about)) {
                    continue;
                }
                const at = toNum(it.at);
                if (at > 0 && at <= t && t - at <= 7 * 86400e3) {
                    push('change', `最近的变化：${it.content}`, 1);
                }
            }

            // 5. 群聊里的潜水成员（db 挂了只跳过这一类）
            if (p.startsWith('group_')) {
                for (const m of queryLurkers(p, t)) {
                    if (muted(state, m.qq)) {
                        continue;
                    }
                    const who = m.name || m.qq;
                    const day = shortDay(m.lastTime);
                    push('lurker', `${who} 好几天没冒泡了（上次 ${day}），偶尔可以顺口问一句`, 0);
                }
            }

            out.sort((a, b) => b.priority - a.priority);
            return out.slice(0, 6).map(({ id, kind, label }) => ({ id, kind, label }));
        }
        catch (err) {
            log.warn('[evolution] getCare 失败：', err);
            return [];
        }
    }

    // ───────────────────────── 群成员观察 ─────────────────────────

    /**
     * 每条入站消息调一次：首次见到的成员登记；已有成员改名时往 changes 记一条。
     * 节流：首次 / 改名 / 距上次写盘超过 6h 才 store.update；其余直接返回，不写盘。
     * 永不抛；返回 { changed, from, to }。
     */
    function observeInbound({ peer, qq, name, now = Date.now() } = {}) {
        const none = { changed: false, from: '', to: '' };
        try {
            const p = normalizePeer(peer);
            const q = String(qq ?? '').trim();
            const rawName = String(name ?? '').trim();
            if (!p || !q || !rawName) {
                return none;
            }
            const maxNameLen = 30;
            if (rawName.length > maxNameLen) {
                // 超长基本是脏数据 / 恶意昵称：不登记、不改名、不写变化
                return none;
            }
            // 跟 store 的清洗保持一致（尖括号换全角、合并空白）：否则存量是清洗后的名字、
            // 拿来比的是原始名字，昵称带 < 或多空格的人每条消息都会被判成「改名」。
            const n = sanitize(rawName, 60);
            if (!n) {
                return none;
            }
            const t = toNum(now) || Date.now();
            const SAVE_INTERVAL = 6 * 3600e3;
            // 读一次只为判断要不要写盘：不变名、且 6h 内已经写过 → 直接返回，零写入。
            const pre = store.load(p);
            const preCur = pre.members && typeof pre.members === 'object' ? pre.members[q] : undefined;
            if (preCur) {
                const oldName = String(preCur.name || '').trim();
                const lastWrite = toNum(preCur.lastWriteAt);
                const renamed = !!oldName && oldName !== n;
                if (!renamed && lastWrite > 0 && t - lastWrite <= SAVE_INTERVAL) {
                    return none;
                }
            }
            let result = none;
            store.update(p, (state) => {
                const members = state.members && typeof state.members === 'object' && !Array.isArray(state.members)
                    ? state.members
                    : (state.members = {});
                const cur = members[q];
                if (!cur) {
                    // 首次见到：登记名字，不记变化
                    members[q] = { name: n, firstSeenAt: t, lastSeenAt: t, lastWriteAt: t, aliases: [] };
                    return state;
                }
                if (!Array.isArray(cur.aliases)) {
                    cur.aliases = [];
                }
                const old = String(cur.name || '').trim();
                if (old && old !== n) {
                    // 改名：旧名进 aliases，往 changes 记一条；同一个新名连续出现不会重复记
                    if (!cur.aliases.includes(old)) {
                        cur.aliases.push(old);
                        if (cur.aliases.length > 8) {
                            cur.aliases = cur.aliases.slice(-8);
                        }
                    }
                    cur.name = n;
                    cur.lastSeenAt = Math.max(toNum(cur.lastSeenAt), t);
                    cur.lastWriteAt = t;
                    const changes = arrOf(state, 'changes');
                    const toText = sanitize(n, 60);
                    const fromText = sanitize(old, 60);
                    changes.push({
                        id: `ev_change_${t}_${Math.random().toString(36).slice(2, 6)}`,
                        content: `把名字改成了「${toText}」（原来叫「${fromText}」）`,
                        about: q,
                        topic: '改名',
                        quote: '',
                        relatedTo: '',
                        at: t,
                        updatedAt: t,
                        repeat: 1,
                        dueAt: 0,
                        careNote: '新名字顺口认一下就行，别大惊小怪',
                        careAt: t,
                        resolved: false,
                        resolvedAt: 0,
                        resolvedNote: '',
                    });
                    result = { changed: true, from: old, to: n };
                }
                else {
                    // 名字没变：到点刷新一次 lastSeenAt / lastWriteAt
                    if (!old) {
                        cur.name = n;
                    }
                    cur.lastSeenAt = Math.max(toNum(cur.lastSeenAt), t);
                    cur.lastWriteAt = t;
                }
                return state;
            });
            return result;
        }
        catch (err) {
            log.warn('[evolution] observeInbound 失败：', err);
            return none;
        }
    }

    // ───────────────────────── 群内梗采集 ─────────────────────────

    /** 归一化短语：去空白、标点、表情符号；全长 2–12 字、非纯数字、非 URL、非无意义词才返回，否则 ''。 */
    function normalizeMeme(raw) {
        const original = String(raw ?? '').trim();
        if (!original || original.startsWith('[')) {
            return '';
        }
        if (/^(?:https?:\/\/|www\.)\S+$/i.test(original)) {
            return '';
        }
        const norm = original
            .replace(/[\s\u3000]+/g, '')
            .replace(/[\p{P}\p{S}\p{Z}]/gu, '');
        if (norm.length < 2 || norm.length > 12) {
            return '';
        }
        if (/^\d+$/.test(norm)) {
            return '';
        }
        if (MEME_STOPWORDS.has(norm) || MEME_STOP_CHARS.test(norm)) {
            return '';
        }
        return norm;
    }

    /**
     * 从窗口里的群友消息采梗：同一归一化短语在窗口出现 ≥2 条才算梗，并 upsert 进 state.memes。
     * seenMsgIds 记录已处理的 msg_id（无 msg_id 用 content|timestamp），幂等。
     * 返回是否有变化（调用方决定是否 save）。
     */
    function harvestMemes(state, messages, now) {
        if (!Array.isArray(messages) || messages.length === 0) {
            return false;
        }
        if (!state.meta || typeof state.meta !== 'object') {
            state.meta = {};
        }
        if (!Array.isArray(state.meta.seenMsgIds)) {
            state.meta.seenMsgIds = [];
        }
        const seen = new Set(state.meta.seenMsgIds.map(String));
        // 按归一化短语统计窗口里的人类消息条数（跳过自己发的）
        const counts = new Map();
        for (const m of messages) {
            if (!m || typeof m !== 'object' || m.self || m.from_self || m.is_self) {
                continue;
            }
            const norm = normalizeMeme(m.content);
            if (!norm) {
                continue;
            }
            counts.set(norm, (counts.get(norm) || 0) + 1);
        }
        const list = arrOf(state, 'memes');
        let changed = false;
        const newSeen = [];
        // 先数出「这一批新消息」里每个短语各出现几次，再统一入账：
        // 新条目 count = 窗口里的总出现次数；老条目只加新增的条数（避免同一批里被重复 +1）。
        const addedCounts = new Map();
        for (const m of messages) {
            if (!m || typeof m !== 'object' || m.self || m.from_self || m.is_self) {
                continue;
            }
            const msgId = m.msg_id !== undefined && m.msg_id !== null && String(m.msg_id) !== ''
                ? `id:${m.msg_id}`
                : `ct:${String(m.content ?? '')}|${toNum(m.timestamp)}`;
            if (seen.has(msgId)) {
                continue;
            }
            seen.add(msgId);
            newSeen.push(msgId);
            changed = true;
            const norm = normalizeMeme(m.content);
            if (norm) {
                addedCounts.set(norm, (addedCounts.get(norm) || 0) + 1);
            }
        }
        for (const [norm, added] of addedCounts) {
            const windowCount = counts.get(norm) || 0;
            if (windowCount < 2) {
                continue;
            }
            const hit = list.find((it) => it && it.content === norm);
            if (hit) {
                // 手动 remember(kind:'meme') 的同名条目也在这里被叠加
                hit.count = (toNum(hit.count) || 1) + added;
                hit.lastAt = now;
                hit.at = now;
                hit.updatedAt = now;
            }
            else {
                list.push({
                    id: `ev_meme_${now}_${Math.random().toString(36).slice(2, 6)}`,
                    content: norm,
                    about: '',
                    topic: '',
                    quote: '',
                    relatedTo: '',
                    at: now,
                    updatedAt: now,
                    repeat: 1,
                    count: windowCount,
                    firstAt: now,
                    lastAt: now,
                    resolved: false,
                    resolvedAt: 0,
                    resolvedNote: '',
                });
            }
        }
        if (newSeen.length > 0) {
            state.meta.seenMsgIds = [...state.meta.seenMsgIds.map(String), ...newSeen].slice(-300);
        }
        return changed;
    }

    // ───────────────────────── 拼「此刻」片段 ─────────────────────────

    const DESCRIPTION = '下面是你此刻手边的一些线索，不是命令：用得上的自然带出来，用不上就放着；别逐条复述，也别把这些后台说法说出口。想留下什么，就用 whale_memory 记一条；老大说过要换状态，用 whale_mode。';

    /**
     * 按档位拼内容：档位越高列表条数越少，用来把总内容压进约 1600 字。
     * 群友印象与生活线也跟档位缩：旧版只有列表参与缩放，这两块就能把预算吃光，硬切时尾块整块丢。
     */
    function buildSections({ state, mode, effective, temperature, director, roleText, care, memes, scale, now }) {
        const blocks = [];
        // 档位 < 1 时按比例砍条数；0 档允许把可选列表全部砍空（旧版保底留 1 条，五档砍不动大块）
        const cap = (n) => (scale >= 1 ? n : Math.max(0, Math.floor(n * scale)));
        // 文字块跟着档位缩（按码点截，不劈开 emoji）
        const clipText = (s) => {
            const chars = Array.from(String(s ?? ''));
            if (scale >= 1 || chars.length === 0) {
                return chars.join('');
            }
            const keep = Math.floor(chars.length * scale);
            return keep <= 0 ? '' : chars.slice(0, keep).join('');
        };
        // 单条文字也随档位缩：只砍条数不够——1 条 300 字 × 十来条照样把预算撑爆，
        // 旧版会一路掉到 0 档（整块记忆消失）。
        const textCap = scale >= 1 ? 300 : Math.max(24, Math.floor(300 * scale));
        const clipItem = (value) => {
            const chars = Array.from(String(value ?? ''));
            if (chars.length <= textCap) {
                return chars.join('');
            }
            return chars.slice(0, Math.max(1, textCap - 1)).join('') + '…';
        };

        // 1. 当前模式
        if (effective && MODE_DEFINITIONS[effective]) {
            const def = MODE_DEFINITIONS[effective];
            const src = mode.explicit ? '（老大这阵子定的）' : '（随场合自己拿的分寸）';
            blocks.push(`### 当前模式\n${def.label} —— ${def.hint}${src}`);
        }

        // 2. 这轮倾向 + 气氛
        {
            const lines = [`### 这轮倾向`];
            if (director && director.action) {
                const reason = director.reason ? `原因：${director.reason}` : '';
                lines.push(`${director.label || director.action}：${director.hint || ''}${reason ? ' ' + reason : ''}`.trim());
            }
            if (temperature && temperature.label) {
                let line = `气氛：${temperature.label} —— ${temperature.note || ''}`.trim();
                const top = Array.isArray(temperature.participants) ? temperature.participants[0] : null;
                if (top && top.name) {
                    line += `最近说话最多：${top.name}（${toNum(top.count)} 条）`;
                }
                lines.push(line);
            }
            if (lines.length > 1) {
                blocks.push(lines.join('\n'));
            }
        }

        // 3. 关系记忆
        {
            const lines = ['### 关系记忆'];
            for (const [field, label, max] of MEMORY_SECTIONS) {
                const items = arrOf(state, field)
                    .filter((it) => it && it.content && !(field === 'promises' && it.resolved))
                    .slice()
                    .sort((a, b) => toNum(b.at) - toNum(a.at))
                    .slice(0, cap(max));
                for (const it of items) {
                    const meta = [];
                    const day = shortDay(it.at);
                    if (day) {
                        meta.push(day);
                    }
                    if (it.about) {
                        meta.push(it.about);
                    }
                    if (toNum(it.repeat) > 1) {
                        meta.push(`提过 ${toNum(it.repeat)} 次`);
                    }
                    if (field === 'promises') {
                        if (it.resolved || it.status === 'done') {
                            meta.push('已划掉');
                        }
                        else if (toNum(it.dueAt) > 0) {
                            meta.push(`到期 ${shortDay(it.dueAt)}`);
                        }
                    }
                    lines.push(`- [${label}] ${clipItem(it.content)}${meta.length ? `（${meta.join('，')}）` : ''}`);
                }
            }
            if (lines.length > 1) {
                blocks.push(lines.join('\n'));
            }
        }

        // 4. 群友印象（仅群聊；roles 自己渲染，空串省略）；档位 < 1 时按行裁
        if (roleText) {
            let roleBlock = roleText;
            if (scale < 1) {
                const rl = roleText.split('\n');
                roleBlock = rl.slice(0, Math.max(0, Math.floor(rl.length * scale))).join('\n');
            }
            if (roleBlock) {
                blocks.push(`### 群友印象\n${roleBlock}`);
            }
        }

        // 5. 观点
        {
            const items = arrOf(state, 'opinions')
                .filter((it) => it && it.content)
                .slice()
                .sort((a, b) => toNum(b.at) - toNum(a.at))
                .slice(0, cap(3));
            if (items.length) {
                blocks.push(`### 观点\n${items.map((it) => `- ${clipItem(it.content)}`).join('\n')}`);
            }
        }

        // 6. 纠错
        {
            const items = arrOf(state, 'corrections')
                .filter((it) => it && it.content)
                .slice()
                .sort((a, b) => toNum(b.at) - toNum(a.at))
                .slice(0, cap(3));
            if (items.length) {
                const lines = items.map((it) => {
                    const day = shortDay(it.at);
                    const head = it.quote ? `- 旧说法：「${clipItem(it.quote)}」→ 正确的是：${clipItem(it.content)}` : `- 正确的是：${clipItem(it.content)}`;
                    return `${head}${day ? `（${day}）` : ''}`;
                });
                blocks.push(`### 纠错\n${lines.join('\n')}`);
            }
        }

        // 7. 自己的生活线（今天 / 昨天）；档位 0 整块省，< 1 按比例缩
        if (scale > 0 && state.routine && typeof state.routine === 'object' && (state.routine.plan || state.routine.extra || state.routine.previous)) {
            const r = state.routine;
            const lines = ['### 自己的生活线'];
            const plan = clipText(r.plan);
            const extra = clipText(r.extra);
            const rnote = scale >= 1 ? r.note : '';
            if (r.date) {
                let today = `今天：${plan || '还没定今天想干嘛'}`;
                if (extra) {
                    today += `；还想：${extra}`;
                }
                if (r.done) {
                    today += `（已经做了${rnote ? '：' + rnote : ''}）`;
                }
                lines.push(today);
            }
            const prev = r.previous;
            if (prev && typeof prev === 'object' && (prev.plan || prev.date)) {
                let y = `昨天：${prev.date ? shortDay(new Date(`${prev.date}T00:00:00`).getTime()) + ' ' : ''}`;
                y += clipText(prev.plan) || '还没定想干嘛';
                const pe = clipText(prev.extra);
                if (pe) {
                    y += `；还想：${pe}`;
                }
                y += prev.done ? '（做完了）' : '（还挂着）';
                lines.push(y);
            }
            if (lines.length > 1) {
                blocks.push(lines.join('\n'));
            }
        }

        // 8. 共同历史
        {
            const items = arrOf(state, 'history')
                .filter((it) => it && it.content)
                .slice()
                .sort((a, b) => toNum(b.at) - toNum(a.at))
                .slice(0, cap(3));
            if (items.length) {
                blocks.push(`### 共同历史\n${items.map((it) => `- ${clipItem(it.content)}`).join('\n')}`);
            }
        }

        // 9. 群内梗：count>=2 的或手动记的（repeat 等），按 count 降序最多 4
        {
            const items = (Array.isArray(memes) ? memes : [])
                .filter((it) => it && it.content && (toNum(it.count) >= 2 || toNum(it.repeat) > 1 || it.manual === true || it.manual === undefined && !('count' in it)))
                .slice()
                .sort((a, b) => (toNum(b.count) || 1) - (toNum(a.count) || 1))
                .slice(0, cap(4));
            if (items.length) {
                const lines = items.map((it) => {
                    const n = toNum(it.count) || 1;
                    return `- 「${clipItem(it.content)}」出现 ${n} 次`;
                });
                blocks.push(`### 群内梗\n${lines.join('\n')}`);
            }
        }

        // 10. 可关心的事
        {
            const items = Array.isArray(care) ? care.slice(0, cap(4)) : [];
            if (items.length) {
                blocks.push(`### 可关心的事\n${items.map((it) => `- ${clipItem(it.label)}`).join('\n')}`);
            }
        }

        return blocks.join('\n');
    }

    /**
     * 拼「鲸鲸的此刻」注入片段。任何异常记 warn 后返回 ''，永不抛。
     */
    function renderContext(input = {}) {
        try {
            const { peer, qq, isGroup, messages = [], now = Date.now() } = input || {};
            const p = normalizePeer(peer);
            if (!p) {
                return '';
            }
            const t = toNum(now) || Date.now();
            const msgs = Array.isArray(messages) ? messages : [];
            let state = store.load(p);
            if (!state || typeof state !== 'object') {
                return '';
            }
            for (const field of Object.keys(FIELD_TO_KIND)) {
                if (!Array.isArray(state[field])) {
                    state[field] = [];
                }
            }

            // 1) 群梗采集（失败不影响其余块）
            let memes = arrOf(state, 'memes');
            try {
                const dirty = harvestMemes(state, msgs, t);
                if (dirty) {
                    const saved = store.save(p, state);
                    if (saved !== false) {
                        state = store.load(p); // 用裁剪后的版本
                        memes = arrOf(state, 'memes');
                    }
                }
            }
            catch (err) {
                log.warn('[evolution] 群梗采集失败：', err);
            }

            // 2) 温度
            let temperature = null;
            try {
                temperature = summarizeTemperature(msgs, t);
            }
            catch (err) {
                log.warn('[evolution] summarizeTemperature 失败：', err);
            }

            // 3) 模式（显式未过期 → 用它；否则按场合推断）
            let mode;
            let effective = 'auto';
            try {
                mode = getMode(p, t);
                effective = mode.explicit ? mode.name : inferAutoMode({ messages: msgs, now: t, temperature });
                if (!MODE_DEFINITIONS[effective]) {
                    effective = 'normal';
                }
            }
            catch (err) {
                log.warn('[evolution] 模式推断失败：', err);
                mode = getMode(p, t);
                effective = 'normal';
            }

            // 4) 导演
            let director = null;
            try {
                director = decideDirector({ messages: msgs, isGroup: !!isGroup, addressed: !isGroup, now: t });
            }
            catch (err) {
                log.warn('[evolution] decideDirector 失败：', err);
            }

            // 5) 群友印象（仅群聊；失败空串）
            let roleText = '';
            if (isGroup) {
                try {
                    const graph = buildRoleGraph(db, p, t);
                    roleText = String(renderRoleGraph(graph, { currentQq: String(qq ?? ''), maxMembers: 7 }) || '').trim();
                    if (roleText.length > 700) {
                        roleText = roleText.slice(0, 700);
                    }
                }
                catch (err) {
                    log.warn('[evolution] 群友印象渲染失败：', err);
                    roleText = '';
                }
            }

            // 6) 可关心的事
            const care = getCare(p, t);

            // 7) 拼 section；超预算就逐级砍列表（1 → 0.6 → 0.34 → 0.17 → 0）
            const scales = [1, 0.6, 0.34, 0.17, 0];
            let content = '';
            for (const scale of scales) {
                content = buildSections({ state, mode, effective, temperature, director, roleText, care, memes, scale, now: t });
                if (content.length <= PROMPT_BUDGET) {
                    break;
                }
            }
            if (content.length > PROMPT_BUDGET) {
                // 最后一档仍超：按块边界从尾部丢块（不在块中间硬切、不留下半个 ### 标题）
                const parts = content.split('\n### ');
                while (parts.length > 1 && parts.join('\n### ').length > PROMPT_BUDGET) {
                    parts.pop();
                }
                content = parts.join('\n### ');
                if (content.length > PROMPT_BUDGET) {
                    // 只剩第一块还超（病态数据）：按码点截到预算内
                    content = Array.from(content).slice(0, PROMPT_BUDGET).join('');
                }
            }
            if (!content.trim()) {
                return '';
            }
            return formatPromptSection({
                title: '鲸鲸的此刻',
                subtitle: 'Persona Evolution',
                description: DESCRIPTION,
                content,
            });
        }
        catch (err) {
            log.warn('[evolution] renderContext 失败，返回空串：', err);
            return '';
        }
    }

    function dispose() {
        // 空实现即可：会话/缓存由上层管理（store 有 dispose 也调用一下，出错吞掉）
        try {
            store.dispose?.();
        }
        catch {
            // 忽略
        }
    }

    return {
        store, remember, recall, resolve, completeRoutine,
        setMode, getMode, setLevel, getLevel, getLevels, getCare,
        observeInbound, renderContext, dispose,
    };
}
