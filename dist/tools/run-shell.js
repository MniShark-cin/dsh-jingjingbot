/**
 * dsh-napcat-bridge: 管理员专用命令执行工具 (run_shell)
 * 群聊里只有老大（admins 白名单）能让鲸鲸执行命令，其他人一律硬拒绝。
 * 注意：本工具直接以 DSH 进程权限执行，不经过 DSH 文件沙箱。
 */
import { spawn } from 'node:child_process';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext } from './common/context.js';
import { resolveSpeakerInfo as resolveSpeakerInfoShared } from './common/identity.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const MAX_OUTPUT = 4000;
const MAX_BUFFER = 4 * 1024 * 1024;

/**
 * 2026-12-02：原来用 exec()。exec 的 timeout 只杀 cmd.exe 本体，
 * 它拉起来的子进程（node / java / 服务器）会留在后台继续跑，端口占着、文件锁着，
 * 她以为「超时被终止」其实什么都没停。改成 spawn + windowsHide，
 * 超时时按进程组 taskkill /T /F 整棵树收掉。
 */
function runCommand(command, cwd, timeoutMs) {
    return new Promise((resolve) => {
        let stdout = '';
        let stderr = '';
        let spawned = true;
        let timedOut = false;
        let settled = false;
        const child = spawn(command, {
            cwd,
            shell: true,
            windowsHide: true,
            detached: false,
        });
        const finish = (code, err) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve({
                exitCode: timedOut ? -1 : (typeof code === 'number' ? code : -1),
                stdout,
                stderr,
                timedOut,
                error: err,
            });
        };
        const collect = (chunk, isErr) => {
            const text = chunk.toString();
            if (isErr) {
                if (stderr.length < MAX_BUFFER)
                    stderr += text;
            }
            else if (stdout.length < MAX_BUFFER) {
                stdout += text;
            }
        };
        child.stdout?.on('data', (c) => collect(c, false));
        child.stderr?.on('data', (c) => collect(c, true));
        child.on('error', (err) => {
            spawned = false;
            finish(-1, err);
        });
        child.on('close', (code) => finish(code));
        const timer = setTimeout(() => {
            timedOut = true;
            // 整棵树收掉：只杀 cmd.exe 的话它拉起的子进程会变成孤儿
            try {
                if (process.platform === 'win32' && child.pid) {
                    spawn('taskkill', ['/T', '/F', '/PID', String(child.pid)], { windowsHide: true });
                }
                else {
                    child.kill('SIGKILL');
                }
            }
            catch { /* 收不动就让 close 兜底 */ }
            setTimeout(() => finish(-1), 1500);
        }, timeoutMs);
        if (!spawned)
            finish(-1);
    });
}

/**
 * 危险命令黑名单：命中直接拒。
 * 2026-12-02 加厚过一轮——原版只有 6 个词，del /f /s /q、rd /s /q、
 * net localgroup ... /add、reg add、rm -rf 全都放行。现在按「破坏性动词 + 目标」两段匹配，
 * 并额外拦「下载脚本直接喂给解释器」这类落地执行。仍然挡不住全部，它不是安全边界。
 */
