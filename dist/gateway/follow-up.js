/**
 * dsh-napcat-bridge: 惦记着的事 (Open Loops)
 *
 * 她答应过的、想回头问一句的事，落在这一个文件里：
 *   <dshHome>/napcat/life/follow-ups.json
 *
 * 两类用途：
 *   1. 工具 follow_up 记下 / 划掉；
 *   2. 快照通道 napcat:follow_ups 把"已经到点该问了"的事注入当前会话。
 *
 * 为什么不用定时任务：真人不是靠闹钟想起你的，是下次说话时忽然想起来。
 * 定时唤醒只在她主动要"到点提醒我"时才用；这里的默认行为是"下回聊到就提一句"。
 *
 * 存储很小（几十条），整份读改写 + 原子落盘，不引额外依赖。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomInt } from 'node:crypto';
import { atomicWriteFileSync } from '../utils/atomic-write.js';
import { formatPromptSection } from '../prompt/formatter.js';

const MAX_ITEMS = 60;
const DONE_KEEP_DAYS = 30;

function pad(n) {
    return String(n).padStart(2, '0');
}

/** 注入文本里用的短时间：11-27 09:30 */
export function shortTime(ts) {
    if (!ts || Number.isNaN(ts)) {
        return '';
    }
    const d = new Date(ts);
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function normalizePeer(peer) {
    const text = String(peer || '');
    const group = text.match(/^qq-group-([^-]+)/);
    if (group) {
        return `group_${group[1]}`;
    }
    const user = text.match(/^qq-user-([^-]+)/);
    if (user) {
        return `user_${user[1]}`;
    }
    return text;
}

const RELATIVE_UNITS = {
    分钟: 60 * 1000,
    分: 60 * 1000,
    min: 60 * 1000,
    mins: 60 * 1000,
    m: 60 * 1000,
    小时: 3600 * 1000,
    时: 3600 * 1000,
    h: 3600 * 1000,
    hr: 3600 * 1000,
    hrs: 3600 * 1000,
    天: 86400 * 1000,
    日: 86400 * 1000,
    d: 86400 * 1000,
    周: 7 * 86400 * 1000,
    w: 7 * 86400 * 1000,
};

/**
 * 绝对时间按本地时区解析（老代码用 Date.parse：'2026-12-25' 是 UTC 午夜 = 北京 08:00，跟带时间的写法基准不一）。
 * 支持 2026-12-25 / 2026/12/25 / 2026年12月25日 [10:00] / 2026-12-25T10:00。纯日期默认当天 10:00。
 * 返回毫秒时间戳，认不出 / 日期溢出（2 月 30 日）→ null。
 */
function parseAbsoluteDue(text) {
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?\s*(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
        const ts = Date.parse(text.replace(' ', 'T'));
        return Number.isNaN(ts) ? null : ts;
    }
    const m = text.match(/^(\d{4})\s*[-/年]\s*(\d{1,2})\s*[-/月]\s*(\d{1,2})\s*日?(?:[\sT]+(\d{1,2})\s*(?:[:：时点]\s*(\d{0,2})\s*分?)?(?:\s*[:：]\s*(\d{0,2}))?)?$/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const hh = m[4] === undefined ? 10 : Number(m[4]);
    const mi = m[5] === undefined || m[5] === '' ? 0 : Number(m[5]);
    const ss = m[6] === undefined || m[6] === '' ? 0 : Number(m[6]);
    if (hh > 23 || mi > 59 || ss > 59) return null;
    const dt = new Date(y, mo - 1, d, hh, mi, ss, 0);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || dt.getHours() !== hh || dt.getMinutes() !== mi) return null;
    return dt.getTime();
}

/**
 * 解析"什么时候该问"。认不出来就退回 3 小时后，绝不抛错。
 * 允许：30m / 2h / 3d / 一会儿 / 今晚 / 明天 / 后天 / 过两天 / 2026-11-29 10:00
 */
export function parseDue(input, now = Date.now()) {
    const text = String(input || '').trim();
    if (!text) {
        return { dueAt: now + 3 * 3600 * 1000, label: '3 小时后' };
    }
    const relative = text.match(/^(\d+(?:\.\d+)?)\s*(分钟|分|min|mins|m|小时|时|h|hr|hrs|天|日|d|周|w)$/i);
    if (relative) {
        const count = Number(relative[1]);
        const key = String(relative[2]).toLowerCase();
        const unit = RELATIVE_UNITS[key] || RELATIVE_UNITS[relative[2]] || 0;
        if (count > 0 && unit > 0) {
            const dueAt = now + count * unit;
            return { dueAt, label: shortTime(dueAt) };
        }
    }
    const dayStart = (offset) => {
        const base = new Date(now);
        return new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 10, 0, 0, 0).getTime();
    };
    const todayAt = (hour) => {
        const base = new Date(now);
        return new Date(base.getFullYear(), base.getMonth(), base.getDate(), hour, 0, 0, 0).getTime();
    };
    switch (text) {
        case '一会儿':
        case '等下':
        case '过会儿': {
            const dueAt = now + 30 * 60 * 1000;
            return { dueAt, label: '半小时后' };
        }
        case '今晚': {
            const tonight = todayAt(20);
            const dueAt = tonight > now ? tonight : now + 2 * 3600 * 1000;
            return { dueAt, label: shortTime(dueAt) };
        }
        case '明天':
        case '明早':
            return { dueAt: dayStart(1), label: shortTime(dayStart(1)) };
        case '过两天':
        case '后天':
            return { dueAt: dayStart(2), label: shortTime(dayStart(2)) };
        case '大后天':
            return { dueAt: dayStart(3), label: shortTime(dayStart(3)) };
        case '下周':
            return { dueAt: dayStart(7), label: shortTime(dayStart(7)) };
        default:
            break;
    }
    const absolute = parseAbsoluteDue(text);
    if (absolute !== null) {
        if (absolute > now) {
            return { dueAt: absolute, label: shortTime(absolute) };
        }
        // 给的时间已经过了：还是按默认 3 小时后，但带 fallback 标记让调用方说清楚
        return { dueAt: now + 3 * 3600 * 1000, label: '3 小时后', fallback: true };
    }
    // 认不出来：退回 3 小时后，并带 fallback 标记（别静默当成设对了）
    return { dueAt: now + 3 * 3600 * 1000, label: '3 小时后', fallback: true };
}

