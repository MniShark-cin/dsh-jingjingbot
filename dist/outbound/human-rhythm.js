/**
 * dsh-jingjingbot: 打字节奏 (Human Rhythm)
 *
 * 真人打字不是一瞬间出稿的：读消息要时间、想一想要时间、打完字还要看一眼。
 * 这里只做两件事，不碰内容：
 *   1. 发送前按字数等一小会儿（同一段对话里连发时更短），让消息不要"秒到"；
 *   2. 把一长段话按句号拆成两三个气泡，像人一句一句发。
 *
 * 约束：
 * - 只影响 QQ 文本消息，图片/文件/表情不走这里（发图本来就快）；
 * - 任何一步出错都退回原样发送，绝不因为节奏把消息卡死；
 * - 关闭开关（typing_rhythm_enabled=false）后完全退回旧行为。
 */

/** peer -> { lastAt } 只用来判断"是不是同一段对话里的连发" */
const burstState = new Map();

/** 同一段对话的判定窗口：45 秒内再发，算连发 */
const BURST_WINDOW_MS = 45 * 1000;

/**
 * 从工具上下文里读出节奏配置。
 * ctx.config 可能是函数（实时配置）也可能是对象，读不到就用默认值。
 */
export function readRhythmConfig(ctx) {
    let raw = {};
    try {
        raw = typeof ctx?.config === 'function' ? ctx.config() || {} : ctx?.config || {};
    }
    catch {
        raw = {};
    }
    const cps = Number(raw.typing_rhythm_cps);
    return {
        enabled: raw.typing_rhythm_enabled !== false,
        split: raw.typing_bubble_split !== false,
        cps: Number.isFinite(cps) && cps > 0 ? Math.min(20, Math.max(1, cps)) : 5.5,
    };
}

/** 可被 clearTimeout/abort 打断的等待；非阻塞其它 peer 的发送队列 */
export function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
}

/** 打字量：空白不算（换行、缩进不产生指头动作） */
export function countTypingChars(text) {
    return String(text || '').replace(/\s+/g, '').length;
}

/**
 * 计算这条消息该等多久再发。
 * - 一段话的第一句：多给一点"读消息 + 想一下"的时间
 * - 连发的后续气泡：只算打字时间
 * - 加 ±15% 抖动，避免每条都卡在同一毫秒数
 */
export function computeTypingDelay(peer, text, config, now = Date.now()) {
    const chars = countTypingChars(text);
    if (!chars) {
        return 0;
    }
    const prev = burstState.get(peer);
    const isBurst = Boolean(prev && now - prev.lastAt < BURST_WINDOW_MS);
    const cps = config?.cps || 5.5;
    // 连发时打字速度按 1.7 倍算：她"已经在打字了"，不用重新起手
    const base = isBurst
        ? 450 + (chars / (cps * 1.7)) * 1000
        : 1200 + (chars / cps) * 1000;
    const jitter = 0.85 + Math.random() * 0.3;
    const min = isBurst ? 400 : 1000;
    const max = isBurst ? 4200 : 8000;
    return Math.round(Math.min(max, Math.max(min, base * jitter)));
}

/** 记下"刚发过一条"，用于判断下一次是不是连发 */
export function markSent(peer, now = Date.now()) {
    if (!peer) {
        return;
    }
    burstState.set(peer, { lastAt: now });
}

export function resetRhythm() {
    burstState.clear();
}

/**
 * 把一段话拆成 1~3 个气泡。只在句末标点/换行处拆，拆不出来就原样发。
 * 拆出来的碎片太短（<4 字）就放弃拆分，免得发出"嗯"这种孤零零的气泡。
 */
export function splitIntoBubbles(text, maxBubbles = 3) {
    const source = String(text || '');
    const trimmed = source.trim();
    if (!trimmed) {
        return [source];
    }
    if (countTypingChars(trimmed) < 18) {
        return [trimmed];
    }
    let parts;
    try {
        parts = trimmed.split(/(?<=[。！？!?…\n])/u).map((s) => s.trim()).filter(Boolean);
    }
    catch {
        return [trimmed];
    }
    if (parts.length < 2) {
        return [trimmed];
    }
    // 超过上限：从尾巴开始并进前一条
    while (parts.length > maxBubbles) {
        const tail = parts.pop();
        parts[parts.length - 1] += tail;
    }
    const merged = [];
    for (const part of parts) {
        if (merged.length > 0 && part.length < 4) {
            merged[merged.length - 1] += part;
        }
        else {
            merged.push(part);
        }
    }
    if (merged.length < 2 || merged.some((part) => part.length < 4)) {
        return [trimmed];
    }
    return merged;
}