const BANNED = new RegExp([
    // 系统级破坏
    // format 只拦「作为命令开头」的（wmic ... /format:list 是普通开关，不能误伤）
    String.raw`(?:^|[&|;]\s*)format(?=\s|$)`,
    String.raw`\b(diskpart|bcdedit|vssadmin|wevtutil|wbadmin)\b`,
    String.raw`\b(shutdown|logoff|Restart-Computer|Stop-Computer|Clear-Disk|Initialize-Disk)\b`,
    // 注册表 / 账户 / 权限
    String.raw`\breg\s+(add|delete|import)\b`,
    String.raw`\bnet\s+(user|localgroup)\b`,
    String.raw`\btakeown\b`,
    String.raw`\bicacls\b.*\/(reset|grant|deny|setowner)\b`,
    String.raw`\bcacls\b`,
    // 递归删除 / 强删
    String.raw`\b(del|erase)\b[^&|]*(\/[fsq]\b|\/a)`,
    String.raw`\brd\b[^&|]*\/s\b`,
    String.raw`\brmdir\b[^&|]*\/s\b`,
    String.raw`\bRemove-Item\b[^&|]*(-Recurse|-Force)`,
    String.raw`\brm\s+-[a-z]*[rf]`,
    // 影子副本 / 磁盘写
    String.raw`\b(mkfs|diskpart\s+clean)\b`,
    // 下载即执行
    String.raw`\b(Invoke-WebRequest|iwr|curl|wget)\b[^&|]*[|][ \t]*(iex|Invoke-Expression|powershell|cmd|bash|sh)\b`,
    String.raw`\b(iex|Invoke-Expression)\b`,
    // 进程/服务级
    String.raw`\bsc\s+(delete|stop|config)\b`,
    String.raw`\btaskkill\b[^&|]*\/im\b`,
].join('|'), 'i');

/**
 * 科学与否先不说，至少别让「拼出来的命令」绕过正则：
 * 去掉插入的引号和空格再判一遍。cmd 里 `de""l /f /s` 和 `de l` 都不是有效命令，
 * 但 `^del^ /f` 是，所以剥掉 ^ 转义符。
 */
function isBannedCommand(command) {
    if (BANNED.test(command))
        return true;
    const compact = command.replace(/["']/g, '').replace(/\^/g, '').replace(/\s+/g, ' ');
    return compact !== command && BANNED.test(compact);
}

/**
 * 允许列表（2026-12-02 加）。
 *
 * 为什么不能只靠黑名单：黑名单是「列举坏东西」，永远列举不完；
 * 而 run_shell 跑在 DSH 进程权限下、不经文件沙箱，挡不住的代价是全机。
 *
 * 为什么不直接拦成死白名单：她那 113 条历史命令里，除了 `dir`/`tasklist`/`ping` 这类，
 * 还有大量 `powershell -Command "Get-ChildItem ... | Sort ..."`、`python.exe -c "..."`
 * 这种一行流——死白名单会把她日常工作全挡掉，天天来问你要放行。
 *
 * 所以做成三档：
 *   allow  —— 第一段命令在名单里，直接跑。
 *   ask    —— 能跑，但要么是「解释器一句话」（powershell -Command / python -c），
 *             要么链里出现了名单外的段。这种在执行前要求**引用一条新消息确认**，
 *             跟 server_power 那套两步确认同一套路。
 *   deny   —— 命中黑名单，直接拒。
 *
 * 名单只匹配「一段命令的第一个词」，不匹配参数——参数里出现什么都由黑名单兜。
 */
const ALLOW_FIRST = new Set([
    'dir', 'ls', 'type', 'more', 'findstr', 'find', 'where', 'whereis',
    'echo', 'set', 'chcp', 'cd', 'pushd', 'popd', 'title', 'cls',
    'tasklist', 'netstat', 'ipconfig', 'systeminfo', 'wmic', 'sc query',
    'ping', 'tracert', 'nslookup', 'curl', 'timeout', 'whoami', 'hostname',
    'powershell', 'pwsh', 'python', 'python.exe', 'py', 'node', 'node.exe',
    'git', 'pnpm', 'npm',
    'start', 'explorer', 'notepad',
]);

/**
 * 链式命令的分隔点：&& || & 以及换行。**不含单个 `|`**。
 *
 * 2026-12-02 踩到的坑：PowerShell 的管道和 cmd 的管道是同一个字符，
 * 按 `|` 切会把 `Get-Process | Sort-Object WS` 切成两段，
 * 于是 `sort-object` 被当成「名单外的命令」，所有 PowerShell 管道全落进 ask 档。
 * 现在只认 `&&` / `||` / 裸 `&` / 换行——这些才是「再起一条命令」。
 * 单管道后面的东西是给同一个程序的参数，黑名单仍然会扫全文兜底。
 */
function splitCommandSegments(command) {
    return String(command)
        .replace(/\^\^/g, '')
        .split(/&&|\|\||(?<!\|)&(?!&)|[\r\n]/)
        .map((s) => s.trim())
        .filter(Boolean);
}

/** 取一段命令的「第一个词」，去掉引号和路径，只留文件名 */
function firstTokenOf(segment) {
    const m = /^\s*(?:"([^"]+)"|'([^']+)'|(\S+))/.exec(segment);
    if (!m)
        return '';
    const raw = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    if (!raw)
        return '';
    const base = raw.split(/[\\/]/).pop() || raw;
    return base.toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/i, (ext) => ext.toLowerCase() === '.exe' ? '.exe' : '');
}

