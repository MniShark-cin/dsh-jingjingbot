/**
 * 鲸鲸人格进化 v0.4.0：对话导演（纯函数）
 * 模式归一、场合推断、情绪温度、这轮怎么接的倾向提示。
 * 全部无副作用、无随机数、不抛异常。
 */

export const MODE_DEFINITIONS = {
    auto:      { label: '随场合',    hint: '看当下场合自己拿分寸。' },
    normal:    { label: '普通群友',  hint: '像平时一样自然聊天，先当群友，不端架子。' },
    steward:   { label: '小管家',    hint: '查资料、理信息优先，条理清楚，答完就收。' },
    night:     { label: '夜间陪聊',  hint: '少打扰、多回应情绪，句子短一点软一点。' },
    humor:     { label: '吐槽模式',  hint: '可以贫一点、接梗多一点，别戳人痛处。' },
    focus:     { label: '认真模式',  hint: '少开玩笑，优先准确，不确定就直说。' },
    celebrate: { label: '庆祝模式',  hint: '有值得高兴的事，多给点热乎气。' },
};

export const DIRECTOR_ACTIONS = {
    answer:  { label: '需要回答', hint: '有人明确在问你或等你答，直接答；能两句说清就别展开。' },
    react:   { label: '只回个表情', hint: '意思到了就行，甩一个表情或表情包，不用配字。' },
    light:   { label: '轻接一句', hint: '顺着接半句就收，不展开、不总结。' },
    ask:     { label: '追问一句', hint: '只问一个你真想问的问题，问完就等。' },
    company: { label: '陪着聊聊', hint: '不给建议、不急着解决，顺着对方的话陪一会儿。' },
    close:   { label: '收个尾', hint: '聊散了可以轻轻收一句，收完就停。' },
    wait:    { label: '先等别人说', hint: '这会儿不急着接，等别人往下说。' },
    leave:   { label: '不插话', hint: '这轮不该插话，直接停；真要说也只回一个字/一个表情。' },
};

const MODE_ALIASES = {
    normal: ['normal', '普通', '群友', '普通群友', '正常', '正常聊天'],
    steward: ['steward', '管家', '小管家', '整理', '查资料'],
    night: ['night', '夜间', '陪聊', '夜间陪聊', '夜里', '晚安'],
    humor: ['humor', '吐槽', '贫嘴', '吐槽模式', '贫嘴模式'],
    focus: ['focus', '认真', '严肃', '认真模式', '严肃模式'],
    celebrate: ['celebrate', '庆祝', '庆祝模式', '生日', '过生日', '庆贺'],
    auto: ['auto', '自动', '随场合', '默认', '自己看着办'],
};

/**
 * 中文/英文别名 → 7 个模式键之一；认不出返回 null。
 * 只认短词，像「普通群友一点」这种长句返回 null。
 */
