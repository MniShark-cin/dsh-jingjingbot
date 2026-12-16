/**
 * dsh-napcat-bridge: 发语音工具 (send_voice)
 *
 * 三条路，按 `voice_engine` 选：
 *   local-tts  → 本地 GPT-SoVITS 克隆音色（默认；私聊/群都能用，3~5 秒出音）
 *   sapi       → Windows 自带 System.Speech（兜底，机器味重）
 *   qq-ai      → QQ 官方 AI 音色（只支持群；注意它会往群里发一条）
 *
 * 本地 TTS 协议（GPT-SoVITS api_v2）：
 *   GET {voice_tts_url}/tts?text=&text_lang=zh&ref_audio_path=&prompt_text=&prompt_lang=zh&media_type=wav
 *   返回 WAV 二进制；SnowLuma 能直接把 WAV 发成语音条（实测）。
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { getGlobalToolContext, resolveToolContext, normalizePeer } from '../common/context.js';
import { toLosslessJson } from '../../utils/lossless-json.js';
import { synthesizeWav } from '../../voice/sapi-tts.js';
import { DEFAULT_VOICE_CHARACTER, DEFAULT_VOICE_MAX_CHARS, DEFAULT_VOICE_MIN_GAP_SECONDS, DEFAULT_VOICE_GROUP_ID, DEFAULT_VOICE_ENGINE, DEFAULT_VOICE_TTS_URL, } from '../../constants/index.js';
let lastSentAt = 0;
function resolveTarget(peer, groupId, to) {
    if (to && String(to).trim()) {
        const uid = String(to).trim().replace(/^(qq-user-|user_)/, '').split('-')[0];
        if (!/^\d{4,12}$/.test(uid))
            return { error: `to 不是有效 QQ 号: ${to}` };
        return { kind: 'private', id: uid };
    }
    if (peer.startsWith('group_') || peer.startsWith('qq-group-')) {
        const gid = String(groupId || peer.replace(/^(qq-group-|group_)/, '')).split('-')[0];
        return { kind: 'group', id: gid };
    }
    const uid = peer.replace(/^(qq-user-|user_)/, '').split('-')[0];
    if (!/^\d{4,12}$/.test(uid))
        return { error: '当前会话不是 QQ 会话，也没有给 to，发不出去' };
    return { kind: 'private', id: uid };
}
/** 调本地 GPT-SoVITS 合成，落成临时 wav */
async function synthLocalTts(text, cfg) {
    const base = String(cfg.voice_tts_url || DEFAULT_VOICE_TTS_URL).replace(/\/+$/, '');
    const refAudio = String(cfg.voice_ref_audio || '').trim();
    const promptText = String(cfg.voice_prompt_text || '').trim();
    if (!refAudio || !promptText) {
        return { ok: false, error: '本地语音还没配好（voice_ref_audio / voice_prompt_text 空着）' };
    }
    const qs = new URLSearchParams({
        text,
        text_lang: 'zh',
        ref_audio_path: refAudio,
        prompt_text: promptText,
        prompt_lang: 'zh',
        media_type: 'wav',
        streaming_mode: 'false',
    });
    const url = `${base}/tts?${qs.toString()}`;
    let res;
    try {
        res = await fetch(url, { signal: AbortSignal.timeout(90000) });
    }
    catch (err) {
        return { ok: false, error: `本地语音服务没连上（${err?.message || err}），可能没启动` };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (!res.ok || buf.length < 2000 || buf[0] !== 0x52) {
        let detail = '';
        try {
            detail = JSON.parse(buf.toString('utf8')).Exception || '';
        }
        catch { }
        return { ok: false, error: `本地语音合成失败${detail ? '：' + String(detail).slice(0, 120) : ''}` };
    }
    const tmpDir = path.join(os.tmpdir(), 'dsh-napcat-voice');
    try {
        fs.mkdirSync(tmpDir, { recursive: true });
    }
    catch { }
    const file = path.join(tmpDir, `tts-${Date.now()}.wav`);
    try {
        fs.writeFileSync(file, buf);
    }
    catch (err) {
        return { ok: false, error: `写临时语音失败: ${err?.message || err}` };
    }
    return { ok: true, file };
}
export async function sendVoice(params, context) {
    const ctx = { ...getGlobalToolContext(), ...context };
    const cfg = (typeof ctx.configGetter === 'function' ? ctx.configGetter() : (ctx.config || {})) || {};
    if (cfg.voice_enabled === false) {
        return { success: false, error: '语音功能没开（voice_enabled=false）' };
    }
    const text = typeof params?.text === 'string' ? params.text.trim() : '';
    if (!text) {
        return { success: false, error: '缺少 text 参数' };
    }
    const maxChars = Number(cfg.voice_max_chars) > 0 ? Number(cfg.voice_max_chars) : DEFAULT_VOICE_MAX_CHARS;
    if ([...text].length > maxChars) {
        return { success: false, error: `太长了（${[...text].length} 字，上限 ${maxChars}）——语音只说短句` };
    }
    const gapMs = (Number(cfg.voice_min_gap_seconds) >= 0 ? Number(cfg.voice_min_gap_seconds) : DEFAULT_VOICE_MIN_GAP_SECONDS) * 1000;
    if (Date.now() - lastSentAt < gapMs) {
        return { success: false, error: `刚发过语音，缓一下（最小间隔 ${gapMs / 1000} 秒）` };
    }
    if (!ctx.gateway || typeof ctx.gateway.sendAction !== 'function') {
        return { success: false, error: '网关未连接，发不了语音' };
    }
    const target = resolveTarget(ctx.peer || '', ctx.groupId, params?.to);
    if (target.error) {
        return { success: false, error: target.error };
    }
    const engine = String(cfg.voice_engine || DEFAULT_VOICE_ENGINE).trim().toLowerCase();
    // QQ 官方 AI 音色只能落群，且会额外产生一条群消息
    if (engine === 'qq-ai') {
        if (target.kind !== 'group') {
            return { success: false, error: 'QQ 官方 AI 音色只能发群里；私聊请用本地语音（voice_engine=local-tts）' };
        }
        const character = String(cfg.voice_character || DEFAULT_VOICE_CHARACTER).trim() || DEFAULT_VOICE_CHARACTER;
        try {
            const res = await ctx.gateway.sendAction('send_group_ai_record', {
                group_id: Number(target.id),
                character,
                text,
            }, 60000);
            if (!res || (res.status && res.status !== 'ok') || (typeof res.retcode === 'number' && res.retcode !== 0)) {
                return { success: false, error: `发语音失败: ${res?.wording || res?.message || 'send_group_ai_record 没成功'}` };
            }
            lastSentAt = Date.now();
            const out = { success: true, target: `群 ${target.id}`, engine, character, text };
            if (typeof res?.data?.message_id === 'number')
                out.message_id = res.data.message_id;
            return out;
        }
        catch (err) {
            return { success: false, error: `发语音异常: ${err?.message || '未知错误'}` };
        }
    }
    // 本地合成（克隆音色 / 系统语音）
    let synth;
    if (engine === 'sapi') {
        synth = await synthesizeWav(text, { voiceName: cfg.voice_sapi_voice, rate: cfg.voice_sapi_rate });
    }
    else {
        synth = await synthLocalTts(text, cfg);
    }
    if (!synth.ok) {
        return { success: false, error: synth.error };
    }
    try {
        const segments = [{ type: 'record', data: { file: synth.file } }];
        const res = target.kind === 'group'
            ? await ctx.gateway.sendGroupMsg(target.id, segments)
            : await ctx.gateway.sendPrivateMsg(target.id, segments);
        if (res && (res.status === 'failed' || (typeof res.retcode === 'number' && res.retcode !== 0))) {
            return { success: false, error: res.wording || res.message || `发送失败 (retcode: ${res.retcode})` };
        }
        lastSentAt = Date.now();
        const out = {
            success: true,
            target: target.kind === 'group' ? `群 ${target.id}` : `私聊 ${target.id}`,
            engine,
            text,
        };
        if (typeof res?.data?.message_id === 'number')
            out.message_id = res.data.message_id;
        return out;
    }
    catch (err) {
        return { success: false, error: `发送语音异常: ${err?.message || '未知错误'}` };
    }
    finally {
        try {
            fs.unlinkSync(synth.file);
        }
        catch { }
    }
}
export function createSendVoiceTool(context) {
    return defineTool({
        name: 'send_voice',
        description: '把一句短话说成语音条发出去。默认用本地克隆音色（像她本人的声音），私聊和群都能发；' +
            '只适合短句：撒娇、应一声、哄人、被戳时候回一句；超过 60 字或刚发过会被挡。长内容、正经说明照样用文字。',
        parameters: {
            text: {
                type: 'string',
                required: true,
                description: '要说的话，越短越像人（建议 6~30 字）',
            },
            to: {
                type: 'string',
                description: '可选：私聊收件人的 QQ 号，不填就发当前会话',
            },
        },
        output: {
            schema: { type: 'json' },
            render: (_args, value) => {
                const v = value;
                return [{
                        type: 'text',
                        text: v?.success
                            ? `语音已发给 ${v.target}（${v.engine}，message_id: ${v.message_id ?? '?'}）`
                            : `发语音失败: ${v?.error}`,
                    }];
            },
        },
        async execute(args, exec) {
            const resolved = resolveToolContext(context);
            const cfg = typeof resolved.config === 'function' ? resolved.config() : (resolved.config || {});
            const rawPeer = exec?.agent?.session?.id || '';
            const peer = normalizePeer(rawPeer);
            const groupId = peer.startsWith('qq-group-') || peer.startsWith('group_')
                ? peer.replace(/^(qq-group-|group_)/, '').split('-')[0]
                : undefined;
            const res = await sendVoice(args, {
                ...resolved,
                peer,
                groupId,
                configGetter: () => cfg,
            });
            return toLosslessJson(res);
        },
    });
}