export class FollowUpStore {
    constructor(options = {}) {
        const dshHome = options.dshHome || process.env.DSH_HOME || '';
        this.file = path.join(dshHome, 'JINGJINGbot', 'life', 'follow-ups.json');
        this.logger = options.logger;
        this.items = [];
        this.loaded = false;
    }

    load() {
        if (this.loaded) {
            return this.items;
        }
        this.loaded = true;
        try {
            const raw = fs.readFileSync(this.file, 'utf8');
            const parsed = JSON.parse(raw);
            this.items = Array.isArray(parsed?.items) ? parsed.items : [];
        }
        catch {
            this.items = [];
        }
        return this.items;
    }

    save() {
        try {
            fs.mkdirSync(path.dirname(this.file), { recursive: true });
            atomicWriteFileSync(this.file, JSON.stringify({ version: 1, items: this.items }, null, 2), 'utf-8');
        }
        catch (err) {
            this.logger?.warn?.('[FollowUp] 落盘失败（不影响对话）:', err instanceof Error ? err.message : err);
        }
    }

    prune(now = Date.now()) {
        const cutoff = now - DONE_KEEP_DAYS * 86400 * 1000;
        this.items = this.items.filter((item) => item && (item.status !== 'done' || (item.doneAt || 0) > cutoff));
        if (this.items.length > MAX_ITEMS) {
            // 先丢最早的已完成项，再丢最早的未完成项
            this.items.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            for (let i = 0; i < this.items.length && this.items.length > MAX_ITEMS; i++) {
                if (this.items[i]?.status === 'done') {
                    this.items.splice(i, 1);
                    i--;
                }
            }
            while (this.items.length > MAX_ITEMS) {
                this.items.shift();
            }
        }
    }

    add({ peer, what, who, dueAt, createdAt = Date.now() }) {
        this.load();
        this.prune(createdAt);
        const item = {
            id: `fu_${createdAt}_${randomInt(1000, 9999)}`,
            peer: normalizePeer(peer),
            what: String(what || '').trim(),
            who: String(who || '').trim(),
            dueAt: Number(dueAt) || createdAt + 3 * 3600 * 1000,
            createdAt,
            status: 'open',
            doneAt: 0,
        };
        if (!item.what) {
            throw new Error('要记的事不能是空的');
        }
        this.items.push(item);
        this.save();
        return item;
    }

    /** 某会话里还没划掉的条目，按到期时间排序 */
    listOpen(peer, now = Date.now()) {
        this.load();
        const normalized = normalizePeer(peer);
        return this.items
            .filter((item) => item && item.status === 'open' && item.peer === normalized)
            .sort((a, b) => (a.dueAt || 0) - (b.dueAt || 0));
    }

    /** 只需要"已经到点"的：还没到点的不提，免得提前打听 */
    listDue(peer, now = Date.now()) {
        return this.listOpen(peer, now).filter((item) => (item.dueAt || 0) <= now);
    }

    close(id) {
        this.load();
        const item = this.items.find((it) => it && it.id === id);
        if (!item) {
            return undefined;
        }
        item.status = 'done';
        item.doneAt = Date.now();
        this.save();
        return item;
    }

    /** 渲染成注入文本：只列已经到点的 */
    renderPrompt(peer, now = Date.now()) {
        const due = this.listDue(peer, now);
        if (due.length === 0) {
            return '';
        }
        const lines = due.map((item) => {
            const who = item.who ? `${item.who}：` : '';
            return `- ${who}${item.what}（${shortTime(item.dueAt)} 就该问了）`;
        });
        return formatPromptSection({
            title: '你惦记着的事',
            subtitle: 'Open Loops',
            description: '这些是你自己记下来的，不用逐条汇报；话说到那儿了、时机合适就问一句，事过去了就 follow_up 划掉。',
            content: lines.join('\n'),
        });
    }
}

export function createFollowUpStore(options = {}) {
    return new FollowUpStore(options);
}

/**
 * 注册 napcat:follow_ups 快照通道。
 * 只在有已到点条目时注入；内容不变不会重复注入（SnapshotHub 自己比对）。
 */
export function registerFollowUpProvider(snapshotManager, options = {}) {
    const store = options.store;
    if (!snapshotManager || typeof snapshotManager.registerProvider !== 'function' || !store) {
        return () => { };
    }
    const provider = {
        name: 'napcat:follow_ups',
        order: 34,
        qqOnly: true,
        provide: (session) => {
            try {
                if (options.getEnabled?.() === false) {
                    return '';
                }
                return store.renderPrompt(session?.peer || '');
            }
            catch (err) {
                options.logger?.warn?.('[FollowUp] 渲染失败:', err instanceof Error ? err.message : err);
                return '';
            }
        },
    };
    return snapshotManager.registerProvider(provider);
}
