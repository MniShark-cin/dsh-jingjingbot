/**
 * dsh-napcat-bridge: 发送 QQ 消息工具 (send_qq_message)
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { stripMarkdown } from '../../outbound/render.js';
import { readRhythmConfig, computeTypingDelay, splitIntoBubbles, markSent, sleep, } from '../../outbound/human-rhythm.js';
import { getGlobalToolContext, resolveToolContext, normalizePeer, } from '../common/context.js';
import { toLosslessJson } from '../../utils/lossless-json.js';
/**
 * 「已经交给 QQ、只是确认超时」类错误：消息可能已经真的发出去了。
 * 这种错误绝不能重试——重试就是把同一句话再发一遍（11-27 08:48 开服通报就这么连发了 5 遍，
 * 而且因为 NapCat/QQ 侧一条都没送到，还留下 15 条假的"自身发言"记录）。
 */
const AMBIGUOUS_SEND_FAILURE = /EventChecker|1006514|网络连接异常|onMsgInfoListUpdate|Action 调用超时/i;
/**
 * T23 同内容去重：同一 peer 60 秒内发过一模一样的一段就不再重发（防「假失败」重试/模型重复调用导致刷屏）。
 * key = peer + '\n' + text；只记内存，插件重启即清空。
 */
const DUPLICATE_WINDOW_MS = 60 * 1000;
const recentSent = new Map();
export function resetRecentSent() {
    recentSent.clear();
}
/** 若 60 秒内已发过同内容，返回之前的 message_id，否则 undefined */
function findRecentDuplicate(peer, text, now = Date.now()) {
    if (!peer || !text)
        return undefined;
    const key = `${peer}\n${text}`;
    const hit = recentSent.get(key);
    if (!hit)
        return undefined;
    if (now - hit.at > DUPLICATE_WINDOW_MS) {
        recentSent.delete(key);
        return undefined;
    }
    return hit.messageId;
}
function rememberRecentSent(peer, text, messageId, now = Date.now()) {
    if (!peer || !text)
        return;
    // 顺手清掉过期项，防 Map 无限长
    if (recentSent.size > 200) {
        for (const [k, v] of recentSent) {
            if (now - v.at > DUPLICATE_WINDOW_MS)
                recentSent.delete(k);
        }
    }
    recentSent.set(`${peer}\n${text}`, { at: now, messageId });
}
/**
 * T23 假失败确认：OneBot 报「已交给 QQ、只是确认超时」(1006514 等) 时，
 * 去查最近历史消息，如果找到一条自己发的、内容一样的消息，就当作已送达。
 * 任何异常都返回 undefined（按失败处理，不影响原逻辑）。
 */
async function findDeliveredInHistory(ctx, peer, text, botQQ) {
    const gateway = ctx?.gateway;
    if (!gateway || !peer || !text)
        return undefined;
    const isGroup = peer.startsWith('group_') || peer.startsWith('qq-group-');
    const id = peer.replace(/^qq-group-|^group_|^qq-user-|^user_/, '').split('-')[0];
    if (!id)
        return undefined;
    try {
        const res = isGroup
            ? await gateway.getGroupMsgHistory(id, 10)
            : await gateway.getFriendMsgHistory(id, 10);
        const msgs = res?.data?.messages;
        if (!Array.isArray(msgs))
            return undefined;
        const want = String(text).trim();
        const bot = String(botQQ || '');
        for (const msg of msgs) {
            const from = String(msg?.user_id ?? msg?.sender?.user_id ?? '');
            const isSelf = (bot && from === bot) || msg?.post_type === 'message_sent' || msg?.message_sent_type === 'self';
            if (!isSelf)
                continue;
            let content = '';
            if (Array.isArray(msg?.message)) {
                content = msg.message
                    .filter((s) => s && s.type === 'text')
                    .map((s) => s.data?.text || '')
                    .join('');
            }
            if (!content && typeof msg?.raw_message === 'string')
                content = msg.raw_message;
            if (String(content).replace(/^\s+/, '').trim() === want) {
                return msg.message_id;
            }
        }
    }
    catch { }
    return undefined;
}
/**
 * 将文本按最大长度分段（默认 1500 字符），优先在换行处断句，其次在空格处断句。
 */
