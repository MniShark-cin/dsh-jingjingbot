/**
 * 鲸鲸人格进化 v0.4.0：群内角色关系图（基于证据的群友印象）
 * 只做群；db 为空/查询报错 → 返回空图，绝不抛。
 */
const DAY = 24 * 60 * 60 * 1000;
const WINDOW_21 = 21 * DAY;
const LOOKBACK_MSGS = 200;
const EDGE_GAP_SEC = 180;
const KEYWORD_MSGS = 500;

const TECH_WORDS = ['配方', '合成', '报错', '崩溃', '整合包', 'mod', '版本', '机制', '原理', 'tps', '服务器', '配置', '教程', '攻略', '任务'];
const FUN_WORDS = ['哈哈', '笑死', '绷不住', '离谱', '乐子', '整活', '吐槽', '难绷', '典', '草'];
const ARGUE_WORDS = ['不对', '其实', '但是', '可是', '不一定', '反而', '怎么就', '凭什么', '确定吗'];
const HELP_WORDS = ['求助', '帮', '怎么', '有没有', '谁', '知道', '问一下'];
const SERIOUS_WORDS = ['累', '难受', '失眠', '睡不好', '难过', '崩溃', '压力', '想哭', '求助', '请问', '谢谢'];

const TONE_HINT = {
    认真: '聊正事就认真点，少开玩笑',
    贫嘴: '可以接梗贫两句',
    自然: '正常聊',
};

function num(v, d = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : d;
}

/** 时间归一化：秒级 → 毫秒；无效 → NaN */
function toMs(t) {
    let n = Number(t);
    if (!Number.isFinite(n) || n <= 0) return NaN;
    if (n < 1e11) n *= 1000;
    return n;
}

function textOf(v) {
    return typeof v === 'string' ? v : (v === undefined || v === null ? '' : String(v));
}

/** 某词表在文本中的命中次数（不同词各记一次；文本小写处理英文） */
function hits(text, words) {
    const s = textOf(text).toLowerCase();
    let n = 0;
    for (const w of words) if (s.includes(w)) n += 1;
    return n;
}

function charLen(s) {
    return Array.from(String(s || '')).length;
}

function truncChars(s, max) {
    const arr = Array.from(String(s || ''));
    return arr.length > max ? arr.slice(0, max).join('') : arr.join('');
}

function prepare(db, sql) {
    try {
        return db.db.prepare(sql);
    } catch {
        return null;
    }
}

function all(stmt, ...args) {
    try {
        if (!stmt || typeof stmt.all !== 'function') return [];
        const rows = stmt.all(...args);
        return Array.isArray(rows) ? rows : [];
    } catch {
        return [];
    }
}

/** 本地时间 0:00–5:59 */
function isLateNight(ms) {
    try {
        const h = new Date(ms).getHours();
        return h >= 0 && h < 6;
    } catch {
        return false;
    }
}

/**
 * 建图：成员统计（最近 21 天）+ 角色印象 + 相处提示 + 互动边。
 * → { peer, generatedAt, members: [{ qq, name, count, lastAt, firstAt, days, roles: [], tone, note }], edges: [{ a, b, aName, bName, weight, label }] }
 */
