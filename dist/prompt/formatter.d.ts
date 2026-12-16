/**
 * dsh-napcat-bridge: 统一提示词与上下文格式化模块 (PromptFormatter)
 * 集中管理所有注入到 SystemPrompt 动态段的排版契约与 Markdown 规范。
 * 强制顶层采用统一的二级标题 `## <中文模块名> (<English Subtitle>)`，
 * 消除各业务各自拼接、格式碎片化与层级漂移。
 */
import type { FaceRecord } from '../types/index.js';
export interface PromptSectionOptions {
    title: string;
    subtitle?: string;
    description?: string;
    content: string;
}
/**
 * 基础 Section 格式化原语
 */
export declare function formatPromptSection(options: PromptSectionOptions): string;
/**
 * 格式化表情包全量上下文注入 (带情绪分组与详细标签、ID)
 */
export declare function formatFaceLibraryContext(faces: FaceRecord[], totalCount?: number): string;
/**
 * 格式化人格设定 (Persona)
 */
export declare function formatPersonaContext(persona: string): string;
/**
 * 格式化行为准则 (Behavior Guidelines)
 */
export declare function formatBehaviorContext(behavior: string): string;
/**
 * 格式化社群黑话知识库 (Slang & Memes)
 */
export declare function formatSlangContext(slangContent: string): string;
/**
 * 格式化会话规则与约定 (Session Rules & Conventions)
 */
export declare function formatSessionRulesContext(rulesContent: string): string;
/**
 * 格式化用户画像与群成员 (User Profiles & Members)
 */
export declare function formatUserProfilesContext(profilesContent: string): string;
/**
 * 格式化会话规则与用户画像 (Memory & Profiles)
 */
export declare function formatMemoryContext(memoryContent: string): string;