export function splitMessageText(text, maxLength = 1500) {
    if (!text)
        return [];
    if (text.length <= maxLength)
        return [text];
    const chunks = [];
    let remaining = text;
    while (remaining.length > maxLength) {
        let splitIdx = remaining.lastIndexOf('\n', maxLength);
        if (splitIdx < Math.floor(maxLength * 0.5)) {
            splitIdx = remaining.lastIndexOf(' ', maxLength);
        }
        if (splitIdx < Math.floor(maxLength * 0.5)) {
            splitIdx = maxLength;
        }
        const chunk = remaining.slice(0, splitIdx).trim();
        if (chunk) {
            chunks.push(chunk);
        }
        remaining = remaining.slice(splitIdx).trim();
    }
    if (remaining.length > 0) {
        chunks.push(remaining);
    }
    return chunks;
}
/**
 * 6.9 发送 QQ 消息工具 (send_qq_message)
 * 向当前 QQ 会话发送普通文本消息。
 * 支持显式引用消息 (reply_to) 与艾特用户 (at_user)，超长自动分段，透明重试。
 * 执行成功后绝不调用 concludeTurn()，回合保持开放供后续顺手维护。
 */
export async function sendQqMessage(params, context) {
    const ctx = { ...getGlobalToolContext(), ...context };
    // 1. 参数非空校验（空文本/纯空白/stripMarkdown 后为空）
    if (!params || typeof params.text !== 'string') {
        return { success: false, error: '发送内容不能为空。' };
    }
    const rawStripped = stripMarkdown(params.text);
    const plainText = rawStripped.trim();
    const leadingNewline = /^\r?\n/.test(params.text.replace(/^[ \t]+/, ''));
    const processedText = leadingNewline ? `\n${plainText}` : plainText;
    if (!plainText) {
        return { success: false, error: '发送内容不能为空。' };
    }
    // 2. QQ 聊天会话上下文校验
    const rawPeer = ctx.peer || '';
    const peer = normalizePeer(rawPeer);
    const isGroup = peer.startsWith('group_') || peer.startsWith('qq-group-');
    const isUser = peer.startsWith('user_') || peer.startsWith('qq-user-');
    if (!isGroup && !isUser) {
        return { success: false, error: 'send_qq_message 需在 QQ 聊天会话中执行' };
    }
    if (!ctx.gateway) {
        return { success: false, error: 'NapCat Gateway 未连接' };
    }
    // 3. 超长文本自动分段（默认 1500 字符），再按句末标点拆成 1~3 个气泡
    //    （真人是一句一句发的：拆不出来或太短时原样一条，绝不硬拆）
    const rhythm = readRhythmConfig(ctx);
    const chunks = splitMessageText(processedText, 1500).flatMap((chunk) => (rhythm.split ? splitIntoBubbles(chunk) : [chunk]));
    let lastMessageId;
    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        // 3.1 打字节奏：发之前等一小会儿（同一段对话的连发只算打字时间）
        if (rhythm.enabled) {
            try {
                await sleep(computeTypingDelay(peer, chunk, rhythm));
            }
            catch { /* 节奏失败不影响发送 */ }
        }
        let payload = chunk;
        // 显式引用与艾特（仅首段携带，不重复注入后续分段）
        if (i === 0) {
            const segments = [];
            let replyId;
            if (params.reply_to !== undefined && params.reply_to !== null) {
                const num = typeof params.reply_to === 'number' ? params.reply_to : Number(String(params.reply_to).trim());
                if (Number.isSafeInteger(num) && num !== 0) {
                    replyId = num;
                }
            }
            let atQQ;
            if (isGroup && params.at_user !== undefined && params.at_user !== null) {
                const rawAt = String(params.at_user).trim().replace(/^@/, '');
                if (rawAt.length > 0) {
                    atQQ = rawAt;
                }
            }
            if (replyId !== undefined) {
                segments.push({ type: 'reply', data: { id: replyId } });
            }
            if (atQQ !== undefined) {
                segments.push({ type: 'at', data: { qq: atQQ } });
            }
            if (segments.length > 0) {
                // 当存在有效 at 消息段时，若正文开头非空白字符（空格/制表符/换行），自动补一个空格，防止在 QQ 端与 @昵称 紧贴
                const textContent = atQQ && chunk.length > 0 && !/^\s/.test(chunk)
                    ? ` ${chunk}`
                    : chunk;
                segments.push({ type: 'text', data: { text: textContent } });
                payload = segments;
            }
        }
        // T23：同一 peer 60 秒内已经发过一模一样的一段，就不再重发（防重复刷屏），直接算成功
        const dupId = findRecentDuplicate(peer, chunk);
        if (dupId !== undefined) {
            if (dupId !== null && dupId !== undefined)
                lastMessageId = dupId;
            continue;
        }
        const sendTask = () => ctx.gateway.sendMsg(peer, payload);
        let chunkSuccess = false;
        let lastError = '';
        let ambiguous = false;
        for (let attempt = 1; attempt <= 5; attempt++) {
            try {
                const res = ctx.sender
                    ? await ctx.sender.enqueue(peer, sendTask)
                    : await sendTask();
                if (res && (res.status === 'ok' || res.retcode === 0)) {
                    chunkSuccess = true;
                    if (res.data?.message_id) {
                        lastMessageId = res.data.message_id;
                    }
                    markSent(peer);
                    rememberRecentSent(peer, chunk, res.data?.message_id ?? null);
                    break;
                }
                else {
                    lastError = res?.message || res?.wording || '网关返回错误';
                }
            }
            catch (err) {
                lastError = err?.message || String(err);
            }
            // 这类错误不重试：可能已经送达，再发就是重复；结果如实报失败，由上层决定要不要换个说法补一句
            if (AMBIGUOUS_SEND_FAILURE.test(lastError)) {
                ambiguous = true;
                break;
            }
            if (attempt < 5) {
                await new Promise((resolve) => setTimeout(resolve, 500));
            }
        }
        // T23 假失败：回执超时类错误，先查最近历史消息里有没有自己发出去的同内容，命中就当作已到（回执超时）
        if (!chunkSuccess && ambiguous) {
            let botQQ = '';
            try {
                const rawCfg = typeof ctx.config === 'function' ? ctx.config() : ctx.config;
                botQQ = String(rawCfg?.bot_qq || '');
            }
            catch { }
            const confirmedId = await findDeliveredInHistory(ctx, peer, chunk, botQQ);
            if (confirmedId !== undefined) {
                chunkSuccess = true;
                lastMessageId = confirmedId;
                markSent(peer);
                rememberRecentSent(peer, chunk, confirmedId);
                lastError = '';
            }
        }
        if (!chunkSuccess) {
            return {
                success: false,
                error: `消息分段 ${i + 1}/${chunks.length} 发送失败: ${lastError}`,
            };
        }
    }
    return {
        success: true,
        message_id: lastMessageId,
        sent_preview: plainText.length > 60 ? `${plainText.slice(0, 60)}...` : plainText,
    };
}
export function createSendQqMessageTool(context) {
    return defineTool({
        name: 'send_qq_message',
        description: '向当前 QQ 会话发送文本消息。注意：你的直接文本回复不会自动显示给 QQ 用户，若要向用户发言、回答问题、同步进展或输出结论，必须调用本工具传入 text 参数，否则用户看不到任何内容。若要发送的内容较长，或包含多个不同要点、转折与独立意思，可以拆分成多条简短消息，多次调用本工具分开发送。如需引用消息，请显式传入其数字 reply_to；如需艾特特定用户，请显式传入 at_user。发送图片或文件请使用 send_file，发送表情包请使用 send_face，向用户提问或抉择可使用 ask_user_question。',
        parameters: {
            text: {
                type: 'string',
                required: true,
                description: '要发送给用户的纯文本聊天正文。直接填写展示给用户的原始文本，禁止附加任何 XML/HTML 标签、标签闭合符或外层包裹标记。',
            },
            reply_to: {
                oneOf: [{ type: 'number' }, { type: 'string' }],
                description: '需要引用的目标消息数字 ID，支持数字或数字字符串（来自当前入站消息头部 [消息ID: <id>] 或 read_chat_history）。',
            },
            at_user: {
                type: 'string',
                description: '需要艾特的目标用户 QQ 号（仅群聊有效，支持数字或字符串，支持自动剔除 @ 前缀）。',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                if (v?.success) {
                    return [
                        {
                            type: 'text',
                            text: `消息已发出${v.message_id ? ` (ID: ${v.message_id})` : ''}`,
                        },
                    ];
                }
                return [
                    {
                        type: 'text',
                        text: `消息发送失败: ${v?.error}`,
                    },
                ];
            },
        },
        async execute(args, exec) {
            const session = exec.agent?.session;
            const rawPeer = session?.id || exec.agent?.sessionId || exec.agent?.id || '';
            const peer = normalizePeer(rawPeer);
            const resolved = resolveToolContext(context);
            const res = await sendQqMessage(args, {
                ...resolved,
                gateway: resolved.gateway,
                sender: resolved.sender,
                peer: peer || resolved.peer,
            });
            return toLosslessJson(res);
        },
    });
}
//# sourceMappingURL=send-message.js.map