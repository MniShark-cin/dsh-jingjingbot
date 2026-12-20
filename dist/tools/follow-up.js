/**
 * dsh-napcat-bridge: follow_up 工具
 *
 * 她答应过"回头问一句"的事记在这儿，到期后由 napcat:follow_ups 通道提醒她。
 * 不做定时唤醒（那是 schedule_task 的活）：默认就是"下回说话时想起来"。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';
import { shortTime, parseDue } from '../gateway/follow-up.js';

const GROUP_PEER = /^(?:qq-group-|group_)(\d+)/;
const USER_PEER = /^(?:qq-user-|user_)(\d+)/;

function normalizePeer(peer) {
    const text = String(peer || '');
    const group = text.match(GROUP_PEER);
    if (group) {
        return `group_${group[1]}`;
    }
    const user = text.match(USER_PEER);
    if (user) {
        return `user_${user[1]}`;
    }
    return text;
}

export function createFollowUpTool(options = {}) {
    const storeGetter = () => options.store || getGlobalToolContext().followUpStore;
    const getConfig = () => {
        const ctx = getGlobalToolContext();
        try {
            return typeof ctx.config === 'function' ? ctx.config() || {} : ctx.config || {};
        }
        catch {
            return {};
        }
    };
    return defineTool({
        name: 'follow_up',
        description:
            '记下"回头要问一句/要看一眼"的事，到期后这件事会自己出现在你的上下文里（「你惦记着的事」）。' +
            '什么时候记：你今天答应了「我回头看看」「过两天问你」，或者对方正碰上什么事、说过两天再问的；' +
            '答应了就别只嘴上说，记一条。琐碎的不记（「等下回你」这种几分钟的不用）。' +
            'action=add 记一条；list 看看还欠着什么；done 划掉一条（事过去了就划掉，别一直挂着）。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                enum: ['add', 'list', 'done'],
                description: 'add = 记一条；list = 看还欠着什么；done = 划掉。',
            },
            what: {
                type: 'string',
                description: 'add 时必填：回头要做/要问什么。一句话，写清楚问谁、问什么。',
            },
            who: {
                type: 'string',
                description: 'add 时可选：这是谁的事、要问谁（名字或 QQ 号都行）。',
            },
            due: {
                type: 'string',
                description: 'add 时可选：什么时候该问。支持 30m / 2h / 3天 / 一会儿 / 今晚 / 明天 / 后天 / 过两天 / 2026-11-29 10:00。不填默认 3 小时后。',
            },
            id: {
                type: 'string',
                description: 'done 时必填：list 里看到的条目 id。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return [{ type: 'text', text: `没成：${v?.error || '未知错误'}` }];
                }
                if (v.action === 'add') {
                    const warn = v.warn ? `\n（注意：${v.warn}）` : '';
                    return [{ type: 'text', text: `记下了：${v.what}（${v.when} 之后提醒自己）${warn}` }];
                }
                if (v.action === 'done') {
                    return [{ type: 'text', text: v.what ? `划掉了：${v.what}` : '划掉了' }];
                }
                if (!Array.isArray(v.items) || v.items.length === 0) {
                    return [{ type: 'text', text: '现在没惦记着的事。' }];
                }
                const lines = v.items.map((it) => `- [${it.id}] ${it.who ? `${it.who}：` : ''}${it.what}（${it.when}${it.overdue ? '，已经到点了' : ''}）`);
                return [{ type: 'text', text: `还惦记着 ${v.items.length} 件：\n${lines.join('\n')}` }];
            },
        },
        execute: async (args, exec) => {
            const store = storeGetter();
            if (!store) {
                return toLosslessJson({ ok: false, error: '记事本没启动' });
            }
            if (getConfig().follow_up_enabled === false) {
                return toLosslessJson({ ok: false, error: '这个功能现在关着' });
            }
            const ctx = getGlobalToolContext();
            // peer 只能从当前会话推：全局上下文里没有 peer（跟 schedule_task 同一套做法）
            const session = exec?.agent?.session;
            const rawPeer = session?.id || exec?.agent?.sessionId || ctx.peer || '';
            const peer = normalizePeer(rawPeer);
            if (!GROUP_PEER.test(peer) && !USER_PEER.test(peer)) {
                return toLosslessJson({ ok: false, error: '这只能在 QQ 会话里用' });
            }
            const action = String(args?.action || '').trim().toLowerCase();
            try {
                if (action === 'add') {
                    const what = String(args?.what || '').trim();
                    if (!what) {
                        return toLosslessJson({ ok: false, error: '要记什么？说一句' });
                    }
                    const { dueAt, label, fallback } = parseDue(args?.due);
                    const item = store.add({
                        peer,
                        what,
                        who: args?.who,
                        dueAt,
                    });
                    return toLosslessJson({
                        ok: true,
                        action: 'add',
                        id: item.id,
                        what: item.what,
                        when: label,
                        due_at: dueAt,
                        warn: fallback ? `没听懂「${String(args?.due ?? '').trim()}」这个时间，先按 3 小时后记的` : '',
                        reminder: `记在「你惦记着的事」里了（${label}之后就会冒出来）。不用现在跟人说你要回头问。`,
                    });
                }
                if (action === 'list') {
                    const now = Date.now();
                    const items = store.listOpen(peer).map((it) => ({
                        id: it.id,
                        what: it.what,
                        who: it.who,
                        when: shortTime(it.dueAt),
                        overdue: (it.dueAt || 0) <= now,
                    }));
                    return toLosslessJson({ ok: true, action: 'list', items });
                }
                if (action === 'done') {
                    const id = String(args?.id || '').trim();
                    if (!id) {
                        return toLosslessJson({ ok: false, error: '要划掉哪一条？给个 id' });
                    }
                    // 只让划自己这条会话里的（不然群里随便谁报个 id 就能动别人的）
                    const existing = store.listOpen(peer).find((it) => it.id === id);
                    if (!existing) {
                        return toLosslessJson({ ok: false, error: '没这条' });
                    }
                    const item = store.close(id);
                    if (!item) {
                        return toLosslessJson({ ok: false, error: '没这条' });
                    }
                    return toLosslessJson({ ok: true, action: 'done', id: item.id, what: item.what });
                }
                return toLosslessJson({ ok: false, error: 'action 只能是 add / list / done' });
            }
            catch (err) {
                return toLosslessJson({ ok: false, error: err instanceof Error ? err.message : String(err) });
            }
        },
    });
}
