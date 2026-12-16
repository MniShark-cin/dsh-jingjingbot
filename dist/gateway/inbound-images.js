/**
 * dsh-jingjingbot: 入站图片直投（视觉）
 *
 * 群里别人发的图，原来只渲染成 `[图片:C:\...jpg]` 一行文字——她只能看见一个路径，
 * 根本不知道图里是什么，只能装作没看见或问「你发的是啥」。
 *
 * 这里把本轮消息里出现的本地图片存进 DSH 的附件库，再把 durable 引用作为 image
 * 内容块和文字一起投给模型（DSH 的 image 块只认 `{ type: 'image', attachment }`，
 * 裸 base64 的 `{ type: 'image', mimeType, data }` 会让请求构建崩在
 * `block.attachment.attachmentId`，而且图留在历史里之后每轮都崩）。
 *
 * 约束（宁可不给，也不能把唤醒搞坏）：
 * - 只有模型明确声明支持 image 输入才投（`llm.resolveModelInfo().inputModalities`）；
 * - 只认 png/jpeg/gif/webp 四种位图，按魔数判定，不信扩展名；
 * - 单张超过 `vision_max_image_mb` 跳过，一次最多 `vision_max_images` 张；
 * - 文件不存在 / 读失败 / 任何异常 → 该张跳过，绝不抛到唤醒链路里。
 */
export const IMAGE_MIME_BY_MAGIC = [
    { mime: 'image/png', test: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
    { mime: 'image/jpeg', test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { mime: 'image/gif', test: (b) => b.length > 6 && b.toString('ascii', 0, 4) === 'GIF8' },
    { mime: 'image/webp', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
];
/** 按文件头判定位图 MIME；不支持或认不出返回 undefined。 */
export function detectImageMime(buffer) {
    if (!buffer || buffer.length < 12)
        return undefined;
    for (const entry of IMAGE_MIME_BY_MAGIC) {
        try {
            if (entry.test(buffer))
                return entry.mime;
        }
        catch { }
    }
    return undefined;
}
/** 是否是本地绝对路径（入站媒体落盘后是 OS 路径；远端 URL/file_id 不算）。 */
export function isLocalPath(value) {
    if (typeof value !== 'string' || value.trim() === '')
        return false;
    const v = value.trim();
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v) || v.startsWith('file:'))
        return false;
    return /^[a-zA-Z]:[\\/]/.test(v) || v.startsWith('\\\\') || v.startsWith('/');
}
/**
 * 从渲染后的提示词文本里捞出所有图片路径（`[图片:<path>]`，含历史/引用里的）。
 * 表情包占位符（命中表情库的）不捞——她本来就知道那是什么。
 */
export function extractImagePaths(text) {
    const out = [];
    if (typeof text !== 'string' || text === '')
        return out;
    const re = /\[图片:([^\]\r\n]+)\]/g;
    let match;
    while ((match = re.exec(text)) !== null) {
        const raw = match[1].trim();
        if (isLocalPath(raw))
            out.push(raw);
    }
    return out;
}
/** 合并多来源路径：去重、保序（越靠后越新，最终由调用方取尾部若干张）。 */
export function mergeImagePaths(paths) {
    const seen = new Set();
    const out = [];
    for (const p of paths) {
        if (!isLocalPath(p))
            continue;
        const key = process.platform === 'win32' ? p.toLowerCase() : p;
        if (seen.has(key))
            continue;
        seen.add(key);
        out.push(p);
    }
    return out;
}
const capabilityCache = new Map();
const CAPABILITY_TTL_MS = 10 * 60 * 1000;
/**
 * 模型是否声明支持图片输入。`resolveModelInfo` 走 DSH LLM 服务，结果按路由缓存 10 分钟。
 * 任何异常都当成「不支持」——宁可不投图，也不能让唤醒流程炸掉。
 */
export async function supportsImageInput(ctx, provider, model, options = {}) {
    if (!provider || !model)
        return false;
    const getter = options.serviceGetter;
    const llm = typeof getter === 'function' ? getter(ctx, 'llm') : ctx?.get?.('llm');
    if (!llm || typeof llm.resolveModelInfo !== 'function')
        return false;
    const key = `${provider}/${model}`;
    const cached = capabilityCache.get(key);
    const now = Date.now();
    if (cached && now - cached.at < CAPABILITY_TTL_MS)
        return cached.supported;
    let supported = false;
    try {
        const info = await llm.resolveModelInfo(provider, model);
        supported = Array.isArray(info?.inputModalities) && info.inputModalities.includes('image');
    }
    catch {
        supported = false;
    }
    capabilityCache.set(key, { at: now, supported });
    return supported;
}
export function clearImageCapabilityCache() {
    capabilityCache.clear();
}
/**
 * 把图片路径读成 DSH user message 的 image 内容块。
 *
 * @param ctx 插件根 Context（取 llm 服务判能力）
 * @param paths 候选本地路径（会被去重）
 * @param options.provider/.model 当前 live Agent 的路由
 * @param options.maxImages 最多几张（默认 3，取最新的若干张）
 * @param options.maxBytes 单张上限字节（默认 4MB）
 * @param options.serviceGetter 可选，注入取服务的方式（自测用）
 * @param options.fileReader 可选，注入读文件实现（自测用）
 * @returns image 内容块数组；任何失败返回空数组
 */
export async function buildImageParts(ctx, paths, options = {}) {
    const maxImages = Number.isFinite(options.maxImages) && options.maxImages > 0 ? Math.floor(options.maxImages) : 3;
    const maxBytes = Number.isFinite(options.maxBytes) && options.maxBytes > 0 ? options.maxBytes : 4 * 1024 * 1024;
    const merged = mergeImagePaths(Array.isArray(paths) ? paths : []);
    if (merged.length === 0)
        return [];
    // 2026-12-14 起必须走附件库：DSH 的 image 块只认 durable 引用，
    // 没有附件服务就宁可不投图（裸 base64 投进去会让整个会话每轮崩）。
    const getter = options.serviceGetter;
    const attachments = typeof getter === 'function' ? getter(ctx, 'attachments') : ctx?.get?.('attachments');
    if (!attachments || typeof attachments.saveImages !== 'function')
        return [];
    const capped = merged.slice(-maxImages);
    let ok;
    try {
        ok = await supportsImageInput(ctx, options.provider, options.model, options);
    }
    catch {
        ok = false;
    }
    if (!ok)
        return [];
    const reader = options.fileReader || (async (p) => {
        const fsp = await import('node:fs/promises');
        return fsp.readFile(p);
    });
    const parts = [];
    for (const p of capped) {
        try {
            const buf = await reader(p);
            if (!buf || !buf.length || buf.length > maxBytes)
                continue;
            const mimeType = detectImageMime(buf);
            if (!mimeType)
                continue;
            // 逐张落库：一次一张，避开单消息批量上限，也方便单张失败跳过。
            const refs = await attachments.saveImages([{ data: new Uint8Array(buf), mediaType: mimeType }]);
            const ref = Array.isArray(refs) ? refs[0] : undefined;
            if (!ref || !ref.attachmentId)
                continue;
            parts.push({ type: 'image', attachment: ref });
        }
        catch {
            // 单张失败不影响其余
        }
    }
    return parts;
}
/** 把文字和图片拼成 user message 的 content 数组（文字在前，图片随后）。 */
export function composeUserContent(text, parts) {
    const content = [{ type: 'text', text }];
    for (const part of parts || [])
        content.push(part);
    return content;
}
