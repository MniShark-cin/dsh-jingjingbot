/**
 * dsh-jingjingbot: 人格进化 v0.4.0 —— 给鲸鲸的两只手
 *
 * whale_memory：关系记忆（记一条 / 翻旧账 / 划掉 / 今天的小目标打勾）。
 * whale_mode：  说话状态（看 / 老大换 / 给某个群友调主动程度 / 看全部）。
 *
 * 工具返回别人看不到，她要说出口得另外调 send_qq_message。
 * 所有 execute 全部包 try/catch：出错也只能回 { ok:false, error }，绝不把异常抛到对话里。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from '../tools/common/context.js';
import { resolvePeerOf, resolveSpeaker, resolveSpeakerInfo, isAdminId } from '../tools/common/identity.js';
import { toLosslessJson } from '../utils/lossless-json.js';
import { parseDue } from '../gateway/follow-up.js';

// 只认真实的 QQ 会话（group_数字 / user_数字）；别的（控制台、网页、定时任务）一律不碰状态。
const QQ_PEER = /^(group|user)_\d+$/;

const MEMORY_KINDS = [
    'fact', 'relation', 'event', 'promise', 'change', 'opinion',
    'history', 'correction', 'meme', 'care', 'routine',
];

const MEMORY_KINDS_TEXT =
    'fact 事实 / relation 关系 / event 事件 / promise 承诺（可带 due）/ change 谁最近变了 / ' +
    'opinion 你的看法 / history 群共同历史 / correction 纠错（content=正确说法，quote=以前说错的）/ ' +
    'meme 群内梗 / care 要留心问一句的事 / routine 今天的小念头或小目标';

const MODE_ACTIONS = ['show', 'set', 'level', 'levels'];
const MODE_NAMES = ['auto', 'normal', 'steward', 'night', 'humor', 'focus', 'celebrate'];

// 给 render 用的中文标签（setMode 返回值只带 name，中文得自己兜）。
const MODE_LABELS = {
    auto: '随场合',
    normal: '普通群友',
    steward: '小管家',
    night: '夜间陪聊',
    humor: '吐槽模式',
    focus: '认真模式',
    celebrate: '庆祝模式',
};

const LEVEL_LABELS = {
    mention: '只在被提及时记得',
    care: '偶尔关心',
    initiate: '会主动发起话题',
};

const ERROR_ONLY_ADMIN = '只有老大能换';

function errMessage(err) {
    return err instanceof Error ? err.message : String(err);
}

function textResult(text) {
    return [{ type: 'text', text }];
}

/** 配置可能是函数也可能是对象；取不到就当空配置（admins 为空 → 谁都不是老大）。 */
function readConfig(g) {
    try {
        const cfg = typeof g?.config === 'function' ? g.config() : g?.config;
        return cfg || {};
    }
    catch {
        return {};
    }
}

/** 当前会话的 peer 必须是真正的 QQ 会话；不是就返回空串（调用方回“这只能在 QQ 会话里用”）。 */
function currentQqPeer(g, exec) {
    const peer = String(resolvePeerOf(g, exec) || '');
    return QQ_PEER.test(peer) ? peer : '';
}

/** 模式中文名：调用方/服务层可能给英文键，也可能给中文标签，认不出就用原值。 */
function modeLabelOf(name) {
    if (!name)
        return '随场合';
    const key = typeof name === 'string' ? name.trim() : '';
    return MODE_LABELS[key] || key || '随场合';
}

function levelLabelOf(level) {
    if (!level)
        return LEVEL_LABELS.care;
    return LEVEL_LABELS[level] || String(level);
}

