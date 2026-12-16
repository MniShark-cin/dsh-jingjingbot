/**
 * dsh-napcat-bridge: 日记存储层（纯文件操作，不依赖 DSH 运行时，可单独测试）
 *
 * 位置：<dshHome>/napcat/diary/YYYY-MM.md
 * 条目格式：
 *   ## 2026-11-26 06:12 周四
 *   <正文>
 *
 * 设计原则：
 * - 只给她自己看：不进任何 prompt、不进群聊、不进记忆注入
 * - 按月一个文件，方便人肉翻，也方便整月归档
 * - 正文里出现的 '## ' 会被降级成 '### '，防止伪造条目边界
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const MAX_ENTRY_CHARS = 4000;

export function diaryDir(dshHome) {
    return path.join(dshHome, 'JINGJINGbot', 'diary');
}

export function monthKey(date) {
    const p = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}`;
}

export function diaryFile(dshHome, date) {
    return path.join(diaryDir(dshHome), `${monthKey(date)}.md`);
}

function stamp(date) {
    const p = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`;
}

/** 追加一条。返回 { ok, file, chars } */
export function appendEntry(dshHome, content, now = new Date()) {
    const text = String(content ?? '').trim();
    if (!text) {
        return { ok: false, error: '空的' };
    }
    if (text.length > MAX_ENTRY_CHARS) {
        return { ok: false, error: `太长了（最多 ${MAX_ENTRY_CHARS} 字）` };
    }
    const safe = text.replace(/^##\s+/gm, '### ');
    const file = diaryFile(dshHome, now);
    const block = `\n## ${stamp(now)} ${WEEKDAYS[now.getDay()]}\n${safe}\n`;
    try {
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.appendFileSync(file, block, 'utf8');
        return { ok: true, file, chars: safe.length };
    }
    catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
}

/** 把一个月文件切成条目 */
export function parseEntries(raw) {
    const text = String(raw || '').replace(/^\uFEFF/, '');
    const out = [];
    const re = /^## (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) (周[一二三四五六日])\s*$/;
    let cur = null;
    for (const line of text.split(/\r?\n/)) {
        const m = line.match(re);
        if (m) {
            if (cur) out.push({ ...cur, text: cur.lines.join('\n').trim() });
            cur = { date: m[1], time: m[2], weekday: m[3], lines: [] };
        }
        else if (cur) {
            cur.lines.push(line);
        }
    }
    if (cur) out.push({ ...cur, text: cur.lines.join('\n').trim() });
    return out.filter((e) => e.text);
}

/**
 * 读日记。
 * - date 给了 → 只读那一天的
 * - 没给 → 从最新往前取 limit 条（跨月会往前一个文件找）
 */
export function readEntries(dshHome, { date, limit = 3, now = new Date() } = {}) {
    const wantDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? date.trim() : '';
    const max = Math.max(1, Math.min(20, Number.isFinite(limit) ? Math.floor(limit) : 3));

    if (wantDate) {
        const d = new Date(`${wantDate}T12:00:00`);
        if (Number.isNaN(d.getTime())) {
            return { ok: false, error: '日期不对，要 YYYY-MM-DD' };
        }
        const file = diaryFile(dshHome, d);
        let raw = '';
        try {
            raw = fs.readFileSync(file, 'utf8');
        }
        catch {
            return { ok: true, entries: [], note: `${wantDate} 没有写` };
        }
        const entries = parseEntries(raw).filter((e) => e.date === wantDate);
        return entries.length
            ? { ok: true, entries }
            : { ok: true, entries: [], note: `${wantDate} 没有写` };
    }

    const entries = [];
    const cursor = new Date(now.getTime());
    for (let i = 0; i < 13 && entries.length < max; i++) {
        let raw = '';
        try {
            raw = fs.readFileSync(diaryFile(dshHome, cursor), 'utf8');
        }
        catch {
            raw = '';
        }
        if (raw) {
            const month = parseEntries(raw);
            for (let k = month.length - 1; k >= 0 && entries.length < max; k--) {
                entries.push(month[k]);
            }
        }
        // 往上一月（先把日归一，避免 31 号溢出）
        cursor.setDate(1);
        cursor.setMonth(cursor.getMonth() - 1);
    }
    entries.sort((a, b) => (a.date + a.time < b.date + b.time ? 1 : -1));
    return { ok: true, entries: entries.slice(0, max).map((e) => ({ date: e.date, time: e.time, weekday: e.weekday, text: e.text })) };
}
