/**
 * dsh-jingjingbot: /新建 命令处理器
 *
 * 两种用法：
 *   1. 不带参数：重开当前会话。**群聊里一律不回执**——一条命令进群，整排 bot 会各自回一句
 *      （11-28 某大群 700000001 踩过：15 个 bot 各回一行），所以群聊里只执行、不说话。
 *   2. 私聊里带目标：`/新建 群700000001` 或 `/新建 私1000000000`，静默重开那个会话，
 *      回执只回到私聊。这样换上下文不用在群里发命令。
 */
const GROUP_TARGET_RE = /^(群|group|g)[-_\s]?(\d{5,})$/i;
const USER_TARGET_RE = /^(私|user|u|好友|个人)[-_\s]?(\d{5,})$/i;

export async function handleNewCommand(args, context) {
    if (!context.sessionManager) {
        return {
            handled: true,
            success: false,
            error: '执行 /新建 失败: 当前环境缺少 SessionManager 服务',
        };
    }
    const sessionId = String(context.session?.id || '');
    const isGroupContext = sessionId.startsWith('qq-group-');
    try {
        const raw = String(args || '').trim();
        // 1. 不带目标：重开当前会话
        if (!raw) {
            context.sessionManager.markSessionCleared(context.session.id);
            return {
                handled: true,
                success: true,
                // 群聊不回字：命令照执行，群里一个字都不出现
                // 2026-12-02：静默改成显式声明。原来靠 reply:'' + 外层按 isGroup 丢弃，
                // 结果 /状态 /用量 /帮助 这些只读命令在群里也一个字都收不到。
                silent: isGroupContext,
                reply: '已开启新会话（原会话已保留归档，新消息将计入新会话）。',
            };
        }
        // 2. 带目标：只在私聊里认（群里忽略，免得一条命令把整排 bot 叫起来）
        if (isGroupContext) {
            return { handled: true, success: true, silent: true, reply: '' };
        }
        let peer = '';
        let m;
        if ((m = raw.match(GROUP_TARGET_RE)))
            peer = `group_${m[2]}`;
        else if ((m = raw.match(USER_TARGET_RE)))
            peer = `user_${m[2]}`;
        else if (/^\d{5,}$/.test(raw))
            peer = `group_${raw}`;
        if (!peer) {
            return {
                handled: true,
                success: false,
                error: '看不懂这个目标。用法：/新建 群700000001，或 /新建 私1000000000',
            };
        }
        if (peer === `group_${sessionId.split('-')[2]}`) {
            // 目标就是当前群（理论上私聊里不会出现），当普通新建处理
            context.sessionManager.markSessionCleared(context.session.id);
            return { handled: true, success: true, reply: '已开启新会话（原会话已保留归档，新消息将计入新会话）。' };
        }
        context.sessionManager.markSessionCleared(peer);
        return {
            handled: true,
            success: true,
            reply: `已静默重开 ${peer} 的会话：旧上下文归档，群里不会出现任何字。`,
        };
    }
    catch (err) {
        return {
            handled: true,
            success: false,
            error: `执行 /新建 失败: ${err?.message || String(err)}`,
        };
    }
}
const KNOWN_PEER_RE = /^(user|group)_\d{5,}$/;
/**
 * /新建全部 —— 一次重开所有建过会话的 peer（群聊 + 私聊），省得一个窗口一个窗口发。
 *
 * 参数：空 = 全部；`群` = 只重开群聊；`私` = 只重开私聊。
 * 群聊里执行一律静默（跟 /新建 一致），回执只回私聊，免得一条命令把整排 bot 叫起来。
 */
export async function handleNewAllCommand(args, context) {
    if (!context.sessionManager || typeof context.sessionManager.markSessionCleared !== 'function') {
        return {
            handled: true,
            success: false,
            error: '执行 /新建全部 失败: 当前环境缺少 SessionManager 服务',
        };
    }
    const sessionId = String(context.session?.id || '');
    const isGroupContext = sessionId.startsWith('qq-group-');
    let peers = [];
    try {
        peers = context.sessionManager.listKnownPeers?.() || [];
    }
    catch {
        peers = [];
    }
    const known = peers
        .map((p) => String(p || '').trim())
        .filter((p) => KNOWN_PEER_RE.test(p));
    const scope = String(args || '').trim();
    const lower = scope.toLowerCase();
    const onlyGroups = scope === '群' || scope === '群聊' || lower === 'group';
    const onlyUsers = scope === '私' || scope === '私聊' || lower === 'user';
    const targets = onlyGroups
        ? known.filter((p) => p.startsWith('group_'))
        : onlyUsers
            ? known.filter((p) => p.startsWith('user_'))
            : known;
    if (targets.length === 0) {
        return { handled: true, success: true, silent: isGroupContext, reply: '没有找到要重开的会话。' };
    }
    const done = [];
    const failed = [];
    for (const peer of targets) {
        try {
            context.sessionManager.markSessionCleared(peer);
            done.push(peer);
        }
        catch {
            failed.push(peer);
        }
    }
    const groupCount = done.filter((p) => p.startsWith('group_')).length;
    const userCount = done.length - groupCount;
    const scopeText = onlyGroups ? '群聊' : onlyUsers ? '私聊' : '全部';
    const head = `已重开 ${done.length} 个会话（${scopeText}：群 ${groupCount} / 私聊 ${userCount}）。旧上下文都已归档，新消息计入新会话。`;
    const tail = failed.length > 0 ? `\n有 ${failed.length} 个没成功：${failed.join('、')}` : '';
    return {
        handled: true,
        success: failed.length === 0,
        silent: isGroupContext,
        reply: head + tail,
    };
}
//# sourceMappingURL=new-handler.js.map