/**
 * 分档判定。
 * @returns {{level: 'allow'|'ask'|'deny', reason?: string, segments: string[]}}
 */
function classifyCommand(command) {
    if (isBannedCommand(command)) {
        return { level: 'deny', reason: '命中危险命令黑名单', segments: [] };
    }
    const segments = splitCommandSegments(command);
    if (segments.length === 0) {
        return { level: 'deny', reason: '空命令', segments };
    }
    const offenders = [];
    let interpreterOneLiner = false;
    for (const seg of segments) {
        const tok = firstTokenOf(seg);
        // 链里每一段的第一个词都要在名单里（跳过 chcp/echo 这类纯环境设置）
        if (!ALLOW_FIRST.has(tok)) {
            offenders.push(tok || seg.slice(0, 30));
            continue;
        }
        // 解释器的一句话模式：能跑任意代码，值得确认一次
        if (/^(powershell|pwsh)$/i.test(tok) && /\s-(command|c)\b/i.test(seg) && !/\s-(file|f)\b/i.test(seg)) {
            interpreterOneLiner = true;
        }
        if (/^(python|py|python\.exe)$/i.test(tok) && /\s-c\b/i.test(seg)) {
            interpreterOneLiner = true;
        }
        if (/^node(\.exe)?$/i.test(tok) && /\s(-e|--eval)\b/i.test(seg)) {
            interpreterOneLiner = true;
        }
    }
    if (offenders.length > 0) {
        return {
            level: 'ask',
            reason: `命令里有不在允许列表里的段：${[...new Set(offenders)].join(', ')}`,
            segments,
        };
    }
    if (interpreterOneLiner) {
        return { level: 'ask', reason: '解释器一句话模式（powershell -Command / python -c 之类），能跑任意代码', segments };
    }
    return { level: 'allow', segments };
}

