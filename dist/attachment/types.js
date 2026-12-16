/**
 * 统一附件描述符类型。
 *
 * 设计约束：
 * - `remote` 只承载 QQ / NapCat 侧标识（file_id / busid / url / forward_id）；
 * - `local` 只承载本机事实（路径 / 以字节魔数为准的格式 / md5 / 指纹）；
 * - 两者绝不互相推断，`file_id` 的伪后缀不会污染本地路径；
 * - 可选字段一律条件展开，描述符中不出现 `undefined`。
 */
export {};
//# sourceMappingURL=types.js.map