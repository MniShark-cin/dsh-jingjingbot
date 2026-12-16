/**
 * dsh-napcat-bridge: 生活线 (Daily Life)
 *
 * 给她一条「今天在干嘛」的主线，随 QQ 会话的动态上下文注入。
 * - 每天的记录落在 <dshHome>/JINGJINGbot/life/today.json
 * - 当天第一次被读到时就随机抽一条（避开昨天的），之后一整天都用同一份
 * - 只注入「日期/星期/时段 + 今天主线 + 昨天主线」，不带任何规则话术
 *   （怎么说由 persona 管，这里只给事实）
 *
 * 设计约束：
 * - 注入文本只在「时段」切换时变化，避免每轮都重发一遍（SnapshotHub 只在文本变化时注入）
 * - 不依赖系统时间精度：分钟由消息时间戳提供，这里只给日期、星期、时段
 * - 落盘失败不影响主链路：内存里也留一份
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomInt } from 'node:crypto';
import { formatPromptSection } from './prompt/formatter.js';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** 时段边界（小时上限, 名称） */
const PERIODS = [
    [6, '凌晨'],
    [8, '清早'],
    [11, '上午'],
    [13, '中午'],
    [18, '下午'],
    [22, '晚上'],
    [24, '夜里'],
];

/**
 * 一天的分段日常：光有一条"今天主线"不够——上午和夜里问她在干嘛，
 * 回答应该不一样。这里按「平日/周末 × 时段」各准备几句，一天里每段固定一句
 * （用日期做种子，不随每次读变化，避免快照反复注入）。
 */
const BEATS = {
    weekday: {
        凌晨: ['还没睡，躺在床上刷手机', '作业没写完，趴在桌上打瞌睡', '翻来覆去睡不着，干脆起来喝了口水'],
        清早: ['闹钟按掉几遍才爬起来，洗把脸就往外走', '刚出门，手里捏着一片面包', '在公交站等车，风有点凉'],
        上午: ['在教室上课，坐得靠后', '课间趴在桌上补觉', '在机房，老师讲得有点快'],
        中午: ['在食堂，随便打了两个菜', '吃完在操场边上晒太阳', '趴桌上眯了一会儿'],
        下午: ['下午还有两节课，人有点困', '在机房待着，没人管', '放学了，慢慢走回家'],
        晚上: ['在写作业，卷子翻到最后一面', '洗完澡，抱着手机听歌', '在画板前坐着，笔一直没落下'],
        夜里: ['准备睡了，还在刷手机', '本来要睡的，又点开了一集', '房间里只剩台灯亮着'],
    },
    weekend: {
        凌晨: ['熬夜看番，看得很上头', '还醒着，耳朵里塞着歌'],
        清早: ['被窝里，醒了也不想起', '赖床赖到太阳晒被子'],
        上午: ['在床上躺着，作业摊在桌上没动', '抱着手机，一刷就是一上午'],
        中午: ['睡到快中午，起来找吃的', '家里人喊吃饭才出房间'],
        下午: ['出去逛了一圈，腿有点酸', '在家补番，一口气看了三集'],
        晚上: ['在补作业，边写边叹气', '在外面逛，天黑了也没想回'],
        夜里: ['准备睡了，还在刷手机', '本来要睡的，又点开了一集', '房间里只剩台灯亮着'],
    },
};

/** 主线 → 当天心情：同一天从头到尾一个调子，不会一小时后换了个人 */
const MOODS = {
    redstone: '上头，话比平时多',
    drawing: '安静，不太想说话',
    music: '有点软，容易走神',
    anime: '亢奋，眼睛发亮',
    library: '淡淡的，脑子转得慢',
    ball: '累，但心情不差',
    faces: '很好哄，一点小事就能笑',
    collection: '温和，愿意搭理人',
    deepsea: '出神，说话慢半拍',
    store: '嘴馋，惦记着吃的',
    earlyclass: '困，反应慢',
    homework: '有点烦，说话短',
    othergroup: '有点闷，不太想解释',
    weather: '懒懒的，做什么都提不起劲',
    journal: '满足，话不多但愿意听',
    outing: '高兴，见什么都想说两句',
};