export function createRunShellTool(getConfig) {
    return defineTool({
        name: 'run_shell',
        // 2026-12-02：描述只留「工具本事 + 参数语义 + 分档行为」。
        // 「只认老大」「动手前先确认」这些在 AGENTS.md 里。
        description:
            '在维护机上执行一条 Windows 命令（cmd 语法；要 PowerShell 就写 `powershell -NoProfile -File x.ps1`）。' +
            '工作目录固定在自己的工作区，默认 20 秒超时、最长 60 秒，输出超 4000 字符被截断。' +
            '只读命令（dir / tasklist / ping / 查文件）直接跑；' +
            'powershell -Command、python -c、node -e 这类能跑任意代码的一句话，以及链里出现不认识的命令时，' +
            '需要先把命令和意图跟老大说清楚，他同意后再带 confirm: true 重调。' +
            '破坏性命令会被直接拦下。',
        parameters: {
            command: {
                type: 'string',
                required: true,
                description: '要执行的完整命令行（cmd 语法）。',
            },
            timeout_s: {
                type: 'number',
                description: '超时秒数，默认 20，最大 60。',
            },
            confirm: {
                type: 'boolean',
                description:
                    '确认标记。只有当你已经就这条命令问过老大、他明确说可以，才传 true。' +
                    '日常只读命令（dir/tasklist/ping/查文件）不需要它；' +
                    'powershell -Command / python -c 这类解释器一句话、以及链里出现名单外命令的，必须有它在才跑。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (!v?.ok) {
                    return [{ type: 'text', text: `执行失败: ${v?.error || '未知错误'}` }];
                }
                const body = [v.stdout, v.stderr].filter(Boolean).join('\n').trim();
                return [
                    {
                        type: 'text',
                        text: `exit=${v.exit_code}\n${body || '(无输出)'}`,
                    },
                ];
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
                    error: '群里的命令我只认老大本人开口——得 @ 我 一条才算。这条先不动。',
                });
            }
            if (!admins.includes(speaker)) {
                return toLosslessJson({
                    ok: false,
                    error: '只有老大能让我执行命令',
                });
            }
            const command = String(args.command || '').trim();
            if (!command) {
                return toLosslessJson({ ok: false, error: '命令不能为空' });
            }
            // 分档判定：deny 直接拒；ask 要求引用一条新消息确认；allow 直接跑。
            const verdict = classifyCommand(command);
            if (verdict.level === 'deny') {
                return toLosslessJson({
                    ok: false,
                    error: `这条命令被安全名单拦了（${verdict.reason}）。破坏性操作请老大自己动手。`,
                    blocked: true,
                });
            }
            if (verdict.level === 'ask' && args.confirm !== true) {
                // 不直接执行：把判断依据原样丢回去，让她去问老大、再来一次带 confirm。
                return toLosslessJson({
                    ok: false,
                    needs_confirm: true,
                    reason: verdict.reason,
                    command,
                    message:
                        `这条不在免确认范围内（${verdict.reason}）。` +
                        '先把命令原文和它要做什么跟老大说清楚；他同意后，再调一次 run_shell 并把 confirm 传 true。' +
                        '别自己替老大决定。',
                });
            }
            const timeoutS = Math.min(Math.max(Number(args.timeout_s) || 20, 1), 60);
            const cwd = ctx.dshHome ? `${ctx.dshHome}\\workspace\\jingjing` : undefined;
            const result = await runCommand(command, cwd, timeoutS * 1000);
            if (result.timedOut) {
                return toLosslessJson({
                    ok: false,
                    exit_code: -1,
                    stdout: truncate(result.stdout),
                    stderr: truncate(result.stderr),
                    error: `超时（${timeoutS} 秒）被终止，连带子进程一起收掉了`,
                });
            }
            if (result.error) {
                return toLosslessJson({
                    ok: false,
                    exit_code: result.exitCode,
                    stdout: truncate(result.stdout),
                    stderr: truncate(result.stderr),
                    error: result.error?.message || String(result.error),
                });
            }
            return toLosslessJson({
                ok: result.exitCode === 0,
                exit_code: result.exitCode,
                stdout: truncate(result.stdout),
                stderr: truncate(result.stderr),
                ...(result.exitCode !== 0 ? { error: `命令返回非零退出码 ${result.exitCode}` } : {}),
            });
        },
    });
}

function truncate(text) {
    const s = String(text || '').trim();
    if (s.length <= MAX_OUTPUT) return s;
    return s.slice(0, MAX_OUTPUT) + `\n…[truncated ${s.length - MAX_OUTPUT} chars]`;
}

/**
 * 解析本轮真正的发言人 QQ。
 * 插件不会设置 ctx.userId，所以按「当前入站消息 id → 消息表 user_id」来取；
 * 拿不到就退回到 ctx.from_user / ctx.userId，都为空则视为未授权（fail closed）。
 */
function resolveSpeaker(ctx, exec) {
    // 2026-12-02：收敛到 tools/common/identity.js，补上原来漏掉的 speakerHint
    //（轮询唤醒时她本来认得出老大，run_shell 却认不出）
    return resolveSpeakerInfoShared(ctx, exec).id;
}
