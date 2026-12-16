/**
 * dsh-napcat-bridge: SQLite 消息存储模块 (Facade 门面)
 * 管理数据库生命周期并将具体的领域操作委托给专职 Repository
 */
import Database from 'better-sqlite3';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { DEFAULT_FACE_STORE_MAX } from '../constants/index.js';
import { initDatabaseSchema } from './schema.js';
import { KvRepository, SessionRepository, TaskRepository, SlangRepository, FaceRepository, MessageRepository, } from './repositories/index.js';
export { formatDateTime, parseTimeValue } from './time-parser.js';
export class MessageDatabase {
    dbPath;
    db = null;
    kvRepo;
    sessionRepo;
    taskRepo;
    slangRepo;
    faceRepo;
    messageRepo;
    constructor(dbPath) {
        this.dbPath = path.resolve(dbPath);
        const getDb = () => this.ensureDb();
        this.kvRepo = new KvRepository(getDb);
        this.sessionRepo = new SessionRepository(getDb);
        this.taskRepo = new TaskRepository(getDb);
        this.slangRepo = new SlangRepository(getDb);
        this.faceRepo = new FaceRepository(getDb);
        this.messageRepo = new MessageRepository(getDb, (id, opts) => this.faceRepo.getFaceById(id, opts));
    }
    init() {
        const dir = path.dirname(this.dbPath);
        if (dir && dir !== '.' && !fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        this.db = new Database(this.dbPath);
        this.db.pragma('journal_mode = WAL');
        initDatabaseSchema(this.db, this.kvRepo);
    }
    ensureDb() {
        if (!this.db) {
            this.init();
        }
        return this.db;
    }
    // ==================== 消息持久化与多维查询 ====================
    saveMessage(record) {
        this.messageRepo.saveMessage(record);
    }
    hasMessage(msgId) {
        return this.messageRepo.hasMessage(msgId);
    }
    getLatestMessageTime(peer) {
        return this.messageRepo.getLatestMessageTime(peer);
    }
    saveMessageIfNotExists(record) {
        return this.messageRepo.saveMessageIfNotExists(record);
    }
    readHistory(peer, params = {}) {
        return this.messageRepo.readHistory(peer, params);
    }
    listGroupFiles(peer, params = {}) {
        return this.messageRepo.listGroupFiles(peer, params);
    }
    findGroupFileSibling(peer, fileName, time, size) {
        return this.messageRepo.findGroupFileSibling(peer, fileName, time, size);
    }
    getActiveUsers(peer, days = 7, limit = 20) {
        return this.messageRepo.getActiveUsers(peer, days, limit);
    }
    hasNewImageMessages(peer, sinceMsgId = 0) {
        return this.messageRepo.hasNewImageMessages(peer, sinceMsgId);
    }
    getLatestMsgId(peer) {
        return this.messageRepo.getLatestMsgId(peer);
    }
    markRecalled(msgId) {
        this.messageRepo.markRecalled(msgId);
    }
    getMessage(msgId) {
        return this.messageRepo.getMessage(msgId);
    }
    getByFileId(fileId) {
        return this.messageRepo.getByFileId(fileId);
    }
    getByFingerprint(fingerprint) {
        return this.messageRepo.getByFingerprint(fingerprint);
    }
    updateLocalPath(msgId, localPath, fingerprint) {
        this.messageRepo.updateLocalPath(msgId, localPath, fingerprint);
    }
    updateMessageMedia(msgId, patch) {
        this.messageRepo.updateMessageMedia(msgId, patch);
    }
    updateLocalPathByFileId(fileId, localPath, fingerprint) {
        this.messageRepo.updateLocalPathByFileId(fileId, localPath, fingerprint);
    }
    clearLocalPath(localPath) {
        this.messageRepo.clearLocalPath(localPath);
    }
    // ==================== 会话状态管理 ====================
    saveSessionState(state) {
        this.sessionRepo.saveSessionState(state);
    }
    getSessionState(peer) {
        return this.sessionRepo.getSessionState(peer);
    }
    getAllSessionStates() {
        return this.sessionRepo.getAllSessionStates();
    }
    // ==================== 插件键值配置 ====================
    getPluginConfig(key) {
        return this.kvRepo.getPluginConfig(key);
    }
    setPluginConfig(key, value) {
        this.kvRepo.setPluginConfig(key, value);
    }
    // ==================== 表情包资产库管理 ====================
    insertFace(record, options) {
        return this.faceRepo.insertFace(record, options);
    }
    getFaceById(id, options) {
        return this.faceRepo.getFaceById(id, options);
    }
    getFaceByMd5(md5, options) {
        return this.faceRepo.getFaceByMd5(md5, options);
    }
    getFaceMoodSummary(limitMoods = 8) {
        return this.faceRepo.getFaceMoodSummary(limitMoods);
    }
    getActiveFacesForContext(limit = DEFAULT_FACE_STORE_MAX) {
        return this.faceRepo.getActiveFacesForContext(limit);
    }
    queryFaces(options = {}) {
        return this.faceRepo.queryFaces(options);
    }
    updateFace(id, updates) {
        return this.faceRepo.updateFace(id, updates);
    }
    updateFaceFilePath(id, filePath) {
        this.faceRepo.updateFaceFilePath(id, filePath);
    }
    deleteFace(id) {
        return this.faceRepo.deleteFace(id);
    }
    restoreFace(id) {
        return this.faceRepo.restoreFace(id);
    }
    purgeExpiredFaces(graceDays = 7) {
        return this.faceRepo.purgeExpiredFaces(graceDays);
    }
    recordFaceUsage(id) {
        this.faceRepo.recordFaceUsage(id);
    }
    // ==================== 定时任务管理 ====================
    createScheduledTask(task) {
        this.taskRepo.createScheduledTask(task);
    }
    getScheduledTask(id) {
        return this.taskRepo.getScheduledTask(id);
    }
    listScheduledTasks(peer, status) {
        return this.taskRepo.listScheduledTasks(peer, status);
    }
    updateScheduledTask(id, updates) {
        return this.taskRepo.updateScheduledTask(id, updates);
    }
    cancelScheduledTask(id) {
        return this.taskRepo.cancelScheduledTask(id);
    }
    completeScheduledTask(id, nextRunAt) {
        return this.taskRepo.completeScheduledTask(id, nextRunAt);
    }
    getPendingScheduledTasks(thresholdTime = Date.now()) {
        return this.taskRepo.getPendingScheduledTasks(thresholdTime);
    }
    // ==================== 社群黑话词典 ====================
    getSlangEntry(term, incrementQueryCount = false) {
        return this.slangRepo.getSlangEntry(term, incrementQueryCount);
    }
    insertSlangEntry(entry) {
        return this.slangRepo.insertSlangEntry(entry);
    }
    updateSlangEntry(term, updates) {
        return this.slangRepo.updateSlangEntry(term, updates);
    }
    deleteSlangEntry(term) {
        return this.slangRepo.deleteSlangEntry(term);
    }
    querySlangEntries(options = {}) {
        return this.slangRepo.querySlangEntries(options);
    }
    getAllSlangEntriesForContext() {
        return this.slangRepo.getAllSlangEntriesForContext();
    }
    getSlangCount() {
        return this.slangRepo.getSlangCount();
    }
    evictSlangEntryLru() {
        return this.slangRepo.evictSlangEntryLru();
    }
    close() {
        if (this.db) {
            this.db.close();
            this.db = null;
        }
    }
}
//# sourceMappingURL=database.js.map