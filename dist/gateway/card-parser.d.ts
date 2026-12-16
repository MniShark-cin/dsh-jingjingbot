/**
 * dsh-napcat-bridge: 富媒体卡片解析模块
 * 专职 XML/JSON 富媒体卡片解析、字段提取与 URL/协议规范化。
 */
export interface ExtractedCardInfo {
    text: string;
    title: string;
    link?: string;
    cover?: string;
}
export declare function unescapeXml(str: string): string;
/**
 * 归一化卡片链接与封面 URL：
 * 1. 还原转义斜杠 \/ -> /
 * 2. 补全 // 开头的协议相对路径 -> https://...
 * 3. 自动为 m.q.qq.com/xxx 或 b23.tv/xxx 等裸域名补全 https:// 协议头
 */
export declare function normalizeUrl(url?: string): string | undefined;
export declare function extractFromJsonCard(rawPayload: unknown): ExtractedCardInfo;
export declare function extractFromXmlCard(xmlContent: string): ExtractedCardInfo;
export declare function extractCardContent(data: any, type: 'json' | 'xml' | 'share' | 'lightapp'): ExtractedCardInfo;
