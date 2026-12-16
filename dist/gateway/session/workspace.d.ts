/**
 * dsh-napcat-bridge: 工作区与 CWD 解析模块
 * 负责解析 DSH 宿主环境根路径、为对端分配独立隔离的工作区目录，并注册至 DSH 工作区服务。
 */
import type { Context } from '@deepseek-ai/cordis';
export declare class SessionWorkspaceManager {
    private readonly ctx?;
    private readonly dshHome;
    constructor(ctx?: Context | undefined, dshHome?: string);
    getDshHome(): string;
    resolveCwd(_peerOrSessionId?: string): string;
    registerWorkspace(cwd: string, sessionId?: string, title?: string): Promise<void>;
}
