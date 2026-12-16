/**
 * 将相对路径或带 .dsh 前缀的路径规范化为基于 dshHome 的绝对路径。
 * 若传入绝对路径，则直接返回绝对路径。
 */
export declare function resolveDshPath(dshHome?: string, targetPath?: string, defaultRelative?: string): string;
/**
 * 将字符串转义为安全的文件路径段（对齐 DSH 0.2.x session-persistence-jsonl 的 encodeSegment 规范）
 */
export declare function encodeSegment(raw: string): string;
