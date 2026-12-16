/**
 * dsh-napcat-bridge: 群轮询开关 (group_poll)
 *
 * 老大 2026-11-28 拍的：「把那个群的轮询做成开关，我让她听再听」。
 *
 * 落地物就是 `group-gate.json` 的 `listen_only` —— 列在里面的群只做被动唤醒
 * （被 @ / 叫名字 / 戳 / 引用才醒），不轮询、不主动接话、不冒泡。
 * 这个文件是热读的（mtime 变了才重解析，5 秒一轮），所以改完不用重启。
 *
 *   off    = 这个群不听（从轮询里摘出去）
 *   on     = 恢复听（从 listen_only 里删掉），并把她在这个群记的「停口令」划掉
 *            —— 会话记忆是按 peer 存的文件（napcat_memory/session/<peer>.md），
 *               在别的会话里改不了它，只能在这儿替她改
 *   status = 现在听不听
 *
 * 认人复用 mute_member 那套：本轮入站消息 → 消息库；轮询唤醒退到 speakerHint。
 * 只有老大能动这个开关，别人说一律不干。
 */
import * as fs from 'node:fs';
import { defineTool } from '@deepseek-ai/dsh-tools';
import { getGlobalToolContext, normalizePeer } from './common/context.js';
import { resolveSpeakerOf } from './contact/mute-member.js';
import { resolveDshPath } from '../utils/path.js';
import { toLosslessJson } from '../utils/lossless-json.js';

const CONFIG_REL = 'JINGJINGbot/group-gate.json';
const STOP_MARK = '停口令';

/** 各种写法都收：群号 / group_xxx / qq-group-xxx / group-xxx / group:xxx */
export function resolveGroupPeer(raw, fallbackPeer = '') {
    const text = String(raw ?? '').trim();
    if (!text) {
        const peer = normalizePeer(String(fallbackPeer || ''));
        return /^group_\d{5,}$/.test(peer) ? peer : '';
    }
    if (/^\d{5,}$/.test(text))
        return `group_${text}`;
    const stripped = text.replace(/^qq[-_]/, '').replace(/^group[-_:]/, '');
    return /^\d{5,}$/.test(stripped) ? `group_${stripped}` : '';
}

function readGateConfig(file) {
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    const cfg = JSON.parse(raw);
    if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg))
        throw new Error('group-gate.json 不是对象');
    return cfg;
}

/** 写配置：先备份一份，再 tmp + rename（别让半截文件被热读进去） */
function writeGateConfig(file, cfg) {
    try {
        fs.copyFileSync(file, `${file}.bak-before-poll`);
    }
    catch { /* 第一次没有备份也能继续 */ }
    const tmp = `${file}.tmp-write`;
    fs.writeFileSync(tmp, `${JSON.stringify(cfg, null, 2)}\n`, 'utf8');
    fs.renameSync(tmp, file);
}

function listenList(cfg) {
    return Array.isArray(cfg.listen_only) ? cfg.listen_only.map((x) => String(x)) : [];
}

function hasPeer(list, peer) {
    return list.some((item) => resolveGroupPeer(item) === peer);
}

/** 把她在这个群记的停口令划掉（跨会话只能在这儿改） */
function liftStopOrder(file) {
    if (!fs.existsSync(file))
        return { lifted: 0 };
    const raw = fs.readFileSync(file, 'utf8');
    const lines = raw.split(/\r?\n/);
    const kept = lines.filter((line) => !line.includes(STOP_MARK));
    const lifted = lines.length - kept.length;
    if (lifted > 0) {
        try {
            fs.copyFileSync(file, `${file}.bak-before-lift`);
        }
        catch { /* ignore */ }
        fs.writeFileSync(file, kept.join('\n'), 'utf8');
    }
    return { lifted };
}

function stopOrderLines(file) {
    if (!fs.existsSync(file))
        return 0;
    try {
        return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.includes(STOP_MARK)).length;
    }
    catch {
        return 0;
    }
}