/** 稳定哈希：同一天同一时段永远挑同一句 */
function stableHash(seed) {
    let hash = 2166136261;
    const text = String(seed);
    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
}

function pickStable(list, seed) {
    if (!Array.isArray(list) || list.length === 0) {
        return '';
    }
    return list[stableHash(seed) % list.length];
}

/** 生活事件池：主线 + 具体细节，细节随机，避免每条都一个样 */
const POOL = [
    { id: 'redstone', event: '在机房补上周没弄完的红石电路', details: ['卡在一个延时器上，试了十几种接法都不对', '终于通了，结果一按就炸', '拆了重做第三遍，越做越上头'] },
    { id: 'drawing', event: '在画板上磨那幅画', details: ['磨了一周，今天一抖把颜色调深了', '画到一半发现构图歪了，硬掰回来', '只涂完背景就不想动了'] },
    { id: 'music', event: '一首歌单曲循环', details: ['歌词记串了，自己还没发现', '循环到第八十遍，旁边的人都会唱了', '听着听着鼻子有点酸，不承认'] },
    { id: 'anime', event: '在补番', details: ['补到凌晨三点，今天眼皮打架', '看到一半想弃，又舍不得', '一口气刷完一整季，现在开始挑刺'] },
    { id: 'library', event: '在图书馆靠窗的位置写作业', details: ['写一半看云去了', '抢到窗边的座，一坐一下午', '书没翻几页，记了一页歌词'] },
    { id: 'ball', event: '被同学拉去打球', details: ['回来一身汗，累得不想说话', '输了不服，说下次再来', '崴了一下，没敢说'] },
    { id: 'faces', event: '在攒表情包', details: ['一口气存了二十张', '翻到一张特别丑的，笑得停不下来', '整理了一遍，又删掉一半'] },
    { id: 'collection', event: '在整理自己的小收藏', details: ['贴纸、石头、票根，摆了一晚上还是乱', '翻到一张去年的票根，愣了一会儿', '把喜欢的那几张单独夹起来'] },
    { id: 'deepsea', event: '在看深海纪录片', details: ['看到一半开始查那种鱼叫什么', '被一条会发光的鱼迷住了', '看到沉船那段，反复拖回去看'] },
    { id: 'store', event: '在便利店冰柜前站了半天', details: ['最后买了支雪糕', '想吃关东煮，卖完了', '挑了三分钟，还是拿了老样子'] },
    { id: 'earlyclass', event: '在赶早八', details: ['踩着点冲进教室，鞋差点跑掉', '睡过头了，干脆没去', '坐在最后一排，还是困'] },
    { id: 'homework', event: '在写作业', details: ['数学卷子空了两道大题', '抄答案抄错行，越改越乱', '写到一半开始走神'] },
    { id: 'othergroup', event: '在别的群里待着', details: ['跟人争了两句，最后发现自己看错', '潜水一晚上，一句话没说', '被人问了个问题，认真答了半天'] },
    { id: 'weather', event: '在看天气', details: ['下了一整天雨，趴在窗边看', '云很好看，拍了一堆，全糊了', '风大得把晾的衣服吹跑了'] },
    { id: 'journal', event: '在贴手帐', details: ['贴了一页，满意得不行', '写到一半没灵感，空着', '把今天的票根贴进去了'] },
    { id: 'outing', event: '在外面逛', details: ['买了一堆没用的小东西', '看到一只很胖的猫，蹲那儿看了十分钟', '走到腿酸，找地方坐着发呆'] },
];

