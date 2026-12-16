/**
 * dsh-napcat-bridge: send_file 文件源归一化与 WSL→Windows 路径翻译 (IS-S1/IS-S2/IS-S4)
 *
 * 部署拓扑（docs/桌面 Dshnapcat-部署备忘.md）：NapCat 跑在 Windows 宿主机，DSH 在 WSL（同一物理机，
 * /mnt/<drive> 即 <drive>:）。NapCat 解析 data.file 失败为跨文件系统部署的实锤坑（NapCat issue #198）。
 * 本模块负责把 agent 提交的四种文件源形态统一归一化：
 *   1. 本地绝对路径     /mnt/c/... → 校验存在后翻译为 file:///C:/... 交付；
 *   2. file:// URI     file:///mnt/c/... → file:///C:/...；file:///C:/... 原样；
 *   3. URL             http(s):// 直传（NapCat 侧需能访问外网）；
 *   4. Base64          base64:// 直传；data:...;base64, 归一为 base64://。
 * 无法翻译的 WSL 内部路径（/home/...、/tmp/...）直接返回清晰错误（成功:false），绝不假成功。
 */
export type SendFileSourceKind = 'local' | 'file-uri' | 'url' | 'base64' | 'windows-path';
export interface NormalizedSendFileSource {
    kind: SendFileSourceKind;
    /** 归一化后交付给 NapCat data.file 的值 */
    value: string;
    /** WSL 侧存在性校验路径（仅当该路径可可靠校验时提供，如 /mnt/c 已挂载） */
    localCheckPath?: string;
    /** 该值 NapCat(Windows) 侧是否可访问 */
    napcatAccessible: boolean;
}
export type ClassifyResult = {
    source: NormalizedSendFileSource;
} | {
    error: string;
};
/**
 * IS-S2: 文件类型判定 —— file_type 参数强制生效；未显式指定时按路径/URL 扩展名自动推导
 * （URL 带 query/hash 时先剥离 query/hash 再取扩展名）。
 */
export declare function detectSendFileType(fileType: 'image' | 'file' | undefined, sourceValue: string): 'image' | 'file';
/** WSL 路径 /mnt/<drive>/... → Windows file:///<DRIVE>:/... （无法翻译返回 null） */
export declare function wslPathToWindowsFileUri(wslPath: string): string | null;
/** Windows 路径 C:\... / C:/... → WSL 路径 /mnt/<drive>/... （无法映射返回 null） */
export declare function windowsPathToWsl(windowsPath: string): string | null;
/**
 * IS-S1: 文件源归一化 —— 本地路径 / file:// URI / URL / Base64 四种形态 +
 * WSL→Windows 路径翻译层。纯函数（含少量挂载探测），sendFile 外部再做存在性校验。
 */
export declare function classifySendFileSource(input: string): ClassifyResult;
