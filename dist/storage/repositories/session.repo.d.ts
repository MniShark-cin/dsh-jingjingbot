/**
 * dsh-napcat-bridge: 会话状态与模型路由偏好持久化仓库 (session_states)
 */
export interface SessionStateRecord {
    peer: string;
    current_session_id: string;
    cleared_round: number;
    cleared_version: number;
    updated_at: number;
    model_provider?: string;
    model_name?: string;
    model_reasoning_effort?: string;
}
export declare class SessionRepository {
    private getDb;
    constructor(getDb: () => any);
    saveSessionState(state: SessionStateRecord): void;
    getSessionState(peer: string): SessionStateRecord | null;
    getAllSessionStates(): SessionStateRecord[];
}
