/**
 * dsh-napcat-bridge: Memory 存储管理器
 * 管理 .dsh/JINGJINGbot/jingjing_memory/ 下的 Session 记忆与 User Profile 纯 Markdown 文件读写。
 */
import * as fsSync from 'node:fs';
import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import { atomicWriteFile, atomicWriteFileSync } from '../utils/atomic-write.js';
import { DEFAULT_MEMORY_DIR, DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS, TRUNCATED_USER_PROFILE_NOTICE, } from '../constants/index.js';
import { resolveDshPath } from '../utils/path.js';
export class MemoryStorage {
    baseDir;
    dshHome;
    sessionCache = new Map();
    userCache = new Map();
    updateLocks = new Map();
    constructor(storageDir, dshHome) {
        this.dshHome = dshHome;
        this.baseDir = resolveDshPath(this.dshHome, storageDir, DEFAULT_MEMORY_DIR);
    }
    setBaseDir(storageDir, dshHome) {
        if (dshHome) {
            this.dshHome = dshHome;
        }
        this.baseDir = resolveDshPath(this.dshHome, storageDir, DEFAULT_MEMORY_DIR);
        this.invalidateCache();
    }
    getBaseDir() {
        return this.baseDir;
    }
    invalidateCache(key) {
        if (key) {
            this.sessionCache.delete(key);
            this.userCache.delete(key);
        }
        else {
            this.sessionCache.clear();
            this.userCache.clear();
        }
    }
    sanitizeName(name) {
        return name.replace(/[^a-zA-Z0-9_-]/g, '_');
    }
    getSessionMemoryPath(peer) {
        const sanitized = this.sanitizeName(peer);
        return path.join(this.baseDir, 'session', `${sanitized}.md`);
    }
    getUserProfilePath(qq = 'default') {
        const target = qq && qq.trim() ? qq.trim() : 'default';
        const sanitized = this.sanitizeName(target);
        return path.join(this.baseDir, 'user', `${sanitized}.md`);
    }
    // ==================== 异步读写方法 ====================
    async readSessionMemory(peer) {
        const key = peer || 'default';
        if (this.sessionCache.has(key)) {
            return this.sessionCache.get(key);
        }
        const filePath = this.getSessionMemoryPath(key);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            this.sessionCache.set(key, content);
            return content;
        }
        catch {
            this.sessionCache.set(key, '');
            return '';
        }
    }
    async writeSessionMemory(peer, content) {
        const key = peer || 'default';
        const filePath = this.getSessionMemoryPath(key);
        await atomicWriteFile(filePath, content);
        this.sessionCache.set(key, content);
    }
    /**
     * 线程安全 CAS / 原子更新 Session 记忆 (B10)
     */
    async updateSessionMemory(peer, updater) {
        const key = peer || 'default';
        const prevLock = this.updateLocks.get(key) || Promise.resolve();
        let releaseLock;
        const newLock = new Promise((resolve) => {
            releaseLock = resolve;
        });
        this.updateLocks.set(key, newLock);
        try {
            await prevLock;
            const current = await this.readSessionMemory(key);
            const updated = await updater(current);
            await this.writeSessionMemory(key, updated);
            return { success: true, content: updated };
        }
        catch (err) {
            return { success: false, content: '', error: err?.message || String(err) };
        }
        finally {
            releaseLock();
            if (this.updateLocks.get(key) === newLock) {
                this.updateLocks.delete(key);
            }
        }
    }
    async readSessionMemoryRaw(peer) {
        return this.readSessionMemory(peer);
    }
    async existsSessionMemory(peer) {
        const key = peer || 'default';
        const filePath = this.getSessionMemoryPath(key);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            return content.trim().length > 0;
        }
        catch {
            return false;
        }
    }
    async readUserProfileRaw(qq = 'default') {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        if (this.userCache.has(key)) {
            return this.userCache.get(key);
        }
        const filePath = this.getUserProfilePath(key);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            this.userCache.set(key, content);
            return content;
        }
        catch {
            return '';
        }
    }
    async existsUserProfile(qq = 'default') {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        const filePath = this.getUserProfilePath(key);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            return content.trim().length > 0;
        }
        catch {
            return false;
        }
    }
    async readUserProfile(qq = 'default') {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        if (this.userCache.has(key)) {
            return this.userCache.get(key);
        }
        const filePath = this.getUserProfilePath(key);
        try {
            const content = await fs.readFile(filePath, 'utf-8');
            if (content.trim().length > 0) {
                this.userCache.set(key, content);
                return content;
            }
        }
        catch { }
        // 若专属画像不存在且非 default，回退至 default.md
        if (key !== 'default') {
            try {
                const defaultContent = await fs.readFile(this.getUserProfilePath('default'), 'utf-8');
                return defaultContent;
            }
            catch {
                return '';
            }
        }
        return '';
    }
    async writeUserProfile(qq, content) {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        const filePath = this.getUserProfilePath(key);
        await atomicWriteFile(filePath, content);
        this.userCache.set(key, content);
        if (key === 'default') {
            this.userCache.clear();
        }
    }
    /**
     * 线程安全 CAS / 原子更新 User Profile (B10)
     */
    async updateUserProfile(qq, updater) {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        const prevLock = this.updateLocks.get(key) || Promise.resolve();
        let releaseLock;
        const newLock = new Promise((resolve) => {
            releaseLock = resolve;
        });
        this.updateLocks.set(key, newLock);
        try {
            await prevLock;
            const current = await this.readUserProfile(key);
            const updated = await updater(current);
            await this.writeUserProfile(key, updated);
            return { success: true, content: updated };
        }
        catch (err) {
            return { success: false, content: '', error: err?.message || String(err) };
        }
        finally {
            releaseLock();
            if (this.updateLocks.get(key) === newLock) {
                this.updateLocks.delete(key);
            }
        }
    }
    // ==================== 同步读写方法 (供 System Prompt 同步组装) ====================
    readSessionMemorySync(peer) {
        const key = peer || 'default';
        if (this.sessionCache.has(key)) {
            return this.sessionCache.get(key);
        }
        const filePath = this.getSessionMemoryPath(key);
        try {
            const content = fsSync.readFileSync(filePath, 'utf-8');
            this.sessionCache.set(key, content);
            return content;
        }
        catch {
            return '';
        }
    }
    writeSessionMemorySync(peer, content) {
        const key = peer || 'default';
        const filePath = this.getSessionMemoryPath(key);
        atomicWriteFileSync(filePath, content);
        this.sessionCache.set(key, content);
    }
    readUserProfileSync(qq = 'default') {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        if (this.userCache.has(key)) {
            return this.userCache.get(key);
        }
        const filePath = this.getUserProfilePath(key);
        try {
            const content = fsSync.readFileSync(filePath, 'utf-8');
            if (content.trim().length > 0) {
                this.userCache.set(key, content);
                return content;
            }
        }
        catch { }
        if (key !== 'default') {
            try {
                const defaultContent = fsSync.readFileSync(this.getUserProfilePath('default'), 'utf-8');
                return defaultContent;
            }
            catch {
                return '';
            }
        }
        return '';
    }
    writeUserProfileSync(qq, content) {
        const key = qq && qq.trim() ? qq.trim() : 'default';
        const filePath = this.getUserProfilePath(key);
        atomicWriteFileSync(filePath, content);
        this.userCache.set(key, content);
        if (key === 'default') {
            this.userCache.clear();
        }
    }
    /**
     * 单独提取 Session 规则与长程记忆快照
     */
    getSessionRulesSnapshotSync(peer) {
        const sessionMemory = this.readSessionMemorySync(peer).trim();
        if (!sessionMemory)
            return '';
        if (sessionMemory.startsWith('#')) {
            return sessionMemory;
        }
        return `### Session 记忆（${peer}）\n${sessionMemory}`;
    }
    /**
     * 单独提取用户画像快照（遵循预算控制与截断保护）
     */
    getUserProfilesSnapshotSync(peer, activeUsers = [], groupUserProfilesBudget = DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS, currentQQ) {
        const isPrivate = peer.startsWith('user_') || peer.startsWith('qq-user-');
        const userBlocks = [];
        let profileLength = 0;
        let truncated = false;
        if (isPrivate) {
            // 私聊单用户画像全量注入
            const targetQQ = activeUsers[0]?.qq || currentQQ || peer.replace(/^(user_|qq-user-)/, '').split('-')[0];
            const targetName = activeUsers[0]?.name || targetQQ;
            const profile = this.readUserProfileSync(targetQQ).trim();
            if (profile) {
                userBlocks.push(profile.startsWith('#') ? profile : `### ${targetName} (${targetQQ})\n${profile}`);
            }
        }
        else {
            // 群聊多用户：动态阶梯排序 + 快照稳定性保护
            let candidateUsers = [...activeUsers];
            const normalizedCurrentQQ = currentQQ && currentQQ !== 'default' ? currentQQ.trim() : null;
            if (normalizedCurrentQQ) {
                const currentProfile = this.readUserProfileSync(normalizedCurrentQQ).trim();
                if (currentProfile) {
                    // 模拟按自然活跃顺序装填，检查 normalizedCurrentQQ 是否能被完整/原子纳入预算
                    let naturallyIncluded = false;
                    let simLength = 0;
                    for (const u of candidateUsers) {
                        const p = this.readUserProfileSync(u.qq).trim();
                        if (!p)
                            continue;
                        const b = p.startsWith('#') ? p : `### ${u.name} (${u.qq})\n${p}`;
                        simLength += (simLength > 0 ? 2 : 0) + b.length;
                        if (u.qq === normalizedCurrentQQ) {
                            naturallyIncluded = true;
                            break;
                        }
                        if (simLength >= groupUserProfilesBudget) {
                            break;
                        }
                    }
                    if (!naturallyIncluded) {
                        // 自然顺序下会被截断挤出（或不在活跃列表中），动态将当前发言人提拔到最前面
                        const currentName = candidateUsers.find((u) => u.qq === normalizedCurrentQQ)?.name ||
                            normalizedCurrentQQ;
                        candidateUsers = [
                            { qq: normalizedCurrentQQ, name: currentName },
                            ...candidateUsers.filter((u) => u.qq !== normalizedCurrentQQ),
                        ];
                    }
                }
            }
            // 按确定的顺序装填用户画像（整块原子装填）
            for (let i = 0; i < candidateUsers.length; i++) {
                const user = candidateUsers[i];
                const profile = this.readUserProfileSync(user.qq).trim();
                if (!profile)
                    continue;
                const block = profile.startsWith('#')
                    ? profile
                    : `### ${user.name} (${user.qq})\n${profile}`;
                // 已达/超过预算时，当前及后续用户均不注入（含"放完当前块后再判断"语义）
                if (profileLength >= groupUserProfilesBudget) {
                    truncated = true;
                    break;
                }
                userBlocks.push(block);
                profileLength += (profileLength > 0 ? 2 : 0) + block.length;
                if (profileLength >= groupUserProfilesBudget) {
                    // 达到或突破预算，检查后续候选用户中是否还有未装入的有画像用户
                    for (let j = i + 1; j < candidateUsers.length; j++) {
                        if (this.readUserProfileSync(candidateUsers[j].qq).trim()) {
                            truncated = true;
                            break;
                        }
                    }
                    break;
                }
            }
        }
        const parts = [];
        if (userBlocks.length > 0) {
            parts.push(userBlocks.join('\n\n'));
        }
        if (truncated) {
            parts.push(TRUNCATED_USER_PROFILE_NOTICE);
        }
        return parts.join('\n\n').trim();
    }
    /**
     * 组装 System Prompt 动态记忆上下文快照
     * - Session 规则全量注入，永不切割；
     * - 私聊用户画像全量注入，永不切割；
     * - 群聊用户画像按总预算整块装填：放完当前画像后达到/超过预算时，
     *   后续用户不再注入，并追加截断提示。预算只统计用户画像，不包含 Session 规则。
     */
    getPromptSnapshotSync(peer, activeUsers = [], groupUserProfilesBudget = DEFAULT_GROUP_MEMORY_TOTAL_BUDGET_CHARS, currentQQ) {
        const rules = this.getSessionRulesSnapshotSync(peer);
        const profiles = this.getUserProfilesSnapshotSync(peer, activeUsers, groupUserProfilesBudget, currentQQ);
        const parts = [];
        if (rules)
            parts.push(rules);
        if (profiles)
            parts.push(profiles);
        return parts.join('\n\n').trim();
    }
}
//# sourceMappingURL=storage.js.map