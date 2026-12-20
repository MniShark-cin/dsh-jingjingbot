/**
 * dsh-jingjingbot: 人格进化 (Persona Evolution) 装配入口
 *
 * 把「关系记忆层 / 主动关心 / 群友印象 / 观点 / 情绪温度 / 自己的生活线 /
 * 纠错 / 对话导演 / 共同历史 / 鲸鲸模式」合成一条快照通道 napcat:evolution。
 *
 * 只做装配，不做业务：
 *   - service.js：状态读写与 renderContext
 *   - store.js / director.js / roles.js：纯函数与落盘
 *   - tools.js：whale_memory / whale_mode 两个工具
 */
import { createEvolutionService } from './service.js';

/** 只把这些 peer 的输出放进快照（Fail-Closed，别让 Web UI 会话吃到） */
const QQ_PEER = /^(group|user)_\d+$/;

/**
 * 创建人格进化服务并返回快照注册函数。
 * @param {{ dshHome: string, db?: any, getConfig?: (() => any) | any, logger?: any }} options
 */
export function createPersonaEvolution(options = {}) {
    const { dshHome, db, getConfig, logger } = options;
    const service = createEvolutionService({ dshHome, db, getConfig, logger });
    let disposeSnapshot = () => { };

    const getCfg = () => {
        try {
            return typeof getConfig === 'function' ? (getConfig() || {}) : (getConfig || {});
        }
        catch {
            return {};
        }
    };

    /**
     * 注册 napcat:evolution 快照通道。
     * 顺序 50：排在 life(32) / follow_ups(34) / face_summary(48) 之后，作为「此刻」收尾。
     * @param {any} snapshotManager
     * @param {{ getSpeaker?: (peer: string) => string | undefined, getMessages?: (peer: string) => any[] }} hooks
     */
    function registerSnapshot(snapshotManager, hooks = {}) {
        if (!snapshotManager || typeof snapshotManager.registerProvider !== 'function') {
            logger?.warn?.('[Evolution] 没有 SnapshotManager，人格进化快照未注册');
            return () => { };
        }
        const { getSpeaker, getMessages } = hooks;
        const unregister = snapshotManager.registerProvider({
            name: 'napcat:evolution',
            order: 50,
            qqOnly: true,
            provide: (session) => {
                try {
                    if (getCfg().evolution_enabled === false) {
                        return '';
                    }
                    const peer = session?.peer || '';
                    if (!QQ_PEER.test(peer)) {
                        return '';
                    }
                    let messages = [];
                    if (typeof getMessages === 'function') {
                        try {
                            const list = getMessages(peer);
                            if (Array.isArray(list)) {
                                messages = list;
                            }
                        }
                        catch { /* 拿不到窗口就当没有 */ }
                    }
                    let qq = session?.qq && session.qq !== 'default' ? String(session.qq) : '';
                    if (!qq && typeof getSpeaker === 'function') {
                        try {
                            qq = String(getSpeaker(peer) || '');
                        }
                        catch { /* ignore */ }
                    }
                    const isGroup = peer.startsWith('group_');
                    const text = service.renderContext({
                        peer,
                        qq,
                        isGroup,
                        messages,
                        now: Date.now(),
                    });
                    return typeof text === 'string' ? text : '';
                }
                catch (err) {
                    logger?.warn?.('[Evolution] 快照渲染失败:', err instanceof Error ? err.message : err);
                    return '';
                }
            },
        });
        disposeSnapshot = typeof unregister === 'function' ? unregister : () => { };
        return disposeSnapshot;
    }

    function dispose() {
        try {
            disposeSnapshot();
        }
        catch { /* ignore */ }
        disposeSnapshot = () => { };
        try {
            service.dispose?.();
        }
        catch { /* ignore */ }
    }

    return { service, registerSnapshot, dispose };
}
