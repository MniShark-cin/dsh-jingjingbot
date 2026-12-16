/**
 * dsh-napcat-bridge: 夜间免打扰 (DND) 唯一实现
 *
 * 2026-11-26 的事故：proactive.js / scheduler/index.js / mc-chat.js 各自 copy 了一份时段判断，
 * 其中一份写成 hour >= 1 || hour < 8 → 1 点到 23 点全部命中 = 全天静音、主动回复一次都不触发。
 * 三份实现本身就是结构隐患，现在只留这一份，谁要判断时段都来调它。
 *
 * 铁律：同一段连续区间的两端必须用 && 连接。
 */
export const DND_START_HOUR = 1;
export const DND_END_HOUR = 8;

/**
 * 判断给定时刻是否处于免打扰时段（每日 01:00–08:00）。
 * @param {number|Date} now 毫秒时间戳或 Date；缺省取当前时间
 */
export function isNightDnd(now = Date.now()) {
    const ts = now instanceof Date ? now.getTime() : Number(now);
    if (!Number.isFinite(ts)) {
        // 拿不到合法时间就当不在免打扰：宁可多说一句，也不要全天静音
        return false;
    }
    const hour = new Date(ts).getHours();
    return hour >= DND_START_HOUR && hour < DND_END_HOUR;
}

/** 免打扰时段的文字说明（报错/日志用，别各处再手写一遍） */
export const DND_RANGE_TEXT = `0${DND_START_HOUR}:00 ~ 0${DND_END_HOUR}:00`;
