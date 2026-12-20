/**
 * 鲸鲸人格进化 v0.4.0：关系记忆存储（每 peer 一个 JSON）
 * 同步读写；坏文件/缺字段兜底；写盘原子化，失败只 warn 绝不抛。
 */
import * as os from 'node:os';
import * as path from 'node:path';
import * as fs from 'node:fs';
import * as crypto from 'node:crypto';
import { atomicWriteFileSync } from '../utils/atomic-write.js';

export const EVOLUTION_KINDS = ['fact', 'relation', 'event', 'promise', 'change', 'opinion', 'history', 'correction', 'meme'];
export const MEMBER_LEVELS = ['mention', 'care', 'initiate'];

// 契约里每个 kind 对应的数组字段名
const KIND_FIELDS = {
    fact: 'facts', relation: 'relations', event: 'events', promise: 'promises',
    change: 'changes', opinion: 'opinions', history: 'history', correction: 'corrections', meme: 'memes',
    care: 'care',
};

// 各数组上限
const ARRAY_LIMITS = {
    facts: 60, relations: 40, events: 40, promises: 40, changes: 30,
    opinions: 30, history: 30, corrections: 30, memes: 60, care: 40,
};
const MEMBERS_LIMIT = 80;
const SEEN_MSG_LIMIT = 300;
const PEER_RE = /^(group|user)_\d+$/;

/** 文本清洗：去控制符、尖括号换全角 ‹›、合并空白、trim、按字符截断。 */
export function cleanText(value, max = 300) {
    let s = value === undefined || value === null ? '' : String(value);
    s = s.replace(/[\u0000-\u001f\u007f]+/g, ' ');
    s = s.replace(/</g, '‹').replace(/>/g, '›');
    s = s.replace(/\s+/g, ' ').trim();
    const lim = Number.isFinite(Number(max)) && Number(max) > 0 ? Math.floor(Number(max)) : 300;
    if (s.length > lim) s = s.slice(0, lim);
    return s;
}

function str(v, max = 60) {
    return cleanText(v, max);
}

/** 生成条目 id：ev_<kind>_<now>_<4位随机>（kind 可为单数或数组名）。 */
function makeId(kind, now = Date.now()) {
    const k = (kind === 'memes') ? 'meme' : String(kind || 'fact');
    const rand = crypto.randomBytes(2).toString('hex').slice(0, 4);
    return `ev_${k}_${now}_${rand}`;
}

function num(v, fallback = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
}

function bool(v) {
    return v === true || v === 1 || v === '1' || v === 'true';
}

/** 记忆条目：缺字段补齐，文本字段清洗，id 缺失时生成一个占位 */
function normalizeEntry(raw, field, now = 0) {
    const e = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const at = num(e.at, 0);
    const base = {
        id: String(e.id || '').trim() || makeId(field === 'promises' ? 'promise' : field === 'corrections' ? 'correction' : field === 'care' ? 'care' : field.replace(/s$/, ''), at || now),
        content: str(e.content, 300),
        about: str(e.about, 60),
        topic: str(e.topic, 60),
        quote: str(e.quote, 60),
        relatedTo: str(e.relatedTo, 60),
        at,
        updatedAt: num(e.updatedAt, at),
        repeat: Math.max(1, Math.floor(num(e.repeat, 1)) || 1),
        dueAt: num(e.dueAt, 0),
        careNote: str(e.careNote, 120),
        careAt: num(e.careAt, 0),
        resolved: bool(e.resolved),
        resolvedAt: num(e.resolvedAt, 0),
        resolvedNote: str(e.resolvedNote, 120),
    };
    if (field === 'promises') {
        base.status = e.status === 'done' ? 'done' : str(e.status, 20) || 'open';
        if (e.doneAt !== undefined) base.doneAt = num(e.doneAt, 0);
    }
    if (field === 'care') {
        // state.care 的条目结构更小：id, content, about, dueAt, resolved, resolvedAt, at
        return {
            id: base.id,
            content: base.content,
            about: base.about,
            dueAt: num(e.dueAt, 0),
            resolved: base.resolved,
            resolvedAt: base.resolvedAt,
            resolvedNote: base.resolvedNote,
            updatedAt: base.updatedAt,
            repeat: base.repeat,
            at,
        };
    }
    // 各类可能带的扩展字段（群梗的 count/firstAt/lastAt 等）原样保留
    for (const k of ['count', 'firstAt', 'lastAt', 'kind', 'status', 'doneAt']) {
        if (e[k] !== undefined && base[k] === undefined) base[k] = e[k];
    }
    return base;
}

/** 空状态：全新对象，不带共享引用。 */
export function emptyState(peer) {
    const p = typeof peer === 'string' ? peer : '';
    return {
        version: 1,
        peer: PEER_RE.test(p) ? p : '',
        facts: [], relations: [], events: [], promises: [], changes: [], opinions: [],
        history: [], corrections: [], memes: [], care: [],
        members: {},
        levels: {},
        routine: { date: '', plan: '', extra: '', done: false, doneAt: 0, note: '', previous: null },
        mode: { name: 'auto', setBy: '', setAt: 0, ttlHours: 0, expiresAt: 0 },
        meta: { createdAt: 0, updatedAt: 0, seenMsgIds: [] },
    };
}

