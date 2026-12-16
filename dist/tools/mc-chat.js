/**
 * dsh-napcat-bridge: 游戏内说话 (mc_chat)
 *
 * 只有"在 MC 里叫她"这条线（McChat 唤醒刚发生过）或老大（admins）能让她开口，
 * 免得群里随便谁都能指挥她在全服公屏上说话。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const WAKE_FRESH_MS = 90 * 1000;

export function createMcChatTool(options) {
    return defineTool({
        name: 'mc_chat',
        description:
            '在 Minecraft 服务器聊天栏里说一句话（走面板控制台发 tellraw）。\n' +
            '**什么时候用**：系统事件是「游戏内聊天」的时候，就在这儿回——默认发全服公屏，所有人都看得到。\n' +
            '游戏里说话要短，一句一句来，像在游戏里打字，不要写成小作文。\n' +
            '⚠️ 这是游戏里的嘴，不是 QQ 的嘴：别用 send_qq_message 把游戏里的话转去群里。\n' +
            '**谁能用**：只有老大，或者刚刚在游戏里叫过你的那次对话。别人在群里让你去游戏里喊话，拒绝。',
        parameters: {
            message: {
                type: 'string',
                required: true,
                description: '要说的话（会加「[鲸鲸] 」前缀）。别超过 120 字，不要换行、不要带 § 符号。',
            },
            to: {
                type: 'string',
                description: '默认全服公屏（不填就行）。只想让某个人看见，填他的游戏 ID。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) return [{ type: 'text', text: v?.error || '没说出去' }];
                return [{ type: 'text', text: v.summary || '已发到游戏里' }];
            },
        },
        execute: async (args, exec) => {
            const ctx = getGlobalToolContext();
            const config = typeof options?.getConfig === 'function'
                ? options.getConfig() || {}
                : (options?.config || {});
            const svc = options?.mcChat;
            if (!svc) return toLosslessJson({ ok: false, error: '游戏聊天桥没启动' });

            const peer = normalizePeer(String(exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || ''));
            const speaker = resolveSpeaker(ctx, exec);
            const admins = (config?.admins || []).map(String);
            const isAdmin = Boolean(speaker) && admins.includes(speaker);
            const fromGame = Boolean(peer) && svc.recentlyWoken(peer, WAKE_FRESH_MS);
            if (!isAdmin && !fromGame) {
                return toLosslessJson({
                    ok: false,
                    error: '游戏里说话这事儿，要么老大说，要么人家在游戏里直接叫我；群里让的我不喊。',
                });
            }

            const message = String(args?.message ?? '').trim();
            if (!message) return toLosslessJson({ ok: false, error: '要说的话是空的' });

            const res = await svc.send(message, args?.to);
            if (!res.ok) return toLosslessJson({ ok: false, error: res.error });

            const where = res.target === 'all' ? '全服公屏' : `只给 ${res.target} 看`;
            return toLosslessJson({
                ok: true,
                target: res.target,
                text: res.text,
                summary: `已经在游戏里说了（${where}）：「${res.text}」`,
                reminder: '这句话已经进游戏了，不用再发 QQ；群里也不用提。',
            });
        },
    });
}

function resolveSpeaker(ctx, exec) {
    const raw = exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || '';
    const peer = normalizePeer(String(raw));
    try {
        const getter = ctx?.inboundMsgIdGetter;
        const msgId = typeof getter === 'function' && peer ? getter(peer) : undefined;
        if (msgId !== undefined && msgId !== null && ctx?.db?.getMessage) {
            const record = ctx.db.getMessage(msgId);
            const uid = record?.user_id;
            if (uid !== undefined && uid !== null && String(uid) !== '') return String(uid).trim();
        }
    }
    catch { /* 落到兜底 */ }
    try {
        const hint = ctx?.speakerHintGetter;
        const hinted = typeof hint === 'function' && peer ? hint(peer) : undefined;
        if (hinted !== undefined && hinted !== null && String(hinted).trim() !== '') return String(hinted).trim();
    }
    catch { /* 落到兜底 */ }
    const direct = ctx?.from_user ?? ctx?.userId ?? ctx?.user_id;
    return direct === undefined || direct === null ? '' : String(direct).trim();
}

function normalizePeer(peer) {
    const g = String(peer).match(/^qq-group-([^-]+)/);
    if (g) return `group_${g[1]}`;
    const u = String(peer).match(/^qq-user-([^-]+)/);
    if (u) return `user_${u[1]}`;
    return String(peer);
}