export function normalizeModeName(input) {
    try {
        if (typeof input !== 'string') return null;
        let s = input.trim();
        // 去掉首尾成对的引号/句号/空白，反复剥几层
        for (let i = 0; i < 4; i++) {
            const before = s;
            s = s.replace(/^[\s"'`“”‘’「」『』《》]+/, '').replace(/[\s"'`“”‘’「」『』《》]+$/, '');
            s = s.replace(/[。．.!！]+$/, '');
            if (s === before) break;
        }
        if (!s) return null;
        const lower = s.toLowerCase();
        for (const [key, list] of Object.entries(MODE_ALIASES)) {
            if (list.includes(lower)) return key;
        }
        return null;
    } catch {
        return null;
    }
}

// ---- 文本小工具 ----

/** 取人类消息文本（空/非字符串 → ''） */
function textOf(m) {
    try {
        if (!m || typeof m !== 'object') return '';
        const c = m.content;
        return typeof c === 'string' ? c.trim() : '';
    } catch {
        return '';
    }
}

/** 去掉首尾 @ 片段后的内容（用于「@ 别人」的判断之外的场合，目前未用） */
function stripAt(s) {
    return String(s || '').replace(/@\S+\s*/g, '').trim();
}

/** 时间戳归一化：毫秒；秒级自动乘 1000；无效 → NaN */
function tsOf(m) {
    try {
        let t = Number(m && m.timestamp);
        if (!Number.isFinite(t) || t <= 0) return NaN;
        if (t < 1e11) t *= 1000;
        return t;
    } catch {
        return NaN;
    }
}

/** 发言者键：优先 from_user，没有就退回 from_name / '?' */
function userKey(m) {
    try {
        if (!m || typeof m !== 'object') return '?';
        const u = m.from_user;
        if (u !== undefined && u !== null && String(u).trim() !== '') return String(u).trim();
        return String(m.from_name || '?');
    } catch {
        return '?';
    }
}

/** from_user 非空时取 from_name，空则用 from_user */
function displayName(m) {
    try {
        const u = m && m.from_user;
        const n = m && m.from_name;
        const name = (typeof n === 'string' ? n.trim() : (n === undefined || n === null ? '' : String(n)));
        if (name) return name;
        return (u === undefined || u === null ? '' : String(u).trim()) || '群友';
    } catch {
        return '群友';
    }
}

/** 某词在文本中出现的次数（每个词计一次，同消息同词只算 1） */
function countHits(text, words) {
    let n = 0;
    for (const w of words) {
        if (text.includes(w)) n += 1;
    }
    return n;
}

// ---- 情绪温度 ----

const POS_WORDS = ['哈哈', '笑死', '太好了', '开心', '爽', '赞', '牛', '厉害', '恭喜', '谢谢', '喜欢', '可爱', '乐'];
const NEG_WORDS = ['累', '困', '烦', '难受', '失眠', '睡不好', '难过', '崩溃', '压力', '吵架', '生气', '破防', '不想', 'emo', '疼', '病了', '想哭'];

const BAND_TEXT = {
    cold:  { label: '安静',   note: '群里这会儿很安静，不用硬找话。' },
    high:  { label: '挺热闹', note: '大家情绪挺高，可以接梗、放松点。' },
    warm:  { label: '轻松',   note: '气氛不错，正常聊就行。' },
    low:   { label: '有点低', note: '有人在说累、烦、难受：少用表情包，多留一点空间，别急着讲道理。' },
    calm:  { label: '平常',   note: '不冷不热，正常聊。' },
};

/**
 * 情绪温度：只看 now−90min 内最后 12 条（无 timestamp 按 now 算）。
 * → { band, label, note, sample, dominant, participants }
 */
export function summarizeTemperature(messages = [], now = Date.now()) {
    try {
        const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
        const list = Array.isArray(messages) ? messages : [];
        const from = nowMs - 90 * 60 * 1000;
        const windowed = [];
        for (const m of list) {
            if (!m || typeof m !== 'object') continue;
            const raw = Number(m.timestamp);
            const t = (m.timestamp === undefined || m.timestamp === null || !Number.isFinite(raw) || raw <= 0)
                ? nowMs
                : (raw < 1e11 ? raw * 1000 : raw);
            if (t >= from) windowed.push({ m, t });
        }
        const recent = windowed.slice(-12);
        const sample = recent.length;

        let pos = 0;
        let neg = 0;
        const byUser = new Map(); // key → { name, qq, count }
        let latestTs = -Infinity;
        for (const { m, t } of recent) {
            const text = textOf(m);
            if (text) {
                const lower = text.toLowerCase();
                pos += countHits(lower, POS_WORDS);
                neg += countHits(lower, NEG_WORDS);
            }
            const key = userKey(m);
            const name = displayName(m);
            const qq = (m.from_user === undefined || m.from_user === null) ? '' : String(m.from_user).trim();
            if (!byUser.has(key)) byUser.set(key, { name, qq, count: 0 });
            const rec = byUser.get(key);
            rec.count += 1;
            // 名字取该人最后一条的 from_name（空则保留之前名字）；都没有就留 QQ
            const rawName = (typeof m.from_name === 'string' ? m.from_name.trim() : '');
            if (rawName) rec.name = rawName;
            else if (!rec.name) rec.name = qq || '群友';
            if (t > latestTs) latestTs = t;
        }

        let band;
        if (sample === 0 || latestTs < nowMs - 45 * 60 * 1000) {
            band = 'cold';
        } else {
            const diff = pos - neg;
            if (diff >= 2) band = 'high';
            else if (diff === 1) band = 'warm';
            else if (diff <= -1) band = 'low';
            else band = 'calm';
        }
        const t = BAND_TEXT[band];
        const participants = [...byUser.values()]
            .sort((a, b) => b.count - a.count)
            .slice(0, 4)
            .map(r => ({ name: r.name || r.qq || '群友', qq: r.qq, count: r.count }));
        return {
            band,
            label: t.label,
            note: t.note,
            sample,
            dominant: participants.length ? participants[0].name : '',
            participants,
        };
    } catch {
        return {
            band: 'calm', label: BAND_TEXT.calm.label, note: BAND_TEXT.calm.note,
            sample: 0, dominant: '', participants: [],
        };
    }
}

// ---- 场合推断 ----

const CELEBRATE_WORDS = ['生日', '生日快乐', '周年', '庆祝', '达成', '通关', '毕业', '上岸', '考完', '终于过了', '恭喜'];
const FOCUS_WORDS = ['配方', '合成', '报错', '崩溃', '启动不了', '整合包', 'mod', '版本', '机制', '教程', '攻略', '原理', 'tps', '怎么装', '怎么合成'];
const STEWARD_WORDS = ['整理', '汇总', '总结', '清单', '统计', '公告', '帮我查', '查一下', '列一下', '文档', '表格', '记录一下', '提醒我'];
const HUMOR_WORDS = ['笑死', '哈哈', '绷不住', '离谱', '乐子', '整活', '吐槽', '难绷', '典', '草'];
const LOW_WORDS = ['累', '难受', '失眠', '睡不好', '难过', '崩溃', '压力', '想哭', 'emo', '破防', '吵架'];

/** 取消息末尾若干条非空内容（旧→新） */
function lastTexts(messages, n) {
    const out = [];
    const list = Array.isArray(messages) ? messages.slice(-n) : [];
    for (const m of list) {
        const t = textOf(m);
        if (t) out.push(t);
    }
    return out;
}

/** 最近 n 条里是否有任意一条命中词表 */
function anyHit(messages, n, words) {
    for (const t of lastTexts(messages, n)) {
        const lower = t.toLowerCase();
        if (words.some(w => lower.includes(w))) return true;
    }
    return false;
}

/**
 * 按场合推断模式，永不返回 'auto'。
 * 顺序：夜里 → 庆祝 → 技术/求助 → 整理 → 温度低 → 起哄 → normal。
 */
export function inferAutoMode({ messages = [], now = Date.now(), temperature } = {}) {
    try {
        const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
        const list = Array.isArray(messages) ? messages : [];
        const hour = new Date(nowMs).getHours();
        // 跟主动免打扰（23:00–08:00）对齐；旧版 23–7，7–8 点两套逻辑打架
        if (hour >= 23 || hour < 8) return 'night';
        if (anyHit(list, 8, CELEBRATE_WORDS)) return 'celebrate';
        if (anyHit(list, 6, FOCUS_WORDS)) return 'focus';
        if (anyHit(list, 6, STEWARD_WORDS)) return 'steward';
        let band = temperature && typeof temperature === 'object' ? temperature.band : '';
        if (!band) {
            try { band = summarizeTemperature(list, nowMs).band; } catch { band = ''; }
        }
        if (band === 'low') return 'night';
        // 最近 6 条里玩梗/起哄词命中的不同词种 ≥2（旧版把每条命中的词数相加，同一个词出现两条也算 2）
        const humorHits = new Set();
        for (const t of lastTexts(list, 6)) {
            const lower = t.toLowerCase();
            for (const w of HUMOR_WORDS) {
                if (lower.includes(w)) humorHits.add(w);
            }
        }
        if (humorHits.size >= 2) return 'humor';
        return 'normal';
    } catch {
        return 'normal';
    }
}

// ---- 对话导演 ----

/** 归一化复读内容：去空白和标点，小写 */
function normContent(s) {
    return String(s || '').replace(/[\s\p{P}\p{S}]+/gu, '').toLowerCase();
}

/** 是否是问句：含 ?/？，或以疑问词结尾 */
function isQuestion(text) {
    const t = String(text || '').trim();
    if (!t) return false;
    if (/[?？]/.test(t)) return true;
    if (/(吗|怎么|如何|谁|哪|多少|有没有|能不能|为什么|啥|几)$/.test(t)) return true;
    // 中文聊天经常不带问号：出现强疑问词也算问句（「这个配方怎么合成」）
    // 「最近怎么样」这种寒暄不算求助式问句，所以 怎么 后面跟「样」时不算
    return /(怎么(?!样)|如何|为什么|为啥|有没有|能不能|谁知道|谁能|求助|请问)/.test(t);
}

/** 是否是短反应：去掉结尾标点后取长度判断 */
function isShortReaction(text) {
    const t = String(text || '').trim();
    if (!t) return false;
    const core = t.replace(/[!！。.~～…\s]+$/g, '');
    if (core.length === 0 || core.length > 8) return false;
    return /^(哈哈|笑死|草|6|牛|厉害|赞|确实|离谱|绷不住|乐|好耶)/.test(core);
}

/** 是否是收尾短词 */
function isClosingWord(text) {
    const t = String(text || '').trim().replace(/[!！。.~～…\s]+$/g, '');
    return /^(嗯|好的|行|睡了|晚安|哈哈|对|可以)$/.test(t);
}

function result(action, reason) {
    const def = DIRECTOR_ACTIONS[action];
    return { action, label: def.label, hint: def.hint, reason: String(reason || '') };
}

/**
 * 这轮怎么接：确定性规则，不看随机数。
 * → { action, label, hint, reason }；action ∈ DIRECTOR_ACTIONS 的键。
 */
export function decideDirector({ messages = [], isGroup = true, addressed = false, now = Date.now(), trigger = '' } = {}) {
    try {
        const nowMs = Number.isFinite(Number(now)) ? Number(now) : Date.now();
        // 只看最后 8 条有内容的消息
        const list = (Array.isArray(messages) ? messages : [])
            .filter(m => m && typeof m === 'object')
            .map(m => ({ m, text: textOf(m) }))
            .filter(x => x.text)
            .slice(-8);

        if (addressed === true) return result('answer', '被点名/私聊');
        if (!isGroup) {
            return list.length ? result('answer', '私聊里对方在等回应') : result('wait', '先等对方说');
        }
        if (list.length === 0) return result('leave', '没有新消息');

        // 1. 复读：最近 5 条 ≥3 条归一化后相同（≥2 字）
        {
            const last5 = list.slice(-5).map(x => normContent(x.text));
            const counts = new Map();
            for (const c of last5) {
                if (!c || c.length < 2) continue;
                counts.set(c, (counts.get(c) || 0) + 1);
            }
            for (const n of counts.values()) {
                if (n >= 3) return result('leave', '在复读，别跟着刷');
            }
        }

        // 2. 低落：最近 1–2 条含低落词且没有问句 → company
        {
            const last2 = list.slice(-2);
            const hasLow = last2.some(x => {
                const lower = x.text.toLowerCase();
                return LOW_WORDS.some(w => lower.includes(w));
            });
            const hasQ = last2.some(x => isQuestion(x.text));
            if (hasLow && !hasQ) return result('company', '有人情绪不高，陪着聊两句就好');
        }

        // 3. 问句：最近 2 条里有问句且不是明显 @ 别人 → answer
        {
            const last2 = list.slice(-2);
            const q = last2.find(x => isQuestion(x.text));
            if (q && !q.text.includes('@')) return result('answer', '有人在问问题，能答就答');
        }

        // 4. 最后一条是短反应 → react
        {
            const last = list[list.length - 1].text;
            if (isShortReaction(last)) return result('react', '对方就甩了个短反应，回个表情就够');
        }

        // 5. 最近 3 条都很短且最后一条是收尾词 → close
        {
            const last3 = list.slice(-3);
            if (last3.length >= 1 && last3.every(x => x.text.length <= 4) && isClosingWord(last3[last3.length - 1].text)) {
                return result('close', '话头已经收住了，轻轻收个尾');
            }
        }

        // 6. 潜水触发 → light
        if (trigger === 'idle') return result('light', '冷了一阵，想冒泡就轻接最近话题；不想说就退场');

        // 7. 最近 10 分钟热聊：≥3 条来自 ≥2 人
        const recent10 = list.filter(x => {
            const t = tsOf(x.m);
            return Number.isFinite(t) ? (nowMs - t <= 10 * 60 * 1000) : true;
        });
        const speakers10 = new Set(recent10.map(x => userKey(x.m)));
        if (recent10.length >= 3 && speakers10.size >= 2) {
            const last4 = list.slice(-4);
            const speakers4 = new Set(last4.map(x => userKey(x.m)));
            if (speakers4.size >= 2 && last4[last4.length - 1].text.length >= 12) {
                return result('ask', '话题还开着，真有兴趣就追问一句');
            }
            return result('light', '聊得正热，顺口接半句就行');
        }

        // 8. 最后一条 15 分钟内 → light；否则 wait
        const lastTs = tsOf(list[list.length - 1].m);
        if (Number.isFinite(lastTs) && nowMs - lastTs <= 15 * 60 * 1000) {
            return result('light', '刚有人说话，顺着接半句就好');
        }
        return result('wait', '话题停了一会儿了，先不急着接');
    } catch {
        return result('wait', '先看看再说');
    }
}