/** 把任意来源的对象补成完整状态（load 与 update 共用）。 */
function normalizeState(raw, peer) {
    const base = emptyState(peer);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
    const st = base;
    for (const field of Object.keys(ARRAY_LIMITS)) {
        const arr = raw[field];
        st[field] = Array.isArray(arr) ? arr.map(e => normalizeEntry(e, field)) : [];
    }
    if (raw.members && typeof raw.members === 'object' && !Array.isArray(raw.members)) {
        for (const [qq, v] of Object.entries(raw.members)) {
            if (!v || typeof v !== 'object') continue;
            st.members[String(qq)] = {
                name: str(v.name, 60),
                firstSeenAt: num(v.firstSeenAt, 0),
                lastSeenAt: num(v.lastSeenAt, 0),
                // 上次写盘时间：observeInbound 用它做 6 小时节流，别丢
                lastWriteAt: num(v.lastWriteAt, 0),
                // 用过的旧名字（改名后还能把按旧名字记的 about 映射回这个 QQ）
                aliases: Array.isArray(v.aliases)
                    ? v.aliases.map((x) => str(x, 60)).filter(Boolean).slice(-8)
                    : [],
            };
        }
    }
    if (raw.levels && typeof raw.levels === 'object' && !Array.isArray(raw.levels)) {
        for (const [qq, lv] of Object.entries(raw.levels)) {
            const v = String(lv);
            if (MEMBER_LEVELS.includes(v)) st.levels[String(qq)] = v;
        }
    }
    if (raw.routine && typeof raw.routine === 'object' && !Array.isArray(raw.routine)) {
        const r = raw.routine;
        st.routine = {
            date: str(r.date, 20),
            updatedAt: num(r.updatedAt, 0),
            plan: str(r.plan, 300),
            extra: str(r.extra, 300),
            done: bool(r.done),
            doneAt: num(r.doneAt, 0),
            note: str(r.note, 300),
            previous: r.previous && typeof r.previous === 'object' && !Array.isArray(r.previous)
                ? {
                    date: str(r.previous.date, 20),
                    plan: str(r.previous.plan, 300),
                    extra: str(r.previous.extra, 300),
                    done: bool(r.previous.done),
                    note: str(r.previous.note, 300),
                }
                : null,
        };
    }
    if (raw.mode && typeof raw.mode === 'object' && !Array.isArray(raw.mode)) {
        const m = raw.mode;
        const name = String(m.name || 'auto');
        st.mode = {
            name: Object.prototype.hasOwnProperty.call(MODE_NAMES, name) ? name : 'auto',
            setBy: str(m.setBy, 60),
            setAt: num(m.setAt, 0),
            ttlHours: num(m.ttlHours, 0),
            expiresAt: num(m.expiresAt, 0),
        };
    }
    if (raw.meta && typeof raw.meta === 'object' && !Array.isArray(raw.meta)) {
        const m = raw.meta;
        st.meta = {
            createdAt: num(m.createdAt, 0),
            updatedAt: num(m.updatedAt, 0),
            seenMsgIds: Array.isArray(m.seenMsgIds) ? m.seenMsgIds.slice(-SEEN_MSG_LIMIT).map(x => String(x)) : [],
        };
    }
    return st;
}

// store.js 只需认这 7 个模式名（避免与 director.js 互相依赖）
const MODE_NAMES = { auto: 1, normal: 1, steward: 1, night: 1, humor: 1, focus: 1, celebrate: 1 };

/** 条目是否「已完成/已解决」：resolved、promise 的 status==='done'，或 care 有 done/resolvedAt */
function isDone(field, e) {
    if (!e || typeof e !== 'object') return true;
    if (field === 'promises') return e.status === 'done' || e.resolved === true;
    if (field === 'care') return e.resolved === true || (e.done === true);
    return e.resolved === true;
}

/**
 * 裁剪：数组超限时先丢已完成/已解决的旧条目（从最老的开始），再丢最老的（at 升序）。
 * members 最多 80，保留 lastSeenAt 最新的。原地修改并返回 state。
 */
