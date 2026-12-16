/**
 * dsh-jingjingbot: 关电脑 / 撤销关机 (machine_power)
 *
 * 为什么单独做一个工具，而不是放开 run_shell 的黑名单：
 *   `shutdown` / `Stop-Computer` 在 run_shell 里是硬拒的 —— 那是故意设计的，
 *   因为 run_shell 能跑任意命令，一旦把 shutdown 放进去，等于把「关机」这件事
 *   和「任何别的破坏性命令」捆在一起。这里反过来：只做一件事，且参数写死。
 *
 * 安全设计（三层，缺一不可）：
 *   1. 只认 admins 白名单（老大），别人一律硬拒；
 *   2. 两步确认：第一次只登记，老大之后**又发了一条新消息**才允许执行；
 *      判据和 server_power 完全一样（common/pending.js），模型骗不过去；
 *   3. **命令不经过 shell、不接受任何参数拼接**：固定 `shutdown /s /t 60`，
 *      用 spawn 直调。`/t 60` 留 60 秒，`/a` 随时撤销 —— 这是它的安全阀。
 *
 * 定时任务例外：只有「任务 creator 在 admins 里 + 带 shutdown 标记 + 窗口内」才免确认，
 * 其他任何情况都必须走两步。
 */
import { spawn } from 'node:child_process';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext, getActiveScheduledTask, setActiveScheduledTask } from './common/context.js';
import { resolveSpeakerInfo } from './common/identity.js';
import {
    readPending,
    writePending,
    clearPending,
    currentInboundMsgId,
    hasNewerAdminMessage,
    normalizePeer,
} from './common/pending.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const PENDING_KEY = 'machine_power_pending';
const PENDING_TTL_MS = 10 * 60 * 1000;
/** 定时关机任务的免确认窗口（与 server_power 的定时窗口一致） */
const AUTO_TASK_WINDOW_MS = 3 * 60 * 1000;
/** 关机延迟秒数。写死，不接受参数。—— 留出 abort 的窗口 */
const SHUTDOWN_DELAY_SECONDS = 60;

const ACTION_LABEL = {
    shutdown: '关电脑',
    abort: '撤销关机',
};

/**
 * 跑一条 shutdown 命令。**参数在这里是常量，不走 shell，也不拼字符串。**
 * @param {string[]} args - 只接受 ['/s','/t','60'] 或 ['/a']，由调用点写死
 */
