/**
 * 本地 TTS：用 Windows 自带的 System.Speech 合成 WAV。
 *
 * 为什么不用 QQ 官方 AI 音色：那套接口的原理是「往群里发一条 AI 语音，再取资源地址」，
 * 私聊用它必然会在群里留一条——老大明确要求私聊测试不许进群，所以私聊走本地合成。
 *
 * 实现要点：
 * - 脚本必须带 UTF-8 BOM 写盘，否则 Windows PowerShell 按 ANSI 读，中文会碎掉；
 * - 文本用 base64 传进脚本，避开引号和编码转义；
 * - 输出单声道 16k 的 WAV，SnowLuma 能把 WAV 转成语音条（实测过）。
 */
import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
const PS_EXE = 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe';
const DEFAULT_SAPI_VOICE = 'Microsoft Huihui Desktop';
/**
 * 合成一段语音到 WAV。
 * @returns {{ ok: true, file: string } | { ok: false, error: string }}
 */
export async function synthesizeWav(text, options = {}) {
    const voiceName = String(options.voiceName || DEFAULT_SAPI_VOICE);
    const rate = Number.isFinite(Number(options.rate)) ? Math.max(-10, Math.min(10, Number(options.rate))) : 0;
    const tmpDir = options.tmpDir || path.join(os.tmpdir(), 'dsh-napcat-voice');
    try {
        fs.mkdirSync(tmpDir, { recursive: true });
    }
    catch { }
    const file = path.join(tmpDir, `voice-${Date.now()}-${Math.floor(Math.random() * 1e6)}.wav`);
    const b64 = Buffer.from(String(text), 'utf8').toString('base64');
    const fileB64 = Buffer.from(file, 'utf8').toString('base64');
    const voiceB64 = Buffer.from(voiceName, 'utf8').toString('base64');
    const script = [
        'Add-Type -AssemblyName System.Speech',
        '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer',
        `$s.SelectVoice([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("${voiceB64}")))`,
        `$s.Rate = ${rate}`,
        `$s.SetOutputToWaveFile([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("${fileB64}")))`,
        `$s.Speak([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("${b64}")))`,
        '$s.Dispose()',
    ].join('\r\n');
    const scriptPath = path.join(tmpDir, `tts-${Date.now()}.ps1`);
    try {
        // 必须带 BOM，PowerShell 才会按 UTF-8 读
        fs.writeFileSync(scriptPath, '\uFEFF' + script, 'utf8');
    }
    catch (err) {
        return { ok: false, error: `写临时脚本失败: ${err?.message || err}` };
    }
    try {
        await new Promise((resolve, reject) => {
            execFile(PS_EXE, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath], { timeout: 30000, windowsHide: true }, (err, _stdout, stderr) => {
                if (err) {
                    reject(new Error(String(stderr || err.message || err).slice(0, 200)));
                    return;
                }
                resolve();
            });
        });
    }
    catch (err) {
        return { ok: false, error: `系统语音合成失败: ${err?.message || err}` };
    }
    finally {
        try {
            fs.unlinkSync(scriptPath);
        }
        catch { }
    }
    if (!fs.existsSync(file)) {
        return { ok: false, error: '系统语音合成没有生成文件' };
    }
    return { ok: true, file };
}