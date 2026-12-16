/**
 * dsh-napcat-bridge: 敏感工具管理员白名单二元审批模块
 * 接入 Cordis approval/request waterfall。
 * 负责管理员鉴权、超时Fail-Closed、顶替收敛与 y/n 回复处理。
 */
import type { NapCatGatewayServer } from '../gateway/server.js';
import type { SessionManager } from '../gateway/session.js';
import type { SerialSender } from '../types/index.js';
export type ApprovalOutcome = 'allowed-once' | 'rejected' | 'cancelled' | 'unavailable';
export interface ApprovalRequestPayload {
    peer: string;
    toolName: string;
    callId?: string;
    reason?: string;
    /** 本轮唤醒者 QQ 号（群聊必填；私聊以 peer 中的 QQ 为准） */
    applicantId?: string;
    signal?: AbortSignal;
}
export interface ApprovalResponderOptions {
    gateway?: NapCatGatewayServer;
    sessionManager?: SessionManager;
    /** 共享 per-peer 串行发送器 (Spec §7.3)：审批与正文/提问同队列，保证同 peer 内发送顺序 */
    sender?: SerialSender;
    /** 审批超时时间 (ms)，默认 300_000ms (5 分钟) */
    timeoutMs?: number;
    /** 管理员 QQ 白名单列表（群聊放行鉴权） */
    admins?: string[];
    logger?: {
        info?: (...args: any[]) => void;
        warn?: (...args: any[]) => void;
        error?: (...args: any[]) => void;
        debug?: (...args: any[]) => void;
    };
}
/**
 * 接入 Cordis approval/request waterfall 的 NapCat 审批响应器
 */
export declare class NapCatApprovalResponder {
    private readonly options?;
    private pendingByPeer;
    constructor(options?: ApprovalResponderOptions | undefined);
    handleApprovalRequest(req: ApprovalRequestPayload): Promise<ApprovalOutcome>;
    /**
     * 解析本次审批申请的发起人 QQ 号：
     * - 私聊 peer 形如 user_<QQ>，直接以 peer 为准（最可靠）；
     * - 群聊 peer 形如 group_<群号>，取最近一次真实唤醒的发起人 applicantId（由 index.ts 注入）；
     * - 系统触发（定时任务 / 主动冒泡 / 内部 Agent）不携带真实唤醒者，一律返回 null，
     *   由调用方按 Fail-Closed 直接拒绝。
     */
    private resolveApplicantId;
    /**
     * 处理 QQ 端用户的审批决策 (y/n)
     */
    handleInboundReply(peer: string, text: string, options?: {
        userId?: string | number;
        replyId?: string | number;
    }): boolean;
}
