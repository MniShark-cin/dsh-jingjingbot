/**
 * dsh-jingjingbot: 工具执行上下文定义与全局状态管理
 */
let globalToolContext = {};
export function setGlobalToolContext(context) {
    globalToolContext = { ...globalToolContext, ...context };
}
export function resetGlobalToolContext() {
    globalToolContext = {};
}
export function getGlobalToolContext() {
    return globalToolContext;
}
/**
 * 正在派发的定时任务（scheduler 派发前登记、工具侧按 peer + 时间窗失效）。
 * 只给「定时开服」用：没有真实入站消息的唤醒里，工具认不出人，靠这个兜底。
 */
let activeScheduledTask = null;
export function setActiveScheduledTask(v) {
    activeScheduledTask = v ? { ...v } : null;
}
export function getActiveScheduledTask() {
    return activeScheduledTask;
}
export function resolveToolContext(source) {
    const dynamic = typeof source === 'function' ? source() : (source || {});
    return { ...globalToolContext, ...dynamic };
}
export function normalizePeer(peer) {
    const groupMatch = peer.match(/^qq-group-([^-]+)/);
    if (groupMatch)
        return `group_${groupMatch[1]}`;
    const userMatch = peer.match(/^qq-user-([^-]+)/);
    if (userMatch)
        return `user_${userMatch[1]}`;
    return peer;
}
//# sourceMappingURL=context.js.map
