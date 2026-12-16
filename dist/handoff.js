/**
 * dsh-napcat-bridge: 每日日结（Daily Handoff）
 *
 * 老大 11-26 定的方案 B：
 *   上午随机一个时间 → 对每个会话「唤醒她写记忆 + 写日记（不许发消息）」→ 写完清掉上下文
 *
 * 为什么这么做：
 *   - 会话历史会一路涨，DSH 自带的 compaction-basic 阈值很高，实测从没触发过
 *   - 换上下文只有老大手动 /新建，靠人不现实
 *   - 让她自己总结成记忆，再重新开一段：省 token，人还在
 *
 * 关键约束：
 *   - **随机在上午**（8:00–12:00 之间抽一个分钟数，当天固定），因为老大不一定开机
 *   - **补做**：开机晚了也照做，只要还没到 23:00
 *   - **只对 live 会话唤醒**：没挂 agent 的会话不叫醒她（省一次整段上下文的钱），
 *     但仍然清掉——下次有人说话就是新的一段
 *   - **跑着的时候不碰**：isBusy 的会话跳过
 *   - 状态落在 <dshHome>/JINGJINGbot/life/handoff.json，日志追加 handoff-log.jsonl
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomInt } from 'node:crypto';

const TICK_MS = 10 * 60 * 1000;
const FIRST_CHECK_MS = 90 * 1000;
const WAKE_TIMEOUT_MS = 6 * 60 * 1000;
const DEFAULT_START_HOUR = 8;
const DEFAULT_END_HOUR = 12;
const LATEST_HOUR = 24;
/** 忙态跳过后的重试上限（TICK 10 分钟一次，最多 6 次 ≈ 一小时内等到空闲） */
const MAX_BUSY_RETRIES = 6;

const PROMPT = [
    '（系统日结，不是有人在叫你。不要发消息、不要调用 send_qq_message、不要问问题。）',
    '',
    '今天到这儿了。做两件事，做完就停：',
    '1. 用 create_memory 或 edit_memory，把今天值得留下的写进记忆：人、事、约定、你自己在意的东西。三五句就够，别写成流水账。',
    '2. 用 diary 写今天这一条。写给自己看，不用汇报给谁。',
    '',
    '写不出来就只写最想留住的那一件。这是写给以后的你，不是写给别人的。',
].join('\n');