export async function groupPoll(params, context, getConfig) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const config = typeof getConfig === 'function' ? (getConfig() || {}) : (getConfig || {});
    // 1. 只有老大能动
    const admins = (config?.admins || []).map((a) => String(a).trim());
    const speaker = resolveSpeakerOf(ctx);
    if (!speaker.id || !admins.includes(speaker.id)) {
        return toLosslessJson({ success: false, error: '这个开关只有老大能动，别人说没用。' });
    }
    // 2. 哪个群
    const peer = resolveGroupPeer(params?.peer, ctx.peer);
    if (!peer)
        return toLosslessJson({ success: false, error: '要告诉我是哪个群（群号就行）。' });
    const action = String(params?.action ?? '').trim().toLowerCase();
    if (!['off', 'on', 'status'].includes(action))
        return toLosslessJson({ success: false, error: 'action 只认 off / on / status。' });
    // 3. 文件
    const cfgFile = resolveDshPath(ctx.dshHome, CONFIG_REL);
    const memFile = resolveDshPath(ctx.dshHome, `JINGJINGbot/jingjing_memory/session/${peer}.md`);
    let cfg;
    try {
        cfg = readGateConfig(cfgFile);
    }
    catch (err) {
        return toLosslessJson({ success: false, error: `读不到 ${cfgFile}：${err?.message || err}` });
    }
    const list = listenList(cfg);
    const interval = cfg?.interval_mins_by_peer?.[peer];
    if (action === 'status') {
        return toLosslessJson({
            success: true,
            action,
            peer,
            polling: hasPeer(list, peer) ? 'off' : 'on',
            listen_only: list,
            interval_mins: interval ?? null,
            stop_orders: stopOrderLines(memFile),
            message: hasPeer(list, peer)
                ? `${peer} 现在不听：只有被 @ / 叫名字 / 戳 / 引用才醒，平时不轮询。`
                : `${peer} 现在是听的${interval ? `（${interval} 分钟一轮）` : ''}。`,
        });
    }
    // 4. 改
    if (action === 'off') {
        if (!hasPeer(list, peer)) {
            writeGateConfig(cfgFile, { ...cfg, listen_only: [...list, peer] });
            return toLosslessJson({
                success: true,
                action,
                peer,
                polling: 'off',
                listen_only: [...list, peer],
                message: `${peer} 的轮询关了，接下来只在她被 @ / 叫名字 / 戳 / 引用时才醒。`,
            });
        }
        return toLosslessJson({
            success: true,
            action,
            peer,
            polling: 'off',
            listen_only: list,
            message: `${peer} 本来就没在听（轮询早关了）。`,
        });
    }
    const remaining = list.filter((item) => resolveGroupPeer(item) !== peer);
    const changed = remaining.length !== list.length;
    if (changed)
        writeGateConfig(cfgFile, { ...cfg, listen_only: remaining });
    const { lifted } = liftStopOrder(memFile);
    return toLosslessJson({
        success: true,
        action,
        peer,
        polling: 'on',
        listen_only: remaining,
        lifted,
        message: `${peer} 恢复听了${interval ? `（${interval} 分钟一轮）` : ''}`
            + (lifted ? `；她在这个群记的停口令也划掉了（${lifted} 行）。` : '。'),
    });
}

export function createGroupPollTool(getConfig) {
    return defineTool({
        name: 'group_poll',
        description: '群轮询开关：某个群「听不听」。off = 这个群别再轮询（只在她被 @ / 叫名字 / 戳 / 引用时才醒）；on = 恢复听，同时把她在这个群记的停口令一起划掉；status = 现在听不听。只有老大能动（别人说一律不干）。改完 5 秒生效，不用重启。老大说「那个群先别听」就 off，说「听着吧 / 可以听了」就 on。peer 可以只给群号。',
        parameters: {
            action: {
                type: 'string',
                enum: ['off', 'on', 'status'],
                required: true,
                description: 'off = 关掉这个群的轮询；on = 恢复听（并解除停口令）；status = 查现在听不听。',
            },
            peer: {
                type: 'string',
                description: '哪个群：群号或 group_700000001 都行。不填就用当前群（私聊里必须填）。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (v?.success)
                    return [{ type: 'text', text: v.message || '好了。' }];
                return [{ type: 'text', text: `没成: ${v?.error}` }];
            },
        },
        async execute(args, exec) {
            const session = exec.agent?.session;
            const rawPeer = session?.id || exec.agent?.sessionId || exec.agent?.id || '';
            const peer = normalizePeer(rawPeer);
            const res = await groupPoll(args, { peer }, getConfig);
            return toLosslessJson(res);
        },
    });
}