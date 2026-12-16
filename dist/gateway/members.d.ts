/**
 * dsh-napcat-bridge: 群成员昵称解析器 (EN-001)
 *
 * NapCat 的 at 消息段 data 只有 qq（QQ 号），不含昵称（issue EN-001 已核实事实）；
 * 被@者的昵称需调 OneBot 11 get_group_member_info({group_id, user_id}) 获取
 * （返回 nickname + card，展示统一 card 优先）。发送者昵称在 sender 字段可直接取。
 *
 * 为避免一条含多个 at 段的消息触发多次 API 调用，提供 per-(group,user) 缓存 + TTL
 * （默认 5 分钟）；单次 API 失败返回 undefined（调用方回退裸 QQ 号），不缓存失败、不上抛。
 */
import type { OneBotActionResponse } from '../types/index.js';
export interface GroupMemberInfoData {
    nickname?: string;
    card?: string;
    [key: string]: unknown;
}
export interface GroupMemberGateway {
    getGroupMemberInfo(groupId: number | string, userId: number | string): Promise<OneBotActionResponse<GroupMemberInfoData>>;
}
export interface MemberNicknameResolver {
    resolve(groupId: number | string, qq: string): Promise<string | undefined>;
}
export declare class CachedGroupMemberResolver implements MemberNicknameResolver {
    private readonly gateway;
    private readonly ttlMs;
    private cache;
    constructor(gateway: GroupMemberGateway, ttlMs?: number);
    resolve(groupId: number | string, qq: string): Promise<string | undefined>;
    /** 清空全部缓存（测试/昵称更新时可用） */
    clear(): void;
}
/** 便捷工厂 */
export declare function createMemberNicknameResolver(gateway: GroupMemberGateway, ttlMs?: number): MemberNicknameResolver;
