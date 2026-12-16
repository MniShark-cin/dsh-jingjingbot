/**
 * dsh-napcat-bridge: 会话持久化与物理磁盘有效性探查模块
 * 负责与 SQLite 数据库同步会话状态，并双向校验磁盘物理会话日志存活性。
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { encodeSegment } from '../../utils/path.js';
export class SessionPersistenceManager {
    db;
    ctx;
    workspace;
    constructor(db, ctx, workspace) {
        this.db = db;
        this.ctx = ctx;
        this.workspace = workspace;
    }
    getPluginConfig(key) {
        return this.db?.getPluginConfig?.(key);
    }
    setPluginConfig(key, value) {
        this.db?.setPluginConfig?.(key, value);
    }
    getAllSessionStates() {
        return this.db?.getAllSessionStates?.() || [];
    }
    getSessionState(peer) {
        return this.db?.getSessionState?.(peer);
    }
    saveSessionState(state) {
        this.db?.saveSessionState?.(state);
    }
    /**
     * 判断指定 SessionId 是否已被 DSH Web UI / workspaceRegistry 归档
     */
    isSessionArchived(sessionId) {
        const wsRegistry = this.ctx?.get?.('workspaceRegistry') || this.ctx?.workspaceRegistry;
        if (wsRegistry?.archivedSessionIds && Array.isArray(wsRegistry.archivedSessionIds)) {
            return wsRegistry.archivedSessionIds.includes(sessionId);
        }
        return false;
    }
    /**
     * 检查指定 Session 是否有效存在于物理磁盘上（以真实日志文件为准，严禁以内存对象伪造物理存在）
     */
    isSessionPhysicallyPresent(sessionId) {
        const sessionFileCandidates = [
            'session.v4.jsonl',
            'session.v4.jsonl.zstd',
            'session.v3.jsonl',
            'session.v3.jsonl.zstd',
            'session.v2.jsonl',
            'session.v2.jsonl.zstd',
            'session.jsonl',
            'session.jsonl.zstd',
        ];
        const persistence = this.ctx?.get?.('sessionPersistence') || this.ctx?.sessionPersistence;
        if (persistence && typeof persistence.locate === 'function') {
            try {
                const cwd = this.workspace?.resolveCwd() || '';
                const loc = persistence.locate({ id: sessionId, cwd });
                if (loc?.path && fs.existsSync(loc.path)) {
                    const st = fs.statSync(loc.path);
                    if (!st.isDirectory()) {
                        return true;
                    }
                    const files = fs.readdirSync(loc.path);
                    if (sessionFileCandidates.some((fn) => files.includes(fn))) {
                        return true;
                    }
                }
            }
            catch { }
        }
        const defaultHome = path.join(os.homedir(), '.dsh');
        const dshHome = this.workspace?.getDshHome() || defaultHome;
        const encodedId = encodeSegment(sessionId);
        const checkRoots = [
            path.join(dshHome, 'sessions'),
            ...(dshHome !== defaultHome ? [] : [path.join(os.homedir(), '.dsh', 'sessions')]),
        ];
        for (const baseSessionsDir of checkRoots) {
            if (fs.existsSync(baseSessionsDir)) {
                try {
                    const dirs = fs.readdirSync(baseSessionsDir);
                    for (const d of dirs) {
                        const candidates = [
                            path.join(baseSessionsDir, d, encodedId),
                            ...(encodedId !== sessionId ? [path.join(baseSessionsDir, d, sessionId)] : []),
                        ];
                        for (const candidate of candidates) {
                            if (fs.existsSync(candidate)) {
                                try {
                                    const st = fs.statSync(candidate);
                                    if (st.isDirectory()) {
                                        const files = fs.readdirSync(candidate);
                                        const hasLog = sessionFileCandidates.some((fn) => files.includes(fn));
                                        if (hasLog)
                                            return true;
                                    }
                                    else if (st.isFile()) {
                                        return true;
                                    }
                                }
                                catch { }
                            }
                        }
                    }
                }
                catch { }
            }
        }
        return false;
    }
    /**
     * 异步精确检查物理会话状态（利用 DSH 0.2.x sessionPersistence.stat API）
     */
    async isSessionPhysicallyPresentAsync(sessionId) {
        const persistence = this.ctx?.get?.('sessionPersistence') || this.ctx?.sessionPersistence;
        if (persistence && typeof persistence.stat === 'function') {
            try {
                const snapshot = await persistence.stat(sessionId);
                if (snapshot !== undefined) {
                    return true;
                }
            }
            catch { }
        }
        return this.isSessionPhysicallyPresent(sessionId);
    }
}
//# sourceMappingURL=persistence.js.map