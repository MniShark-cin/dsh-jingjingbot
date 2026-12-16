export function formatArrayToString(arr) {
    if (!Array.isArray(arr))
        return '';
    return arr.join(', ');
}
export function parseStringToArray(str) {
    return str
        .split(/[,，\s]+/)
        .map((s) => s.trim())
        .filter(Boolean);
}
//# sourceMappingURL=utils.js.map