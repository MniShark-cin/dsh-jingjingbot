/**
 * dsh-jingjingbot 表情包管理 HTTP REST API 路由
 * 为 Web UI 设置卡提供真实的表情包列表获取、大图预览、手动上传、二次编辑与软删除。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { MessageDatabase } from '../storage/database.js';
import type { BridgePluginConfig } from '../types/index.js';
export declare const FACES_API_PATH = "/plugins/dsh-jingjingbot/faces";
export declare const FACES_PREVIEW_API_PREFIX = "/plugins/dsh-jingjingbot/faces/preview";
/** 上传表情包允许的安全图片格式白名单 (杜绝路径穿越与非图片文件注入) */
export declare const ALLOWED_FACE_FORMATS: Set<string>;
export interface FaceRoutesOptions {
    ctx: Context;
    db: MessageDatabase;
    getConfig: () => BridgePluginConfig;
    dshHome: string;
}
export declare function registerFacesRoutes(options: FaceRoutesOptions): () => void;
