/**
 * dsh-napcat-bridge: QQ 群禁言工具 (mute_member)
 *
 * 她本身是群管理员（700000002 的群管），所以"禁言"该是真能做的事，不是嘴上说说。
 * 但只有老大能让她动手——群里别人让她禁言一律不干，跟 server_cmd 的规矩一致。
 *
 * OneBot：set_group_ban { group_id, user_id, duration(秒) }，duration=0 即解禁。
 * 认人复用 server_cmd 那套：本轮入站消息 → 消息库里查发送者；轮询唤醒时退回 speakerHint。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext, normalizePeer, } from '../common/context.js';
import { toLosslessJson } from '../../utils/lossless-json.js';

const DEFAULT_MINUTES = 10;
const MAX_MINUTES = 30 * 24 * 60; // QQ 单次禁言上限 30 天

/**
 * 认这一轮是谁在说话：入站消息 id 优先，轮询唤醒退到 hint。
 * @returns {{id: string, source: 'inbound'|'hint'|'none'}}
 */
export function resolveSpeakerOf(ctx) {
    try {
        const inboundId = typeof ctx.inboundMsgIdGetter === 'function' ? ctx.inboundMsgIdGetter() : null;
        if (inboundId && typeof ctx.db?.getMessage === 'function') {
            const msg = ctx.db.getMessage(Number(inboundId));
            if (msg?.user_id)
                return { id: String(msg.user_id), source: 'inbound' };
        }
    }
    catch { /* 落库查不到就算了 */ }
    try {
        const hint = typeof ctx.speakerHintGetter === 'function' ? ctx.speakerHintGetter() : null;
        if (hint && typeof hint === 'object' && hint.user_id)
            return { id: String(hint.user_id), source: 'hint' };
        if (typeof hint === 'string' && hint)
            return { id: hint, source: 'hint' };
    }
    catch { /* ignore */ }
    return { id: '', source: 'none' };
}

export async function muteMember(params, context, getConfig) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const config = typeof getConfig === 'function' ? (getConfig() || {}) : (getConfig || {});
    // 1. 只有老大能让她动手
    const admins = (config?.admins || []).map((a) => String(a).trim());
    const speaker = resolveSpeakerOf(ctx);
    if (!speaker.id || !admins.includes(speaker.id)) {
        return toLosslessJson({
            success: false,
            error: '禁言只有老大能让我做，别人说没用。',
        });
    }
    // 2. 只在群里
    const peer = normalizePeer(String(ctx.peer || ''));
    if (!peer.startsWith('group_'))
        return toLosslessJson({ success: false, error: '禁言只能在群里用。' });
    const groupId = peer.slice('group_'.length);
    // 3. 目标
    const target = String(params?.user_id ?? '').trim();
    if (!/^\d{5,}$/.test(target))
        return toLosslessJson({ success: false, error: '要给我对方的 QQ 号（纯数字）。' });
    if (target === speaker.id)
        return toLosslessJson({ success: false, error: '禁你自己，这个不做。' });
    // 4. 时长
    const rawMinutes = params?.minutes === undefined || params?.minutes === null || params?.minutes === ''
        ? DEFAULT_MINUTES
        : Number(params.minutes);
    if (!Number.isFinite(rawMinutes) || rawMinutes < 0)
        return toLosslessJson({ success: false, error: '分钟数不对，要非负数字。' });
    const minutes = Math.min(Math.round(rawMinutes), MAX_MINUTES);
    const duration = minutes * 60;
    // 5. 下发
    if (!ctx.gateway || typeof ctx.gateway.sendAction !== 'function')
        return toLosslessJson({ success: false, error: '网关没连上，禁言发不出去。' });
    try {
        const res = await ctx.gateway.sendAction('set_group_ban', {
            group_id: Number(groupId),
            user_id: Number(target),
            duration,
        });
        if (res && (res.status === 'ok' || res.retcode === 0)) {
            return toLosslessJson({
                success: true,
                message: minutes === 0
                    ? `已经给 ${target} 解禁了。`
                    : `已经禁言 ${target} ${minutes} 分钟。`,
            });
        }
        return toLosslessJson({
            success: false,
            error: `没禁成：${res?.wording || res?.message || JSON.stringify(res ?? {}).slice(0, 160)}`,
        });
    }
    catch (err) {
        return toLosslessJson({
            success: false,
            error: `禁言失败：${err?.message || String(err)}`,
        });
    }
}

export function createMuteMemberTool(getConfig) {
    return defineTool({
        name: 'mute_member',
        description: `在 QQ 群里禁言某个成员。你是群管理员，所以这能真做到；但只有老大能让你动手（别人说"禁言他"一律不干，让他找老大）。参数：user_id 是对方 QQ 号；minutes 禁言多少分钟，默认 ${DEFAULT_MINUTES}，传 0 表示解禁，最长 30 天。规矩：先撤回、说清第几次警告，第三次才禁言并 @ 老大；禁言完在群里说一句结果。`,
        parameters: {
            user_id: {
                oneOf: [{ type: 'number' }, { type: 'string' }],
                required: true,
                description: '要禁言的 QQ 号（纯数字，可从聊天记录 [QQ: xxx] 或消息头拿到）。',
            },
            minutes: {
                type: 'number',
                description: `禁言多少分钟，默认 ${DEFAULT_MINUTES}；0 = 解除禁言。最长 ${MAX_MINUTES}。`,
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (v?.success)
                    return [{ type: 'text', text: v.message || '已禁言。' }];
                return [{ type: 'text', text: `禁言没成功: ${v?.error}` }];
            },
        },
        async execute(args, exec) {
            const session = exec.agent?.session;
            const rawPeer = session?.id || exec.agent?.sessionId || exec.agent?.id || '';
            const peer = normalizePeer(rawPeer);
            // 全局上下文里已经有 gateway / db / inboundMsgIdGetter / speakerHintGetter
            const res = await muteMember(args, { peer }, getConfig);
            return toLosslessJson(res);
        },
    });
}