function runShutdown(args) {
    return new Promise((resolve) => {
        // /s /t 60 会立刻返回 0；/a 在没有关机计划时返回非 0（"没有正在进行的关机"）
        const child = spawn('shutdown', args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
        let stdout = '';
        let stderr = '';
        let done = false;
        const finish = (code, err) => {
            if (done) return;
            done = true;
            resolve({ code, stdout: stdout.trim(), stderr: stderr.trim(), error: err });
        };
        child.stdout?.on('data', (c) => { if (stdout.length < 4000) stdout += String(c); });
        child.stderr?.on('data', (c) => { if (stderr.length < 4000) stderr += String(c); });
        child.on('error', (err) => finish(-1, err?.message || String(err)));
        child.on('close', (code) => finish(code));
        // 兜底：连 shutdown.exe 都起不来时别挂死
        const timer = setTimeout(() => {
            try { child.kill(); } catch { /* ignore */ }
            finish(-1, 'shutdown 命令 10 秒内没有返回');
        }, 10_000);
        child.on('close', () => clearTimeout(timer));
    });
}

export function createMachinePowerTool(getConfig) {
    return defineTool({
        name: 'machine_power',
        description:
            '关掉老大这台维护机（Windows 关机），或者撤销刚才安排的关机。' +
            '`shutdown` 会在 60 秒后关机（这 60 秒里 `abort` 能撤销）；`abort` 取消已经安排的关机。' +
            '只有老大能用。危险动作走两步确认：先不带 confirm 调一次只登记，拿到老大明确回复后' +
            '再带 confirm: true 调第二次。命令和延迟都是固定的，不接受参数。' +
            '返回内容老大看不到，需要你自己发出去。',
        parameters: {
            action: {
                type: 'string',
                required: true,
                description: '操作：shutdown（60 秒后关机）/ abort（撤销已安排的关机）',
            },
            confirm: {
                type: 'boolean',
                description: '只有老大在你发起之后又发了确认消息，才传 true。不确定就别传。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return [{ type: 'text', text: v?.error || '没拿到结果' }];
                }
                return [{ type: 'text', text: v.summary || '已处理' }];
            },
        },
        execute: async (args, exec) => {
            const ctx = getGlobalToolContext();
            const config = typeof getConfig === 'function' ? getConfig() : {};
            const admins = (config?.admins || []).map(String);

            const speaker = resolveSpeaker(ctx, exec);
            if (!speaker) {
                return toLosslessJson({
                    ok: false,
                    error: '这一轮我认不出是谁在说话。要关电脑，在私聊里跟我说，或者群里 @ 我 再说。',
                });
            }
            if (!admins.includes(speaker)) {
                return toLosslessJson({ ok: false, error: '只有老大能让我关电脑' });
            }

            const action = String(args.action || '').trim().toLowerCase();
            if (!ACTION_LABEL[action]) {
                return toLosslessJson({ ok: false, error: `不认识的操作 ${action}，只能是 shutdown/abort` });
            }

            const peer = normalizePeer(String(exec?.agent?.session?.id || exec?.agent?.sessionId || ctx?.peer || ''));

            // abort 不危险，直接执行，不用两步确认（这是安全阀，越顺手越好）
            if (action === 'abort') {
                const result = await runShutdown(['/a']);
                if (result.code !== 0) {
                    return toLosslessJson({
                        ok: false,
                        error: `撤销失败（可能本来就没有关机计划，或者已经来不及了）：${result.stderr || result.stdout || result.error || 'code ' + result.code}`,
                    });
                }
                return toLosslessJson({
                    ok: true,
                    stage: 'executed',
                    action,
                    summary: '已经把刚才安排的关机撤销了，电脑不会关。',
                    reminder: '结果老大看不到，要用 send_qq_message 告诉他。',
                });
            }

            // ---- shutdown ----

            // 定时关机：scheduler 派发的任务等不到老大再回一句确认。
            // 只在「这次是带 shutdown 标记的定时任务 + 创建人是老大 + 当前没有新入站消息」时放行。
            const auto = getActiveScheduledTask();
            if (auto?.autoShutdown &&
                auto.peer === peer &&
                Date.now() - auto.at < AUTO_TASK_WINDOW_MS &&
                admins.includes(String(auto.creator)) &&
                currentInboundMsgId(ctx, peer) === undefined) {
                setActiveScheduledTask(null);
                const result = await runShutdown(['/s', '/t', String(SHUTDOWN_DELAY_SECONDS)]);
                if (result.code !== 0) {
                    return toLosslessJson({
                        ok: false,
                        error: `定时关机没发出去：${result.stderr || result.stdout || result.error || 'code ' + result.code}`,
                    });
                }
                return toLosslessJson({
                    ok: true,
                    stage: 'executed',
                    action,
                    auto_shutdown: true,
                    summary: `已经安排关机：${SHUTDOWN_DELAY_SECONDS} 秒后关。这 ${SHUTDOWN_DELAY_SECONDS} 秒里老大还能让我撤销。`,
                    reminder: '这是定时关机，结果老大看不到。要不要说、什么时候说，你自己按情况决定。',
                });
            }

            // 第一步：只登记
            if (args.confirm !== true) {
                const now = Date.now();
                writePending(ctx, PENDING_KEY, {
                    peer,
                    user: speaker,
                    action,
                    at: now,
                    trigger_msg_id: currentInboundMsgId(ctx, peer),
                });
                return toLosslessJson({
                    ok: true,
                    stage: 'need_confirm',
                    summary:
                        `已经登记「关电脑」，还没真的关。\n` +
                        `定的是 ${SHUTDOWN_DELAY_SECONDS} 秒后关机，这期间还能撤销。\n` +
                        `要执行就再回一句确认，10 分钟内有效。`,
                    reminder: '这一步只是登记。老大看不到这个结果，必须用 send_qq_message 把「已登记 + 等他确认」发给他。',
                });
            }

            // 第二步：校验确实是老大在「登记之后」又发了新消息
            const pending = readPending(ctx, PENDING_KEY);
            if (!pending.ok) {
                return toLosslessJson({ ok: false, error: '没有待确认的操作，先不带 confirm 调一次发起。' });
            }
            const p = pending.value;
            if (Date.now() - p.at > PENDING_TTL_MS) {
                clearPending(ctx, PENDING_KEY);
                return toLosslessJson({ ok: false, error: '上次的确认过期了（超过 10 分钟），重新发起一次。' });
            }
            if (p.peer !== peer || p.user !== speaker || p.action !== action) {
                return toLosslessJson({
                    ok: false,
                    error: `当前待确认的是「${ACTION_LABEL[p.action] || p.action}」，跟你这次要做的「${ACTION_LABEL[action]}」对不上，重新发起。`,
                });
            }
            if (!hasNewerAdminMessage(ctx, peer, speaker, p)) {
                return toLosslessJson({
                    ok: false,
                    error: '还没看到老大确认。真的没回，就别执行，也别替他确认。',
                });
            }

            // 真执行
            clearPending(ctx, PENDING_KEY);
            const result = await runShutdown(['/s', '/t', String(SHUTDOWN_DELAY_SECONDS)]);
            if (result.code !== 0) {
                return toLosslessJson({
                    ok: false,
                    error: `关机命令被拒了：${result.stderr || result.stdout || result.error || 'code ' + result.code}`,
                });
            }
            return toLosslessJson({
                ok: true,
                stage: 'executed',
                action,
                summary: `已经安排关机：${SHUTDOWN_DELAY_SECONDS} 秒后关。这 ${SHUTDOWN_DELAY_SECONDS} 秒里还能撤销。`,
                reminder: '执行结果老大看不到，必须用 send_qq_message 告诉他，别只写文字。',
            });
        },
    });
}

/* ---------------------------------- 发言人 --------------------------------- */

function resolveSpeaker(ctx, exec) {
    const info = resolveSpeakerInfo(ctx, exec);
    if (info.id && info.source !== 'none') {
        return info.id;
    }
    const peer = info.peer;
    try {
        const active = getActiveScheduledTask();
        if (active?.autoShutdown && active.peer === peer && Date.now() - active.at < AUTO_TASK_WINDOW_MS) {
            return String(active.creator || '').trim();
        }
    }
    catch { /* 落到兜底 */ }
    return '';
}