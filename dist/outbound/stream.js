/**
 * dsh-napcat-bridge: 出站事件流处理模块
 * 从 session/event 中精准提取 assistant/message 中的 TextBlock，
 * 坚决过滤 reasoning、tool-call、tool-result 等中间过程，
 * 并通过串行队列有序向 NapCat 下发纯文本排版消息。
 */
import { PerPeerSerialSender } from './queue.js';
/**
 * 从模型输出的 ContentBlock 数组中提取正式回复 TextBlock，
 * 坚决过滤思考过程 (reasoning)、工具调用 (tool-call)、工具结果 (tool-result) 等非正文块。
 */
export function filterAndExtractOutboundBlocks(blocks) {
    if (!Array.isArray(blocks)) {
        return [];
    }
    const results = [];
    for (const block of blocks) {
        if (!block)
            continue;
        if (block.type === 'text' && typeof block.text === 'string') {
            const text = block.text;
            if (text.length > 0) {
                results.push({
                    type: 'text',
                    text,
                });
            }
        }
    }
    return results;
}
export class OutboundStreamBridge {
    options;
    sender;
    // 保底/活跃入站上下文映射 (peer -> InboundReplyContextInput)
    inboundContexts = new Map();
    unlisten = null;
    constructor(_ctx, options) {
        this.options = options;
        this.sender = new PerPeerSerialSender();
        if (typeof this.options.sessionManager?.setOutboundBridge === 'function') {
            this.options.sessionManager.setOutboundBridge(this);
        }
    }
    /**
     * 获取底层串行发送器
     */
    getSender() {
        return this.sender;
    }
    /**
     * 获取某 peer 当前正在执行的活跃轮次号（未在运行则为 undefined）
     */
    getActiveTurn(_peer) {
        return undefined;
    }
    /**
     * 记录某 peer 最近一次唤醒的入站消息上下文
     */
    trackInboundContext(peer, context) {
        if (!peer || !context)
            return;
        this.inboundContexts.set(peer, context);
    }
    /**
     * 登记一条待触发轮次的 UserMessage 上下文
     */
    trackPendingMessage(_messageId, peer, context) {
        if (!peer || !context)
            return;
        this.inboundContexts.set(peer, context);
    }
    /**
     * 动态刷新指定 peer 当前正在活跃轮次的回复上下文
     */
    updateActiveTurnContext(peer, context) {
        if (!peer || !context)
            return;
        if (context.is_synthetic || context.synthetic) {
            return;
        }
        this.inboundContexts.set(peer, context);
    }
    /**
     * 获取指定 peer 当前活跃回合的回复上下文锚点
     */
    getActiveTurnContext(peer) {
        if (!peer)
            return undefined;
        const normalized = typeof this.options.sessionManager?.sessionIdToPeer === 'function'
            ? this.options.sessionManager.sessionIdToPeer(peer)
            : peer;
        return this.inboundContexts.get(peer) ?? this.inboundContexts.get(normalized);
    }
    /**
     * 兼容方法：获取 peer 的回复上下文 (等同于 getActiveTurnContext)
     */
    getInboundContext(peer) {
        return this.getActiveTurnContext(peer);
    }
    /**
     * 启动出站事件流监听
     * 贯彻用户侧静默原则与 send_qq_message 唯一通道规范：
     * 不监听 session/event 进行文本自动直发，系统仅通过工具显式出站。
     */
    start() {
        return () => { };
    }
    /**
     * 处理单条 session/event
     * 贯彻“用户侧静默原则”与“send_qq_message 唯一通道原则”：
     * 不监听 assistant/message 直发出站，也不在 turn/end 兜底发信，保持绝对静默。
     */
    async handleSessionEvent(_session, _event) {
        return;
    }
    /**
     * 销毁桥接器并注销监听
     */
    dispose() {
        if (this.unlisten) {
            this.unlisten();
        }
        this.sender.clear();
        this.inboundContexts.clear();
    }
}
//# sourceMappingURL=stream.js.map