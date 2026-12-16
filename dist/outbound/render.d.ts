/**
 * dsh-napcat-bridge: 出站文本渲染模块
 * 实现 Markdown 语法剥离与 NapCat 纯文本排版转换。
 */
/**
 * 剥离 Markdown 格式符号，转换为适合 QQ 客户端阅读的整洁纯文本排版。
 * 遵循规格 §7.2：
 * 1. 标题: #+ Title -> 【Title】
 * 2. 粗体/斜体/下划线: **text** / *text* / __text__ / _text_ -> text
 * 3. 行内代码与代码块: `code` -> code, 移除 ```lang
 * 4. 超链接: [title](url) -> title (url)
 * 5. 表格: 移除 |---| 分隔线，归一化单元格
 * 6. 引用与分割线等语法符号剥离
 *
 * 误伤防护（宁可少剥不可误伤）：
 * - 斜体/粗体的 `*`/`_` 强调符号两侧须紧贴非空白、非数字文字（`3 * 4`、`2 * 3` 不受影响）；
 * - `*`/`_` 不在单词/标识符内部开强调（`a_b_c`、`read_memory`、`foo_bar_baz` 不受影响）；
 * - `#` 仅当行首且后跟空白才算标题（`C#` 不受影响）；
 * - `[text](url)` 仅当 url 确凿为 URL 才展开（字面 `[标题](url)` 文本不受影响）；
 * - 无闭合的孤立符号（如列表项 `* foo`、`*单独行`）原样保留。
 */
export declare function stripMarkdown(markdown: string): string;
