/**
 * dsh-napcat-bridge: 交互式提问 Provider 模块
 * 接入 DSH UserQuestionService / user-questions waterfall。
 * 负责卡片分发、选项解析、串行多题推进与群聊引用锚定。
 */
import type { AskUserQuestionRequest, AskUserQuestionAnswer, AskUserQuestionItem } from '@deepseek-ai/dsh-user-questions';
import type { NapCatGatewayServer } from '../gateway/server.js';
import type { SessionManager } from '../gateway/session.js';
import type { SerialSender } from '../types/index.js';
export interface QuestionProviderOptions {
    gateway?: NapCatGatewayServer;
    sessionManager?: SessionManager;
    /** 共享 per-peer 串行发送器 (Spec §7.3)：提问与正文/审批同队列，保证同 peer 内发送顺序 */
    sender?: SerialSender;
    /** 提问超时时间 (ms)，默认 300_000ms (5 分钟) */
    timeoutMs?: number;
    logger?: {
        info?: (...args: any[]) => void;
        warn?: (...args: any[]) => void;
        error?: (...args: any[]) => void;
        debug?: (...args: any[]) => void;
    };
}
/**
 * 接入 DSH UserQuestionService 的 NapCat 提问 Provider
 *
 * 串行多题问答状态机（用户拍板）：
 * - agent 一次传 N 道题 → 只渲染第 1 题卡片发给用户，挂起等该题答案；
 * - 用户答完当前题 → 不 resolve 不丢 agent，缓存该题 answer 并立即渲染下一题；
 * - 逐题推进，最后一道答完 → 一次性 resolve({ answers: [题1…题N] }) 交回 agent；
 * - 全程 agent 只等待一次；abort signal 任一节点生效 → 清理 pending + reject。
 */
export declare class NapCatQuestionProvider {
    private readonly options?;
    private pendingByPeer;
    constructor(options?: QuestionProviderOptions | undefined);
    ask(request: AskUserQuestionRequest): Promise<AskUserQuestionAnswer>;
    /**
     * 下发当前题的卡片（每次只发一道题），并缓存该卡片的 QQ message_id（群聊引用锚定用）。
     * 群聊必须拿到 message_id 才能建立引用锚定，拿不到即视为下发失败（宁可 reject 不静默挂起）。
     */
    private sendCurrentCard;
    private sendReceipt;
    /**
     * 卡片分场景展示（2 档，恒带自定义）：
     * - 私聊：... + 末尾恒拼「或者输入自定义答案」标记项 + 「请直接回复数字序号，或者直接输入你的答案」
     * - 群聊：同上，操作提示改为「请引用本消息并回复数字序号，或者直接输入你的答案」
     * 「或者输入自定义答案」标记项参与展示但不参与数字匹配（用户输非数字文本才走自定义）。
     */
    static formatQuestionCard(q: AskUserQuestionItem, isGroup: boolean): string;
    /**
     * 回复解析（用户拍板：越界数字不判定、不提示重答，直接当自定义——自定义恒在场）：
     * - 单选：文本命中选项序号（N∈[1,选项数]，纯数字串）→ selected=[label_N]；否则整体当 custom。
     * - 多选（multiSelect）：英文逗号分隔；数字段在区间内 → 各进 selected；非数字/越界段 → 拼接为 custom。
     * - 纯自定义输入框（无 options）：恒走 custom。
     */
    static parseAnswerForQuestion(q: AskUserQuestionItem, rawText: string): AskUserQuestionAnswer['answers'][number];
    /**
     * 处理 QQ 端用户的回复。命中当前 pending 提问则推进/收尾串行问答并返回 true；
     * 未命中（无 pending / 群聊未引用当前卡片）返回 false —— 调用方按普通消息继续流转
     * （可进唤醒/队列），绝不误吞普通消息。
     */
    handleInboundReply(peer: string, text: string, options?: {
        replyId?: number | string | null;
    }): boolean;
}
/**
 * 接入 DSH 0.2.x 官方 user-questions/request waterfall 提问渠道：
 * - 多 Answerer 官方原生级联支持；
 * - 若为 QQ 会话，由 NapCatQuestionProvider 处理并返回；
 * - 非 QQ 会话，调用 next() 委托给宿主 Web UI 或后续 provider，实现零冲突平滑共存。
 */
export interface RegisterQuestionChannelOptions {
    /** QQ 渠道提问 Provider */
    questionProvider: NapCatQuestionProvider;
    /** 判断 session id 是否属于 QQ 会话（缺省按 qq- 前缀） */
    isQQSession?: (sessionId: string) => boolean;
    logger?: QuestionProviderOptions['logger'];
}
export declare function registerNapCatQuestionChannel(ctx: {
    on(event: string, handler: (...args: any[]) => void, options?: any): any;
}, options: RegisterQuestionChannelOptions & {
    prepend?: boolean;
}): () => void;
