/**
 * dsh-napcat-bridge: Token 与用量格式化工具
 */
import type { Context } from '@deepseek-ai/cordis';
import type { Session } from '@deepseek-ai/dsh-session';
import type { SessionManager } from '../../gateway/session.js';
/**
 * 格式化 Token 数量为紧凑字符串（对齐 WebUI formatTokens：<1k 直接显示，<1M 显示 XXK，>=1M 显示 XXM）
 */
export declare function formatTokens(value: number): string;
/**
 * 获取当前会话上下文用量简报（方案 B：~3.2K / 128K (2%) 或 ~3.2K）
 */
export declare function getContextUsageBrief(ctx: Context, session: Session, sessionManager?: SessionManager): Promise<string>;
