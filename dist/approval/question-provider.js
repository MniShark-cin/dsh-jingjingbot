/**
 * dsh-napcat-bridge: 交互式提问 Provider 模块
 * 接入 DSH UserQuestionService / user-questions waterfall。
 * 负责卡片分发、选项解析、串行多题推进与群聊引用锚定。
 */
/**
 * 接入 DSH UserQuestionService 的 NapCat 提问 Provider
 *
 * 串行多题问答状态机（用户拍板）：
 * - agent 一次传 N 道题 → 只渲染第 1 题卡片发给用户，挂起等该题答案；
 * - 用户答完当前题 → 不 resolve 不丢 agent，缓存该题 answer 并立即渲染下一题；
 * - 逐题推进，最后一道答完 → 一次性 resolve({ answers: [题1…题N] }) 交回 agent；
 * - 全程 agent 只等待一次；abort signal 任一节点生效 → 清理 pending + reject。
 */
export class NapCatQuestionProvider {
    options;
    pendingByPeer = new Map();
    constructor(options) {
        this.options = options;
    }
    async ask(request) {
        if (request.signal?.aborted) {
            throw new Error('AskUserQuestion was aborted before the user answered');
        }
        let peer = null;
        const sessionId = request.agent?.session?.id;
        if (sessionId) {
            if (this.options?.sessionManager) {
                peer = this.options.sessionManager.sessionIdToPeer(sessionId);
            }
            else if (sessionId.startsWith('qq-group-')) {
                peer = `group_${sessionId.slice(9)}`;
            }
            else if (sessionId.startsWith('qq-user-')) {
                peer = `user_${sessionId.slice(8)}`;
            }
            else {
                peer = sessionId;
            }
        }
        // 未绑定具体 QQ Peer 或无 Gateway 连接：不得自动作答替 agent 决策 (需求 §0.0 / AGENTS §3.1)
        if (!peer || !this.options?.gateway) {
            throw new Error(`[NapCatQuestionProvider] 无法向 QQ 下发提问: ${!peer ? '未解析到 QQ 会话(peer)' : 'NapCat 未连接 (gateway 不可用)'}，请确认提问发生在 QQ 会话中`);
        }
        if (request.questions.length === 0) {
            throw new Error('[NapCatQuestionProvider] 提问请求必须包含至少一道问题 (questions 不能为空)');
        }
        // 顶替机制 (A7)：同一 peer 存在前序挂起提问时，显式取消前序请求，防止永久悬挂
        if (this.pendingByPeer.has(peer)) {
            const prev = this.pendingByPeer.get(peer);
            try {
                prev.reject(new Error('AskUserQuestion was superseded by a newer question on the same peer'));
            }
            catch { }
            this.pendingByPeer.delete(peer);
        }
        // 创建挂起 Promise：agent 全程只等待一次，串行多题在插件侧逐题推进（B4 不挂死）
        let resolveHolder;
        let rejectHolder;
        const pendingPromise = new Promise((resolve, reject) => {
            resolveHolder = resolve;
            rejectHolder = reject;
        });
        const timeoutMs = this.options?.timeoutMs ?? 300_000;
        let timer = null;
        const cleanup = () => {
            if (timer) {
                clearTimeout(timer);
                timer = null;
            }
            this.pendingByPeer.delete(peer);
            if (request.signal) {
                request.signal.removeEventListener('abort', abortHandler);
            }
        };
        const abortHandler = () => {
            cleanup();
            rejectHolder(new Error('AskUserQuestion aborted by caller signal'));
        };
        if (request.signal) {
            request.signal.addEventListener('abort', abortHandler, { once: true });
        }
        if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
            timer = setTimeout(() => {
                cleanup();
                rejectHolder(new Error(`AskUserQuestion timed out after ${timeoutMs}ms without user response`));
            }, timeoutMs);
        }
        const pending = {
            request,
            peer: peer,
            isGroup: peer.startsWith('group_'),
            cardMessageId: null,
            answers: [],
            index: 0,
            resolve: (answer) => {
                cleanup();
                resolveHolder(answer);
            },
            reject: (err) => {
                cleanup();
                rejectHolder(err);
            },
        };
        // 先入 pending 表再下发第一题卡片：快速回复不错失
        this.pendingByPeer.set(pending.peer, pending);
        try {
            await this.sendCurrentCard(pending);
        }
        catch (err) {
            // 发送失败必须 reject，避免 Promise 永久 pending 卡死 agent (B4)
            pending.reject(new Error(`[NapCatQuestionProvider] 发送提问消息到 ${pending.peer} 失败: ${err?.message || String(err)}`));
        }
        return pendingPromise;
    }
    /**
     * 下发当前题的卡片（每次只发一道题），并缓存该卡片的 QQ message_id（群聊引用锚定用）。
     * 群聊必须拿到 message_id 才能建立引用锚定，拿不到即视为下发失败（宁可 reject 不静默挂起）。
     */
    async sendCurrentCard(pending) {
        const q = pending.request.questions[pending.index];
        const card = NapCatQuestionProvider.formatQuestionCard(q, pending.isGroup);
        const gateway = this.options.gateway;
        const sender = this.options?.sender;
        const sendTask = () => gateway.sendMsg(pending.peer, card);
        const resp = sender
            ? await sender.enqueue(pending.peer, sendTask)
            : await sendTask();
        const messageId = resp?.data?.message_id ?? null;
        if (pending.isGroup && (messageId === null || messageId === undefined || messageId === '')) {
            throw new Error('NapCat 未返回群消息 message_id，群聊引用锚定无法建立');
        }
        pending.cardMessageId = messageId;
    }
    async sendReceipt(peer, text) {
        const gateway = this.options?.gateway;
        if (!gateway)
            return;
        const sender = this.options?.sender;
        const sendTask = () => gateway.sendMsg(peer, text);
        try {
            if (sender) {
                await sender.enqueue(peer, sendTask);
            }
            else {
                await sendTask();
            }
        }
        catch {
            // 回执下发异常不阻塞主状态机
        }
    }
    /**
     * 卡片分场景展示（2 档，恒带自定义）：
     * - 私聊：... + 末尾恒拼「或者输入自定义答案」标记项 + 「请直接回复数字序号，或者直接输入你的答案」
     * - 群聊：同上，操作提示改为「请引用本消息并回复数字序号，或者直接输入你的答案」
     * 「或者输入自定义答案」标记项参与展示但不参与数字匹配（用户输非数字文本才走自定义）。
     */
    static formatQuestionCard(q, isGroup) {
        const lines = ['【请回答问题】'];
        const promptText = q.prompt || q.question || q.id;
        if (promptText)
            lines.push(promptText);
        if (q.detail)
            lines.push(q.detail);
        if (q.options && q.options.length > 0) {
            lines.push('选项:');
            q.options.forEach((opt, idx) => {
                const desc = opt.description ? ` (${opt.description})` : '';
                lines.push(`${idx + 1}. ${opt.label}${desc}`);
            });
        }
        lines.push('或者输入自定义答案');
        lines.push(isGroup
            ? '请引用本消息并回复数字序号，或者直接输入你的答案'
            : '请直接回复数字序号，或者直接输入你的答案');
        return lines.join('\n');
    }
    /**
     * 回复解析（用户拍板：越界数字不判定、不提示重答，直接当自定义——自定义恒在场）：
     * - 单选：文本命中选项序号（N∈[1,选项数]，纯数字串）→ selected=[label_N]；否则整体当 custom。
     * - 多选（multiSelect）：英文逗号分隔；数字段在区间内 → 各进 selected；非数字/越界段 → 拼接为 custom。
     * - 纯自定义输入框（无 options）：恒走 custom。
     */
    static parseAnswerForQuestion(q, rawText) {
        const trimmed = rawText.trim();
        const options = q.options || [];
        if (q.multiSelect) {
            const selected = [];
            const customParts = [];
            for (const part of trimmed.split(',')) {
                const seg = part.trim();
                if (!seg)
                    continue;
                if (/^\d+$/.test(seg)) {
                    const num = Number(seg);
                    if (num >= 1 && num <= options.length) {
                        selected.push(options[num - 1].label);
                        continue;
                    }
                }
                // 非数字 / 越界段 → 拼接为 custom（越界数字不判定）
                customParts.push(seg);
            }
            const answer = { id: q.id, selected };
            if (customParts.length > 0)
                answer.custom = customParts.join(',');
            return answer;
        }
        // 单选：纯数字串且命中选项区间 → selected；否则整体当 custom
        if (/^\d+$/.test(trimmed)) {
            const num = Number(trimmed);
            if (num >= 1 && num <= options.length) {
                return { id: q.id, selected: [options[num - 1].label] };
            }
        }
        return { id: q.id, selected: [], custom: trimmed };
    }
    /**
     * 处理 QQ 端用户的回复。命中当前 pending 提问则推进/收尾串行问答并返回 true；
     * 未命中（无 pending / 群聊未引用当前卡片）返回 false —— 调用方按普通消息继续流转
     * （可进唤醒/队列），绝不误吞普通消息。
     */
    handleInboundReply(peer, text, options) {
        const pending = this.pendingByPeer.get(peer);
        if (!pending) {
            return false;
        }
        // 群聊引用锚定（用户选 A 方案）：只有「引用当前题卡片那条消息」的回复才 resolve 当前题；
        // 未引用 / 引用其他消息 → 当普通消息返回 false（可进唤醒/队列），每题各自锚定自己的卡片
        if (pending.isGroup) {
            const replyId = options?.replyId;
            if (replyId === undefined || replyId === null || replyId === '') {
                return false;
            }
            if (pending.cardMessageId === null || String(pending.cardMessageId) !== String(replyId)) {
                return false;
            }
        }
        const q = pending.request.questions[pending.index];
        const answer = NapCatQuestionProvider.parseAnswerForQuestion(q, text);
        pending.answers.push(answer);
        const totalQuestions = pending.request.questions.length;
        const currentIndex = pending.index;
        if (pending.index === pending.request.questions.length - 1) {
            // 最后一道答完 → 下发“已成功回答”回执，并一次性 resolve 全部答案交回 agent（agent 感知不到多题拆分）
            void this.sendReceipt(pending.peer, '已成功回答');
            pending.resolve({ answers: pending.answers });
            return true;
        }
        // 中间题答完：下发“已收到第 x/N 题回答”回执
        void this.sendReceipt(pending.peer, `已收到第 ${currentIndex + 1}/${totalQuestions} 题回答`);
        // 串行推进下一题：不 resolve 不丢 agent，只换发下一张卡片
        pending.index += 1;
        pending.cardMessageId = null;
        void this.sendCurrentCard(pending).catch((err) => {
            // 中间某一题下发失败 → reject 整个串行，绝不永久 pending 卡死 agent (B4)
            pending.reject(new Error(`[NapCatQuestionProvider] 发送提问消息到 ${pending.peer} 失败: ${err?.message || String(err)}`));
        });
        return true;
    }
}
export function registerNapCatQuestionChannel(ctx, options) {
    const isQQSession = options.isQQSession || ((sessionId) => sessionId.startsWith('qq-'));
    const { questionProvider } = options;
    const off = ctx.on('user-questions/request', async (req, next) => {
        const sessionId = req.agent?.session?.id || req.agent?.id || req.agent?.sessionId || '';
        if (sessionId && isQQSession(sessionId)) {
            return await questionProvider.ask(req);
        }
        return next ? next() : Promise.reject(new Error('no user-questions answerer accepted the request'));
    }, { prepend: options.prepend !== false });
    options.logger?.info?.('[RegisterQuestionChannel] 已接入官方 user-questions/request waterfall 提问渠道');
    return () => {
        try {
            off?.();
        }
        catch { }
    };
}
//# sourceMappingURL=question-provider.js.map