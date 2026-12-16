/**
 * dsh-jingjingbot: 「两步确认」公共状态机（server_power / machine_power 共用）
 *
 * 为什么抽出来：这套逻辑原来只在 server_power 里，12-02 的经验是「同一件事各写一份，
 * 行为就会漂移」——mute_member / set_avatar / run_shell 都吃过这个亏。
 *
 * 语义（不要改）：
 *   1. 第一次调用只登记，不执行；
 *   2. 老大之后**又发了一条新消息**才算确认 —— 校验的是消息表里
 *      「登记时间之后、同一 peer、同一 user」的真实入站消息；
 *   3. 模型自己脑补「老大同意了」骗不过去，因为它拿不到消息表的写入权。
 *
 * 待确认状态落在插件 KV 里（`ctx.db.setPluginConfig`），每个工具一个 key，
 * 免得两个工具互相顶替对方登记的动作。
 */

/**
 * 读待确认状态。
 * @returns {{ok: boolean, value?: object}}
 */
export function readPending(ctx, key) {
    try {
        const raw = ctx?.db?.getPluginConfig?.(key);
        if (!raw) return { ok: false };
        const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!value || typeof value !== 'object') return { ok: false };
        return { ok: true, value };
    }
    catch {
        return { ok: false };
    }
}

export function writePending(ctx, key, value) {
    try { ctx?.db?.setPluginConfig?.(key, JSON.stringify(value)); } catch { /* 记不下就别执行 */ }
}

export function clearPending(ctx, key) {
    try { ctx?.db?.setPluginConfig?.(key, ''); } catch { /* ignore */ }
}

/** 本轮入站消息 id（按 peer 查，两种 peer 写法都试） */
export function currentInboundMsgId(ctx, peer) {
    try {
        const getter = ctx?.inboundMsgIdGetter;
        return typeof getter === 'function' && peer ? getter(peer) : undefined;
    }
    catch {
        return undefined;
    }
}

/**
 * 真正确认的判据：消息表里存在一条「登记之后」的入站消息，
 * 同一 peer、同一发送者（老大），且 msg_id 不是发起那条。
 */
export function hasNewerAdminMessage(ctx, peer, speaker, pending) {
    const msgId = currentInboundMsgId(ctx, peer);
    if (msgId === undefined || msgId === null) return false;
    if (pending.trigger_msg_id !== undefined && pending.trigger_msg_id !== null &&
        String(msgId) === String(pending.trigger_msg_id)) {
        return false; // 还是发起时那条消息，没有新的确认
    }
    try {
        const record = ctx?.db?.getMessage?.(msgId);
        if (!record) return false;
        if (String(record.user_id ?? '') !== String(speaker)) return false;
        if (record.self) return false;
        const t = Number(record.time || 0);
        if (t && t < pending.at) return false;
        return true;
    }
    catch {
        return false;
    }
}

/** peer 归一化成 group_xxx / user_xxx */
export function normalizePeer(peer) {
    const g = String(peer).match(/^qq-group-([^-]+)/);
    if (g) return `group_${g[1]}`;
    const u = String(peer).match(/^qq-user-([^-]+)/);
    if (u) return `user_${u[1]}`;
    return String(peer);
}