/** 本地日期字符串 YYYY-MM-DD */
export function ymd(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 当前时段名 */
export function periodOf(hour) {
    for (const [end, label] of PERIODS) {
        if (hour < end)
            return label;
    }
    return '夜里';
}

/**
 * 生成（或沿用）今天的记录。prev 是上一次落盘的记录。
 * 同一天 → 原样返回；跨天 → 随机抽一条，避开昨天那条。
 */
export function buildTodayRecord(now, prev, rand = randomInt) {
    const today = ymd(now);
    if (prev && prev.date === today && prev.id) {
        return prev;
    }
    const lastId = prev && prev.date !== today ? prev.id : undefined;
    const candidates = lastId ? POOL.filter((p) => p.id !== lastId) : POOL.slice();
    const picked = candidates[rand(candidates.length)] || POOL[0];
    const detail = picked.details[rand(picked.details.length)] || picked.details[0];
    return {
        date: today,
        id: picked.id,
        event: picked.event,
        detail,
        previous: prev && prev.event ? prev.event : '',
        generatedAt: now.getTime(),
    };
}

/** 渲染成注入文本：只有事实，没有规则 */
export function renderLifeText(rec, now) {
    const weekday = WEEKDAYS[now.getDay()];
    const period = periodOf(now.getHours());
    const isWeekend = now.getDay() === 0 || now.getDay() === 6;
    const beat = pickStable(BEATS[isWeekend ? 'weekend' : 'weekday'][period], `${rec.date}|${period}`);
    const mood = MOODS[rec.id] || '平平常常';
    const lines = [
        `现在：${rec.date} ${weekday}，${period}`,
        `今天的主线：${rec.event}——${rec.detail}`,
    ];
    if (beat) {
        lines.push(`这会儿：${beat}`);
    }
    lines.push(`今天的心情：${mood}`);
    if (rec.previous) {
        lines.push(`昨天：${rec.previous}`);
    }
    return formatPromptSection({
        title: '今天的生活',
        subtitle: 'Daily Life',
        content: lines.join('\n'),
    });
}

/**
 * 注册生活线动态通道。
 * @param snapshotManager SnapshotHub 实例
 * @param {{ dshHome?: string, logger?: any }} options
 */
export function registerLifeProvider(snapshotManager, options = {}) {
    const dshHome = options.dshHome || path.join(process.env.USERPROFILE || process.env.HOME || '/tmp', '.dsh');
    const dir = path.join(dshHome, 'JINGJINGbot', 'life');
    const file = path.join(dir, 'today.json');
    let cache;

    const readRecord = () => {
        if (cache)
            return cache;
        try {
            cache = JSON.parse(fs.readFileSync(file, 'utf8'));
        }
        catch {
            cache = undefined;
        }
        return cache;
    };

    const writeRecord = (rec) => {
        cache = rec;
        try {
            fs.mkdirSync(dir, { recursive: true });
            const tmp = file + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify(rec, null, 2), 'utf8');
            fs.renameSync(tmp, file);
        }
        catch (err) {
            options.logger?.warn?.('[LifeLine] 生活线落盘失败（不影响主链路）:', err instanceof Error ? err.message : err);
        }
    };

    const provider = {
        name: 'napcat:life',
        order: 32,
        qqOnly: true,
        provide: () => {
            try {
                const now = new Date();
                const prev = readRecord();
                const rec = buildTodayRecord(now, prev);
                if (!prev || prev.date !== rec.date) {
                    writeRecord(rec);
                }
                return renderLifeText(rec, now);
            }
            catch (err) {
                options.logger?.warn?.('[LifeLine] 渲染失败:', err instanceof Error ? err.message : err);
                return '';
            }
        },
    };

    if (!snapshotManager || typeof snapshotManager.registerProvider !== 'function') {
        options.logger?.warn?.('[LifeLine] 没有 SnapshotManager，生活线未注册');
        return () => { };
    }
    return snapshotManager.registerProvider(provider);
}