export function pruneState(state, now = Date.now()) {
    try {
        if (!state || typeof state !== 'object') return state;
        for (const [field, limit] of Object.entries(ARRAY_LIMITS)) {
            const arr = state[field];
            if (!Array.isArray(arr)) { state[field] = []; continue; }
            if (arr.length <= limit) continue;
            // 先按 at 升序排（稳定：同 at 保持原顺序），最老的在前
            const sorted = arr.map((e, i) => ({ e, i, at: num(e && e.at, 0) }))
                .sort((a, b) => (a.at - b.at) || (a.i - b.i));
            const keep = [];
            let over = sorted.length - limit;
            // 第一轮：已完成的从最老开始丢
            const after1 = [];
            for (const item of sorted) {
                if (over > 0 && isDone(field, item.e)) { over -= 1; continue; }
                after1.push(item);
            }
            // 第二轮：剩下的仍超限，丢最老的
            const after2 = after1.length > limit ? after1.slice(after1.length - limit) : after1;
            state[field] = after2.map(x => x.e);
        }
        // members 保留 lastSeenAt 最新的 80 个
        if (state.members && typeof state.members === 'object') {
            const entries = Object.entries(state.members);
            if (entries.length > MEMBERS_LIMIT) {
                entries.sort((a, b) => num(b[1] && b[1].lastSeenAt, 0) - num(a[1] && a[1].lastSeenAt, 0));
                const kept = {};
                for (const [qq, v] of entries.slice(0, MEMBERS_LIMIT)) kept[qq] = v;
                state.members = kept;
            }
        }
        // seenMsgIds 上限 300（保留最近）
        if (state.meta && Array.isArray(state.meta.seenMsgIds) && state.meta.seenMsgIds.length > SEEN_MSG_LIMIT) {
            state.meta.seenMsgIds = state.meta.seenMsgIds.slice(-SEEN_MSG_LIMIT);
        }
        return state;
    } catch {
        return state;
    }
}

export class EvolutionStore {
    /**
     * @param {{dshHome?: string, logger?: any}} opts 默认 dshHome = DSH_HOME || ~/.dsh
     */
    constructor({ dshHome, logger } = {}) {
        const home = dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
        this.dshHome = home;
        this.dir = path.join(home, 'JINGJINGbot', 'evolution', 'peers');
        this.logger = logger || null;
        this.disposed = false;
    }

    _warn(msg, err) {
        try {
            const l = this.logger;
            if (l && typeof l.warn === 'function') l.warn(msg, err && err.message ? err.message : err);
            else if (l && typeof l.log === 'function') l.log('warn', msg, err && err.message ? err.message : err);
        } catch { /* 日志失败不影响主流程 */ }
    }

    /** peer 是否在白名单内（group_数字 / user_数字） */
    static isValidPeer(peer) {
        return typeof peer === 'string' && PEER_RE.test(peer);
    }

    _file(peer) {
        return path.join(this.dir, `${peer}.json`);
    }

    /** 同步读 JSON；不存在/坏了 → emptyState(peer)，不抛。 */
    load(peer) {
        try {
            if (!EvolutionStore.isValidPeer(peer)) return emptyState(peer);
            const file = this._file(peer);
            if (!fs.existsSync(file)) return emptyState(peer);
            const text = fs.readFileSync(file, 'utf-8');
            let raw;
            try {
                raw = JSON.parse(text);
            } catch (err) {
                this._warn(`[evolution/store] ${peer} 的 JSON 损坏，按空状态处理`, err);
                return emptyState(peer);
            }
            const st = normalizeState(raw, peer);
            // 裁一下坏文件里塞进来的超大数组（按 now 裁）
            try { pruneState(st, Date.now()); } catch { /* ignore */ }
            return st;
        } catch (err) {
            this._warn(`[evolution/store] 读取 ${peer} 失败，按空状态处理`, err);
            return emptyState(peer);
        }
    }

    /** 原子写（tmp + rename）；失败 warn，绝不抛；返回是否写成功。 */
    save(peer, state) {
        try {
            if (!EvolutionStore.isValidPeer(peer)) {
                this._warn(`[evolution/store] 非法 peer，拒绝写入：${String(peer)}`);
                return false;
            }
            if (!state || typeof state !== 'object') {
                this._warn(`[evolution/store] ${peer} 状态为空，拒绝写入`);
                return false;
            }
            const st = normalizeState(state, peer);
            st.version = 1;
            st.peer = peer;
            if (!st.meta.createdAt) st.meta.createdAt = Date.now();
            const file = this._file(peer);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            atomicWriteFileSync(file, JSON.stringify(st, null, 2), 'utf-8');
            return true;
        } catch (err) {
            this._warn(`[evolution/store] 写入 ${String(peer)} 失败`, err);
            return false;
        }
    }

    /** load → mutator → 更新 meta.updatedAt → 裁剪 → save → 返回 state。 */
    update(peer, mutator) {
        if (!EvolutionStore.isValidPeer(peer)) {
            this._warn(`[evolution/store] 非法 peer，拒绝 update：${String(peer)}`);
            return emptyState(peer);
        }
        const state = this.load(peer);
        try {
            if (typeof mutator === 'function') mutator(state);
        } catch (err) {
            this._warn(`[evolution/store] update(${peer}) 的 mutator 抛错，放弃本次写入`, err);
            // 半改的状态不写盘（旧版照常 save，落盘内容可能自相矛盾）
            return state;
        }
        const now = Date.now();
        try {
            if (!state.meta || typeof state.meta !== 'object') state.meta = { createdAt: now, updatedAt: now, seenMsgIds: [] };
            if (!state.meta.createdAt) state.meta.createdAt = now;
            state.meta.updatedAt = now;
            pruneState(state, now);
        } catch (err) {
            this._warn(`[evolution/store] update(${peer}) 收尾失败`, err);
        }
        this.save(peer, state);
        return state;
    }

    dispose() { this.disposed = true; }
}

export default EvolutionStore;
