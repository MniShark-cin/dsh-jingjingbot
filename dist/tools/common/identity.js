/**
 * dsh-jingjingbot: 统一的「这一轮是谁在说话」解析
 *
 * 背景：认人逻辑原来在 run_shell / server_cmd / server_power / mc_chat / mute_member
 * 各写了一份，行为各不相同（有的漏 speakerHint，有的多一个定时任务兜底），
 * 同一句话在 A 工具认得出老大、在 B 工具认不出。11-30 那次「群里 @ 她禁言也被拒」
 * 就是这个模式翻出来的车。这里只留一份，各处按需要叠加自己的兜底。
 *
 * 来源可信度（高 → 低）：
 *   inbound — 本轮入站消息 id 反查到留言库里的发送者，最可信；
 *   hint    — 轮询唤醒兜底：只能拿到「这一批未回复消息最后一条是谁说的」，弱可信；
 *   ctx     — ctx 上的 from_user / userId 兜底字段；
 *   none    — 认不出。
 */
import { normalizePeer } from './context.js';

/** peer 的两种写法都试一遍：group_xxx 与 qq-group-xxx */
export function peerKeysOf(peer) {
    const keys = [];
    if (peer)
        keys.push(peer);
    if (peer && /^(group|user)_/.test(peer)) {
        const canonical = 'qq-' + peer.replace('_', '-');
        if (!keys.includes(canonical))
            keys.push(canonical);
    }
    else if (peer && /^qq-(group|user)-/.test(peer)) {
        const plain = peer.replace(/^qq-/, '').replace(/-/, '_');
        if (!keys.includes(plain))
            keys.push(plain);
    }
    return keys;
}

/** 从 exec / ctx 里算出当前 peer（会话 id 优先，退到 ctx.peer） */
export function resolvePeerOf(ctx, exec) {
    const raw = exec?.agent?.session?.id || exec?.agent?.sessionId || exec?.agent?.id || ctx?.peer || '';
    return normalizePeer(String(raw));
}

/**
 * 认这一轮是谁在说话。
 * @returns {{id: string, source: 'inbound'|'hint'|'ctx'|'none', peer: string, msgId?: number|string}}
 */
export function resolveSpeakerInfo(ctx, exec) {
    const peer = resolvePeerOf(ctx, exec);
    const keys = peerKeysOf(peer);
    if (typeof ctx?.inboundMsgIdGetter === 'function' && typeof ctx?.db?.getMessage === 'function') {
        for (const key of keys) {
            try {
                const msgId = ctx.inboundMsgIdGetter(key);
                if (msgId === undefined || msgId === null)
                    continue;
                const record = ctx.db.getMessage(Number(msgId));
                const uid = record?.user_id;
                if (uid !== undefined && uid !== null && String(uid) !== '') {
                    return { id: String(uid).trim(), source: 'inbound', peer, msgId };
                }
            }
            catch { /* 落库查不到就换下一个 key */ }
        }
    }
    if (typeof ctx?.speakerHintGetter === 'function') {
        for (const key of keys) {
            try {
                const hint = ctx.speakerHintGetter(key);
                const hinted = (hint && typeof hint === 'object' && hint.user_id) ? hint.user_id : hint;
                if (hinted !== undefined && hinted !== null && String(hinted).trim() !== '') {
                    return { id: String(hinted).trim(), source: 'hint', peer };
                }
            }
            catch { /* ignore */ }
        }
    }
    const direct = ctx?.from_user ?? ctx?.userId ?? ctx?.user_id;
    if (direct !== undefined && direct !== null && String(direct).trim() !== '') {
        return { id: String(direct).trim(), source: 'ctx', peer };
    }
    return { id: '', source: 'none', peer };
}

/** 只要 QQ 号 */
export function resolveSpeaker(ctx, exec) {
    return resolveSpeakerInfo(ctx, exec).id;
}

/** 这个人是不是 admins 白名单里的老大 */
export function isAdminId(config, id) {
    const admins = (config?.admins || []).map((a) => String(a).trim()).filter(Boolean);
    return Boolean(id) && admins.includes(String(id).trim());
}