function ymd(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function withTimeout(promise, ms, label) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} 超时`)), ms);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function statePaths(dshHome) {
    const dir = path.join(dshHome, 'JINGJINGbot', 'life');
    return { dir, state: path.join(dir, 'handoff.json'), log: path.join(dir, 'handoff-log.jsonl') };
}

export function loadState(dshHome) {
    const { state } = statePaths(dshHome);
    try {
        return JSON.parse(fs.readFileSync(state, 'utf8')) || {};
    }
    catch {
        return {};
    }
}

export function saveState(dshHome, st) {
    const { dir, state } = statePaths(dshHome);
    try {
        fs.mkdirSync(dir, { recursive: true });
        const tmp = state + '.tmp';
        fs.writeFileSync(tmp, JSON.stringify(st, null, 2), 'utf8');
        fs.renameSync(tmp, state);
    }
    catch { /* 落盘失败不影响主链路 */ }
}

function appendLog(dshHome, record) {
    const { dir, log } = statePaths(dshHome);
    try {
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(log, JSON.stringify(record) + '\n', 'utf8');
    }
    catch { /* ignore */ }
}

/**
 * 对全部 QQ 会话跑一遍日结（可单独调用，方便测试）。
 * 返回 [{ peer, action, error? }]
 */
export async function runHandoffForAll({ sessionManager, logger, shouldStop = () => false, skipPeers } = {}) {
    const ids = typeof sessionManager?.getAllQQSessionIds === 'function'
        ? sessionManager.getAllQQSessionIds()
        : [];
    // 今天已经处理过的会话（忙重试那一轮传进来）：不再重复唤醒，省一次整段上下文的钱
    const alreadyHandled = skipPeers instanceof Set ? skipPeers : new Set(Array.isArray(skipPeers) ? skipPeers : []);
    const results = [];
    for (const sid of ids) {
        if (shouldStop())
            break;
        let peer;
        try {
            peer = sessionManager.sessionIdToPeer(sid);
        }
        catch {
            continue;
        }
        if (!peer) {
            continue;
        }
        if (alreadyHandled.has(peer)) {
            results.push({ peer, action: 'already-done' });
            continue;
        }
        try {
            const busy = typeof sessionManager.isSessionBusy === 'function'
                ? sessionManager.isSessionBusy(sid)
                : (typeof sessionManager.isBusy === 'function' ? sessionManager.isBusy(sid) : false);
            if (busy) {
                results.push({ peer, action: 'skip-busy' });
                continue;
            }
            const live = typeof sessionManager.hasActiveHandle === 'function'
                ? sessionManager.hasActiveHandle(sid)
                : false;
            if (live) {
                const payload = {
                    trigger: 'scheduled',
                    peer,
                    from_user: 'system',
                    from_name: '系统日结',
                    content: PROMPT,
                    timestamp: Date.now(),
                };
                await withTimeout(sessionManager.dispatchWakeup(payload), WAKE_TIMEOUT_MS, '日结唤醒');
            }
            // 清掉这段上下文：下一次说话就是新的会话版本
            sessionManager.markSessionCleared(peer);
            results.push({ peer, action: live ? 'summarized+cleared' : 'cleared' });
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            results.push({ peer, action: 'fail', error: msg });
            logger?.warn?.(`[Handoff] 会话 ${peer} 日结失败:`, msg);
        }
    }
    return results;
}

/**
 * 到点判断 + 执行一次（导出是为了能测）。
 * 返回 { ran: boolean, reason?, target?, results? }
 */
export async function tickIfDue({ sessionManager, dshHome, logger, now = new Date() }) {
    const today = ymd(now);
    const st = loadState(dshHome);
    const startHour = Number.isFinite(st.config?.startHour) ? st.config.startHour : DEFAULT_START_HOUR;
    const endHour = Number.isFinite(st.config?.endHour) ? st.config.endHour : DEFAULT_END_HOUR;
    const enabled = st.config?.enabled !== false;

    // 跨天重置：今天抽一个新的目标时间（当天固定，重启不变）
    if (st.date !== today) {
        const span = Math.max(1, (endHour - startHour) * 60);
        st.date = today;
        st.done = false;
        st.doneAt = null;
        st.running = false;
        st.results = [];
        st.handledPeers = [];
        st.busyRetries = 0;
        st.targetMin = startHour * 60 + randomInt(span);
        st.target = `${String(Math.floor(st.targetMin / 60)).padStart(2, '0')}:${String(st.targetMin % 60).padStart(2, '0')}`;
        saveState(dshHome, st);
    }
    if (!enabled)
        return { ran: false, reason: 'disabled' };
    if (st.done)
        return { ran: false, reason: 'done' };

    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (nowMin < Number(st.targetMin || 0))
        return { ran: false, reason: 'not-yet', target: st.target };
    if (now.getHours() >= LATEST_HOUR)
        return { ran: false, reason: 'too-late', target: st.target };

    st.running = true;
    saveState(dshHome, st);
    const handled = new Set(Array.isArray(st.handledPeers) ? st.handledPeers : []);
    const results = await runHandoffForAll({ sessionManager, logger, skipPeers: handled });
    st.running = false;
    for (const r of results) {
        if (r.action === 'summarized+cleared' || r.action === 'cleared')
            handled.add(r.peer);
    }
    // 2026-11-27：忙态变成真的之后，正赶上她在说话的会话会被跳过。
    // 以前 busy 永远是 false，这段从来不会命中；现在必须「留着没做完，10 分钟后再来」，
    // 否则当天那个会话就再也不会日结了。
    const skippedBusy = results.filter((r) => r.action === 'skip-busy');
    const retries = Number(st.busyRetries || 0);
    if (skippedBusy.length > 0 && now.getHours() < endHour && retries < MAX_BUSY_RETRIES) {
        st.done = false;
        st.busyRetries = retries + 1;
        st.results = results;
        st.handledPeers = [...handled];
        saveState(dshHome, st);
        appendLog(dshHome, { at: now.toISOString(), date: st.date, target: st.target, results, deferred: true });
        logger?.info?.(`[Handoff] ${skippedBusy.length} 个会话正忙，推迟重试（第 ${retries + 1}/${MAX_BUSY_RETRIES} 次）`);
        return { ran: true, target: st.target, results, deferred: true };
    }
    st.done = true;
    st.doneAt = now.getTime();
    st.results = results;
    st.handledPeers = [...handled];
    st.busyRetries = 0;
    saveState(dshHome, st);
    appendLog(dshHome, { at: now.toISOString(), date: st.date, target: st.target, results });
    logger?.info?.(`[Handoff] ${st.date} 日结完成（${st.target}）：${results.length} 个会话`);
    return { ran: true, target: st.target, results };
}

/**
 * 开启每日日结。返回停止函数（插件卸载时调）。
 */
export function startDailyHandoff(options = {}) {
    const { sessionManager, dshHome, logger } = options;
    if (!sessionManager || !dshHome) {
        logger?.warn?.('[Handoff] 缺 sessionManager/dshHome，日结未启用');
        return () => { };
    }
    let stopped = false;
    let running = false;

    const tick = async () => {
        if (stopped || running)
            return;
        running = true;
        try {
            await tickIfDue({ sessionManager, dshHome, logger });
        }
        catch (err) {
            logger?.warn?.('[Handoff] 日结 tick 异常:', err instanceof Error ? err.message : err);
        }
        finally {
            running = false;
        }
    };

    const firstTimer = setTimeout(tick, FIRST_CHECK_MS);
    const tickTimer = setInterval(tick, TICK_MS);
    firstTimer?.unref?.();
    tickTimer?.unref?.();
    logger?.info?.('[Handoff] 每日日结已启动（8:00–12:00 随机，开机晚了补做）');

    return () => {
        stopped = true;
        clearTimeout(firstTimer);
        clearInterval(tickTimer);
    };
}