export function buildRoleGraph(db, peer, now = Date.now()) {
    try {
        const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
        const p = textOf(peer);
        const graph = { peer: p, generatedAt: nowMs, members: [], edges: [] };
        if (!db || typeof p !== 'string' || !p.startsWith('group_')) return graph;
        let inner = null;
        try { inner = db.db; } catch { inner = null; }
        if (!inner || typeof inner.prepare !== 'function') return graph;

        const since = nowMs - WINDOW_21;
        // 1. 最近 21 天发言统计（25 个成员放不下太多关键词，按契约 LIMIT 30）
        // sender_name 取「最新一条」的：子查询按 time 倒序拿第一条。（旧版 MAX(sender_name) 是字典序最大，
        // 改名后可能显示旧名/错名；同时带 MAX(time)+MIN(time) 两个聚合，裸列语义也不保证。）
        const stmtMembers = prepare(db, "SELECT user_id, (SELECT m2.sender_name FROM messages m2 WHERE m2.peer=messages.peer AND m2.user_id=messages.user_id AND m2.self=0 AND m2.source='qq' ORDER BY m2.time DESC LIMIT 1) AS name, COUNT(*) AS cnt, MAX(time) AS last_time, MIN(time) AS first_time FROM messages WHERE peer=? AND self=0 AND source='qq' AND time>=? GROUP BY user_id ORDER BY cnt DESC LIMIT 30");
        const rows = all(stmtMembers, p, since).filter(r => r && r.user_id !== undefined && r.user_id !== null && String(r.user_id).trim() !== '');

        // 2. 全量首次出现
        const firstAll = new Map();
        try {
            const stmtFirst = prepare(db, "SELECT user_id, MIN(time) AS first_time FROM messages WHERE peer=? AND self=0 AND source='qq' GROUP BY user_id");
            if (stmtFirst) {
                for (const r of all(stmtFirst, p)) {
                    if (!r || r.user_id === undefined || r.user_id === null) continue;
                    const ft = toMs(r.first_time);
                    if (Number.isFinite(ft)) firstAll.set(String(r.user_id), ft);
                }
            }
        } catch { /* 拿不到就用 21 天窗口的 first_time */ }

        // 3. 最近 200 条 (user_id, time)，按 time 升序
        const seq = [];
        try {
            const stmtSeq = prepare(db, "SELECT user_id, time FROM messages WHERE peer=? AND self=0 AND source='qq' ORDER BY time DESC LIMIT ?");
            if (stmtSeq) {
                const raw = all(stmtSeq, p, LOOKBACK_MSGS);
                for (const r of raw) {
                    if (!r || r.user_id === undefined || r.user_id === null) continue;
                    const t = toMs(r.time);
                    if (!Number.isFinite(t)) continue;
                    seq.push({ u: String(r.user_id), t });
                }
                seq.sort((a, b) => a.t - b.t);
            }
        } catch { /* 没有边也能出成员 */ }

        // 4. 最近 21 天最多 500 条内容（按 user_id 汇总关键词）
        const kwByUser = new Map(); // u → { tech, fun, argue, help, serious, late, msgs }
        try {
            const stmtKw = prepare(db, "SELECT user_id, content, time FROM messages WHERE peer=? AND self=0 AND source='qq' AND time>=? ORDER BY time DESC LIMIT ?");
            if (stmtKw) {
                const kwRows = all(stmtKw, p, since, KEYWORD_MSGS);
                for (const r of kwRows) {
                    if (!r || r.user_id === undefined || r.user_id === null) continue;
                    const u = String(r.user_id);
                    const content = textOf(r.content);
                    const t = toMs(r.time);
                    if (!kwByUser.has(u)) kwByUser.set(u, { tech: 0, fun: 0, argue: 0, help: 0, serious: 0, late: 0, msgs: 0 });
                    const k = kwByUser.get(u);
                    k.msgs += 1;
                    k.tech += hits(content, TECH_WORDS);
                    k.fun += hits(content, FUN_WORDS);
                    k.help += hits(content, HELP_WORDS);
                    k.argue += hits(content, ARGUE_WORDS);
                    k.serious += hits(content, SERIOUS_WORDS);
                    if (Number.isFinite(t) && isLateNight(t)) k.late += 1;
                }
            }
        } catch { /* 关键词统计拿不到就少些角色 */ }

        // 名字表（用于边里的 aName/bName）
        const names = new Map();
        const members = [];
        for (const r of rows) {
            const qq = String(r.user_id);
            const name = textOf(r.name).trim() || qq;
            const cnt = Math.max(0, Math.floor(num(r.cnt, 0)));
            const lastAt = toMs(r.last_time);
            let firstAt = firstAll.get(qq);
            if (!Number.isFinite(firstAt)) firstAt = toMs(r.first_time);
            if (!Number.isFinite(firstAt)) firstAt = 0;
            if (!Number.isFinite(lastAt)) lastAt = firstAt || nowMs;
            const days = Math.max(1, Math.round((nowMs - firstAt) / DAY));
            const kw = kwByUser.get(qq) || { tech: 0, fun: 0, argue: 0, help: 0, serious: 0, late: 0, msgs: 0 };

            // 角色印象（按证据，最多 3 个）
            const roles = [];
            if (kw.tech >= 2) roles.push('整合包专家');
            if (kw.fun >= 3) roles.push('负责发乐子');
            if (kw.late >= 3) roles.push('经常半夜出现');
            if (kw.argue >= 2) roles.push('爱抬杠');
            if (cnt <= 5 && (kw.tech >= 1 || kw.help >= 1)) roles.push('潜水但关键时刻会说话');
            if (firstAt >= nowMs - 14 * DAY) roles.push('新来的');
            if (firstAt < nowMs - 60 * DAY) roles.push('老成员');
            const finalRoles = roles.slice(0, 3);

            // tone
            let tone = '自然';
            if (kw.serious >= 2) tone = '认真';
            else if (kw.fun >= 3) tone = '贫嘴';

            // note：一句话（≤60 字）
            let note;
            const hasExpert = finalRoles.includes('整合包专家');
            const hasFun = finalRoles.includes('负责发乐子');
            const hasNight = finalRoles.includes('经常半夜出现');
            if (hasExpert) {
                note = '熟面孔，常聊整合包' + (tone === '认真' ? '；聊正事的时候认真点' : (tone === '贫嘴' ? '；平时可以接梗贫两句' : '；有问题可以问他'));
            } else if (hasFun) {
                note = tone === '贫嘴' ? '群里的乐子担当，爱接梗也能贫两句' : '群里的乐子担当，有乐子总能接上';
            } else if (hasNight) {
                note = '半夜常出现，夜里可以搭句话';
            } else if (finalRoles.includes('爱抬杠')) {
                note = '有想法，聊起来爱较真，别急着辩';
            } else if (finalRoles.includes('新来的')) {
                note = '新来的，还不熟，可以主动打个招呼';
            } else if (tone === '认真') {
                note = '聊正事的时候比较认真，别乱开玩笑';
            } else if (finalRoles.includes('老成员')) {
                note = '老成员，群里的熟面孔';
            } else {
                note = cnt >= 3 ? '常来，话不算多' : '话不算多';
            }
            note = truncChars(note, 60);

            names.set(qq, name);
            members.push({ qq, name, count: cnt, lastAt, firstAt, days, roles: finalRoles, tone, note });
        }

        // 互动边：相邻两条（≤180 秒）不同人 → pair 权重 +1；取权重 ≥2 的前 6 条
        const pairW = new Map();
        for (let i = 1; i < seq.length; i++) {
            const a = seq[i - 1];
            const b = seq[i];
            if (a.u === b.u) continue;
            if (Math.abs(b.t - a.t) > EDGE_GAP_SEC * 1000) continue;
            const [lo, hi] = a.u < b.u ? [a.u, b.u] : [b.u, a.u];
            const key = `${lo}\u0001${hi}`;
            pairW.set(key, (pairW.get(key) || 0) + 1);
        }
        const edges = [...pairW.entries()]
            .filter(([, w]) => w >= 2)
            .sort((x, y) => y[1] - x[1])
            .slice(0, 6)
            .map(([key, weight]) => {
                const [a, b] = key.split('\u0001');
                return {
                    a, b,
                    aName: names.get(a) || a,
                    bName: names.get(b) || b,
                    weight,
                    label: '常接话',
                };
            });

        graph.members = members;
        graph.edges = edges;
        return graph;
    } catch {
        try {
            const p = textOf(peer);
            const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
            return { peer: p, generatedAt: nowMs, members: [], edges: [] };
        } catch {
            return { peer: '', generatedAt: Date.now(), members: [], edges: [] };
        }
    }
}

