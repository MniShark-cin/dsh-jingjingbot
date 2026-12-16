/**
 * dsh-napcat-bridge: 工作区与 CWD 解析模块
 * 负责解析 DSH 宿主环境根路径、为对端分配独立隔离的工作区目录，并注册至 DSH 工作区服务。
 */
import * as path from 'node:path';
import * as os from 'node:os';
import { promises as fsp } from 'node:fs';
import { DEFAULT_WORKSPACE_ROOT } from '../../constants/index.js';
import { resolveDshPath } from '../../utils/path.js';
export class SessionWorkspaceManager {
    ctx;
    dshHome;
    constructor(ctx, dshHome) {
        this.ctx = ctx;
        this.dshHome = path.resolve(dshHome || process.env.DSH_HOME || path.join(os.homedir(), '.dsh'));
    }
    getDshHome() {
        return this.dshHome;
    }
    resolveCwd(_peerOrSessionId) {
        return resolveDshPath(this.dshHome, undefined, DEFAULT_WORKSPACE_ROOT);
    }
    async registerWorkspace(cwd, sessionId, title = 'NapCat') {
        const wsRegistry = this.ctx?.get?.('workspaceRegistry') || this.ctx?.workspaceRegistry;
        if (!wsRegistry || typeof wsRegistry.create !== 'function')
            return;
        try {
            const resolvedCwd = resolveDshPath(this.dshHome, cwd, DEFAULT_WORKSPACE_ROOT);
            await fsp.mkdir(resolvedCwd, { recursive: true });
            const ws = await wsRegistry.create(resolvedCwd, title);
            if (ws && sessionId && typeof ws.attachSession === 'function') {
                if (wsRegistry.sessionPaths && typeof wsRegistry.sessionPaths.set === 'function') {
                    wsRegistry.sessionPaths.set(sessionId, ws.record?.path || resolvedCwd);
                }
                await ws.attachSession(sessionId).catch(() => { });
            }
        }
        catch (err) {
            this.ctx?.logger?.('dsh-napcat-bridge')?.warn?.(`[SessionWorkspaceManager] 注册工作区 ${cwd} 失败:`, err);
        }
    }
}
//# sourceMappingURL=workspace.js.map