/** 把 service.recall 的条目收成 render 要的稳定形状（只留敏感字段里该露的那几个）。 */
function recallItemOf(it, index = 0) {
    const kindRaw = String(it?.kind || it?.type || '').trim();
    const kind = MEMORY_KINDS.includes(kindRaw) ? kindRaw : 'fact';
    const content = typeof it?.content === 'string' ? it.content : '';
    const about = typeof it?.about === 'string' ? it.about : '';
    return {
        id: typeof it?.id === 'string' ? it.id : String(it?.id ?? `item-${index}`),
        kind,
        content,
        about,
        at: Number.isFinite(Number(it?.at)) ? Number(it.at) : 0,
        dueAt: Number.isFinite(Number(it?.dueAt)) ? Number(it.dueAt) : 0,
        resolved: Boolean(it?.resolved),
    };
}

export function createEvolutionTools(service) {
    // ── 先把 service 的方法稳定绑住；缺方法时只在使用到的那一刻报友好错 ──
    const svc = service || {};
    function missing(method) {
        return typeof svc[method] !== 'function' ? `记忆服务还没接好（缺 ${method}）` : '';
    }

    // ════════════════════════════════════════════════════════════════════
    // 工具 1：whale_memory
    // ════════════════════════════════════════════════════════════════════
    const whaleMemoryTool = defineTool({
        name: 'whale_memory',
        description:
            '这是你的关系记忆——人的事实、关系、一起经历的事、答应过的事、谁最近变了、你自己的看法、' +
            '上次说错后来改对的、群里共同的历史和梗、今天想做什么。' +
            '别人告诉你一件值得记住的事、你答应了什么、发现自己以前说错了，就 action=remember 记一条；' +
            '想翻旧账用 recall；那件事过去了（问过了/解决完了）用 resolve 划掉；' +
            '今天的小目标做完了用 routine_done。' +
            '别把每句闲聊都记下来，挑三五天后还值得提的。' +
            `kind 含义：${MEMORY_KINDS_TEXT}。` +
            '工具返回内容别人看不到，要说就另外调 send_qq_message。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                enum: ['remember', 'recall', 'resolve', 'routine_done'],
                description: 'remember = 记下一条；recall = 翻旧账；resolve = 划掉一条；routine_done = 今天的小目标做完了。',
            },
            kind: {
                type: 'string',
                enum: MEMORY_KINDS,
                description: 'remember 时用，不填默认 fact。fact 事实 / relation 关系 / event 事件 / promise 承诺 / change 谁最近变了 / opinion 你的看法 / history 群共同历史 / correction 纠错 / meme 群内梗 / care 要留心问一句的事 / routine 今天的小念头或小目标。',
            },
            content: {
                type: 'string',
                description: 'remember 时必填：一句话说清楚记什么。correction 时写正确说法。',
            },
            about: {
                type: 'string',
                description: '关于谁：QQ 号或名字。',
            },
            topic: {
                type: 'string',
                description: '主题/关键词，方便以后翻。',
            },
            quote: {
                type: 'string',
                description: 'correction 时填：以前说错的原话。',
            },
            related_to: {
                type: 'string',
                description: '关联的条目 id（比如这条是某件事的后续）。',
            },
            due: {
                type: 'string',
                description: '承诺/关心什么时候该问：30m / 2h / 2d / 明天 / 过两天 / 2026-12-25 10:00。',
            },
            care: {
                type: 'string',
                description: '要不要留心回访：写一句为什么要问，比如「他前几天说睡不好」。',
            },
            id: {
                type: 'string',
                description: 'resolve 时必填：recall / remember 结果里（id: …）那串，例如 ev_promise_12345_abcd。',
            },
            note: {
                type: 'string',
                description: 'resolve / routine_done 时可选：划掉或做完的备注。',
            },
            query: {
                type: 'string',
                description: 'recall 时可选：想翻什么，填个词。',
            },
            limit: {
                type: 'number',
                description: 'recall 时可选：最多列几条，默认 10。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return textResult(`没成：${v?.error || '未知错误'}`);
                }
                if (v.action === 'remember') {
                    const kind = v.kind || 'fact';
                    const when = v.when ? `（${v.when} 该问一句）` : '';
                    const ref = v.id ? `（id: ${v.id}）` : '';
                    const warn = v.warn ? `\n（注意：${v.warn}）` : '';
                    return textResult(`记下了（${kind}）：${v.content || ''}${when}${ref}${warn}`);
                }
                if (v.action === 'recall') {
                    const items = Array.isArray(v.items) ? v.items : [];
                    if (items.length === 0) {
                        return textResult('没想起相关的。');
                    }
                    const lines = items.map((it) => {
                        const kind = it.kind || 'fact';
                        const about = it.about ? `（${it.about}）` : '';
                        const done = it.resolved ? '（已划掉）' : '';
                        const ref = it.id ? `（id: ${it.id}）` : '';
                        return `- [${kind}] ${it.content || ''}${about}${done}${ref}`;
                    });
                    return textResult(lines.join('\n'));
                }
                if (v.action === 'resolve') {
                    return textResult(`划掉了：${v.content || ''}`);
                }
                if (v.action === 'routine_done') {
                    const plan = v.routine?.plan || '';
                    return textResult(`今天这件事打勾了：${plan || '（没写计划）'}`);
                }
                return textResult('好了。');
            },
        },
        execute: async (args, exec) => {
            try {
                const g = getGlobalToolContext();
                if (readConfig(g).evolution_enabled === false) {
                    return toLosslessJson({ ok: false, error: '人格进化现在关着（evolution_enabled=false）' });
                }
                const peer = currentQqPeer(g, exec);
                if (!peer) {
                    return toLosslessJson({ ok: false, error: '这只能在 QQ 会话里用' });
                }
                const action = String(args?.action ?? '').trim().toLowerCase();
                if (!['remember', 'recall', 'resolve', 'routine_done'].includes(action)) {
                    return toLosslessJson({ ok: false, error: 'action 只能是 remember / recall / resolve / routine_done' });
                }

                if (action === 'remember') {
                    const miss = missing('remember');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    const kind = String(args?.kind || 'fact').trim();
                    if (!MEMORY_KINDS.includes(kind)) {
                        return toLosslessJson({ ok: false, error: `不认识的 kind：${kind}。可选：${MEMORY_KINDS.join(' / ')}` });
                    }
                    const content = String(args?.content ?? '').trim();
                    if (!content) {
                        return toLosslessJson({ ok: false, error: '要记的内容不能是空的' });
                    }
                    const rawDue = typeof args?.due === 'string' ? args.due.trim() : '';
                    let dueAt = 0;
                    let label = '';
                    let dueFallback = false;
                    if (rawDue) {
                        const parsed = parseDue(rawDue);
                        dueAt = Number.isFinite(Number(parsed?.dueAt)) ? Number(parsed.dueAt) : 0;
                        label = parsed?.label || '';
                        dueFallback = parsed?.fallback === true;
                    }
                    const item = svc.remember({
                        peer,
                        kind,
                        content,
                        about: args?.about || '',
                        topic: args?.topic || '',
                        quote: args?.quote || '',
                        relatedTo: args?.related_to || '',
                        dueAt,
                        care: args?.care || '',
                        careAt: dueAt || 0,
                    });
                    return toLosslessJson({
                        ok: true,
                        action: 'remember',
                        id: item?.id,
                        kind: kind,
                        content: item?.content ?? content,
                        when: dueAt ? label : '',
                        warn: dueFallback ? `没听懂「${rawDue}」这个时间，先按 3 小时后记的` : '',
                    });
                }

                if (action === 'recall') {
                    const miss = missing('recall');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    const limit = Number(args?.limit);
                    const items = svc.recall({
                        peer,
                        kind: args?.kind || 'all',
                        query: args?.query || '',
                        limit: Number.isFinite(limit) && limit > 0 ? limit : 10,
                    });
                    const list = Array.isArray(items) ? items : [];
                    return toLosslessJson({
                        ok: true,
                        action: 'recall',
                        items: list.map((it, i) => recallItemOf(it, i)),
                    });
                }

                if (action === 'resolve') {
                    const miss = missing('resolve');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    const id = String(args?.id ?? '').trim();
                    if (!id) {
                        return toLosslessJson({ ok: false, error: '要划掉哪一条？给个 id' });
                    }
                    const item = svc.resolve({
                        peer,
                        id,
                        note: args?.note || '',
                    });
                    return toLosslessJson({
                        ok: true,
                        action: 'resolve',
                        id: item?.id ?? id,
                        content: item?.content ?? '',
                    });
                }

                // routine_done
                const miss = missing('completeRoutine');
                if (miss) {
                    return toLosslessJson({ ok: false, error: miss });
                }
                const routine = svc.completeRoutine({
                    peer,
                    note: args?.note || '',
                });
                return toLosslessJson({
                    ok: true,
                    action: 'routine_done',
                    routine: routine || {},
                });
            }
            catch (err) {
                return toLosslessJson({ ok: false, error: errMessage(err) });
            }
        },
    });

    // ════════════════════════════════════════════════════════════════════
    // 工具 2：whale_mode
    // ════════════════════════════════════════════════════════════════════
    const whaleModeTool = defineTool({
        name: 'whale_mode',
        description:
            '看/换这几天的说话状态，以及给某个群友调主动程度。' +
            '模式：auto（随场合）、normal（普通群友）、steward（小管家）、night（夜间陪聊）、' +
            'humor（吐槽）、focus（认真）、celebrate（庆祝）。' +
            '主动程度：mention（只在被提及时记得）、care（偶尔关心，默认）、initiate（会主动发起话题）。' +
            'action=show 看当前；set 换模式（带 ttl_hours，默认 24，0 表示一直有效）；' +
            'level 给某个 QQ 设主动程度；levels 看全部设置。' +
            '只有老大（admins）能 set/level，别人要求改就回「这个得老大来」。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                enum: ['show', 'set', 'level', 'levels'],
                description: 'show = 看当前状态；set = 老大换模式；level = 老大给某个 QQ 设主动程度；levels = 看全部设置。',
            },
            mode: {
                type: 'string',
                description: 'set 时必填：模式名，中英文都行（auto / normal / steward / night / humor / focus / celebrate）。',
            },
            ttl_hours: {
                type: 'number',
                description: 'set 时可选：这次模式有效的小时数，不填默认 24；0 表示一直有效。',
            },
            qq: {
                type: 'string',
                description: 'level 时必填：对方的 QQ 号（纯数字）。',
            },
            level: {
                type: 'string',
                description: 'level 时必填：主动程度 mention / care / initiate，或中文 提及 / 关心 / 主动。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return textResult(`没成：${v?.error || '未知错误'}`);
                }
                if (v.action === 'show') {
                    const m = v.mode || {};
                    const explicit = Boolean(m.explicit);
                    const label = m.label || modeLabelOf(m.name);
                    const levelLabel = levelLabelOf(v.level);
                    return textResult(
                        `现在：${label}（${explicit ? '老大定的' : '按场合自动判断'}）；这个人的主动程度：${levelLabel}`,
                    );
                }
                if (v.action === 'set') {
                    const m = v.mode || {};
                    return textResult(`好，接下来按「${modeLabelOf(m.name || m.label)}」来。`);
                }
                if (v.action === 'level') {
                    return textResult(`对 ${v.qq} 的主动程度改成：${levelLabelOf(String(v.level || '').toLowerCase())}`);
                }
                if (v.action === 'levels') {
                    const levels = v.levels && typeof v.levels === 'object' ? v.levels : {};
                    const keys = Object.keys(levels);
                    if (keys.length === 0) {
                        return textResult('还没单独设过，默认偶尔关心。');
                    }
                    const lines = keys.map((qq) => `- ${qq}: ${levelLabelOf(String(levels[qq] || '').toLowerCase())}`);
                    return textResult(lines.join('\n'));
                }
                return textResult('好了。');
            },
        },
        execute: async (args, exec) => {
            try {
                const g = getGlobalToolContext();
                if (readConfig(g).evolution_enabled === false) {
                    return toLosslessJson({ ok: false, error: '人格进化现在关着（evolution_enabled=false）' });
                }
                const peer = currentQqPeer(g, exec);
                if (!peer) {
                    return toLosslessJson({ ok: false, error: '这只能在 QQ 会话里用' });
                }
                const action = String(args?.action ?? '').trim().toLowerCase();
                if (!MODE_ACTIONS.includes(action)) {
                    return toLosslessJson({ ok: false, error: 'action 只能是 show / set / level / levels' });
                }

                if (action === 'show') {
                    const miss = missing('getMode') || missing('getLevel') || missing('getLevels');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    const speaker = resolveSpeaker(g, exec);
                    return toLosslessJson({
                        ok: true,
                        action: 'show',
                        mode: svc.getMode(peer),
                        level: svc.getLevel(peer, speaker),
                        levels: svc.getLevels(peer),
                    });
                }

                if (action === 'levels') {
                    const miss = missing('getLevels');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    return toLosslessJson({
                        ok: true,
                        action: 'levels',
                        levels: svc.getLevels(peer),
                    });
                }

                // set / level 都要老大：先认人，再谈别的。
                // 只认 inbound（本轮入站消息反查到的发送者）；hint 只是「这批最后一条是谁说的」，
                // 批处理轮里可能把普通群友的请求算到老大头上（或反过来）。
                const cfg = readConfig(g);
                const speakerInfo = resolveSpeakerInfo(g, exec);
                const speaker = speakerInfo.id;
                const admin = speakerInfo.source === 'inbound' && isAdminId(cfg, speaker);
                if (!admin) {
                    return toLosslessJson({ ok: false, error: ERROR_ONLY_ADMIN });
                }

                if (action === 'set') {
                    const miss = missing('setMode');
                    if (miss) {
                        return toLosslessJson({ ok: false, error: miss });
                    }
                    const mode = String(args?.mode ?? '').trim();
                    if (!mode) {
                        return toLosslessJson({ ok: false, error: `要换成什么模式？说一个：${MODE_NAMES.join(' / ')}（也可以说中文）` });
                    }
                    const ttlNumber = Number(args?.ttl_hours);
                    // 契约默认 24：没传 / 传的不是数就按 24；传 0 表示一直有效；负数按 0 处理。
                    const ttlHours = args?.ttl_hours === undefined || args?.ttl_hours === null || args?.ttl_hours === ''
                        ? 24
                        : (Number.isFinite(ttlNumber) ? Math.max(0, ttlNumber) : 24);
                    const modeResult = svc.setMode({
                        peer,
                        mode,
                        setBy: speaker,
                        ttlHours,
                    });
                    return toLosslessJson({
                        ok: true,
                        action: 'set',
                        mode: modeResult,
                    });
                }

                // level
                const miss = missing('setLevel');
                if (miss) {
                    return toLosslessJson({ ok: false, error: miss });
                }
                const qq = String(args?.qq ?? '').trim();
                const level = String(args?.level ?? '').trim();
                if (!qq) {
                    return toLosslessJson({ ok: false, error: '要给谁的主动程度？发个 QQ 号' });
                }
                if (!level) {
                    return toLosslessJson({ ok: false, error: '主动程度要设成什么？mention / care / initiate（或 提及 / 关心 / 主动）' });
                }
                const levelResult = svc.setLevel({
                    peer,
                    qq,
                    level,
                });
                return toLosslessJson({
                    ok: true,
                    action: 'level',
                    qq: levelResult?.qq ?? qq,
                    level: levelResult?.level ?? level,
                });
            }
            catch (err) {
                return toLosslessJson({ ok: false, error: errMessage(err) });
            }
        },
    });

    return [whaleMemoryTool, whaleModeTool];
}