/**
 * 渲染成纯文本（≤700 字）。currentQq 的那个人放第一行并标注（正在跟你说话）。
 * 每条：名字 + QQ + 角色(≤2个) + ； + 相处提示。
 */
export function renderRoleGraph(graph, { currentQq = '', maxMembers = 8 } = {}) {
    try {
        const MAX_LEN = 700;
        const members = (graph && Array.isArray(graph.members)) ? graph.members.filter(m => m && typeof m === 'object') : [];
        if (members.length === 0) return '';
        let limit = Number.isFinite(Number(maxMembers)) ? Math.floor(Number(maxMembers)) : 8;
        if (limit < 1) return '';
        const cur = currentQq === undefined || currentQq === null ? '' : String(currentQq).trim();

        // 当前说话人排第一（若在图里），其余保持原顺序
        const ordered = [];
        let curMember = null;
        for (const m of members) {
            if (cur && String(m.qq) === cur && !curMember) { curMember = m; continue; }
            ordered.push(m);
        }
        const list = curMember ? [curMember, ...ordered] : ordered;

        const lineFor = (m, nameOverride) => {
            const qq = textOf(m.qq);
            const name = nameOverride !== undefined ? nameOverride : (textOf(m.name).trim() || qq);
            const roles = Array.isArray(m.roles) ? m.roles.filter(r => typeof r === 'string' && r).slice(0, 2) : [];
            const roleText = roles.length ? roles.join('、') : '常来';
            const hint = TONE_HINT[m.tone] || TONE_HINT.自然;
            const mark = cur && qq === cur ? '（正在跟你说话）' : '';
            return `- ${name}(${qq})${mark}：${roleText}；${hint}`;
        };

        const lines = [];
        let total = 0;
        for (const m of list) {
            if (lines.length >= limit) break;
            let line = lineFor(m);
            let ll = charLen(line) + (lines.length ? 1 : 0);
            if (total + ll > MAX_LEN) {
                // 单条太长就截短名字/角色再试
                if (lines.length === 0) {
                    const qq = textOf(m.qq);
                    // 预算按这条真实的角色/提示扣（旧版按「常来；正常聊」短样算，截完仍 >700 就整块空）
                    const overhead = charLen(lineFor(m, ''));
                    const budget = Math.max(8, MAX_LEN - overhead);
                    const shortName = truncChars(textOf(m.name).trim() || qq, budget);
                    line = lineFor(m, shortName);
                    if (charLen(line) > MAX_LEN) break;
                    lines.push(line); total = charLen(line);
                }
                break;
            }
            lines.push(line);
            total += ll;
        }
        return lines.join('\n');
    } catch {
        return '';
    }
}
