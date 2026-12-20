# 更新记录

## 0.4.0-w.2 — 2026-12-20

**v0.4.0 上线后修复轮**（依据 12-20 晚「测试当前bot版本」报告：1 高危 + 5 中危 + 低危）。

- **修 `whale_memory resolve` 拿不到 id（高危）**：`recall` / `remember` 的渲染文本之前丢了条目 id，模型只能瞎猜（实机实测「没找到这条记忆」）。现在渲染带 `（id: …）`，`resolve` 还认唯一后缀和 `promise:xxxx` 写法；`recall` 会给已划掉的条目加「（已划掉）」标记。
- **修改名误判刷屏**：`observeInbound` 拿原始昵称跟 store 清洗后的名字比（`<`、多余空格），带这些字符的群友每条消息都会被判「改名」→ 绕过节流、刷 change。现在入站名先按 store 的规则清洗再比。
- **修快照预算裁剪**：群友印象 / 生活线 / 单条文字也随档位缩；0 档允许把列表砍空；超预算兜底改成按块边界丢块（旧版按字符硬切，会把「可关心的事」等尾块整块切掉）。
- **修 `evolution_enabled=false` 关不掉工具**：总开关关掉后 `whale_memory` / `whale_mode` 也拒绝执行。
- **修 `whale_mode set/level` 的权限认人**：只认 inbound 反查到的发送者，不再用「这批最后一条是谁说的」的 hint 兜底。
- **修 `setLevel` 原型键**（`constructor` 等）绕过校验；`recall(kind:'routine')` 不再恒返回空；`getCare` 不再把未来 at 的变化当「最近变化」。
- **低危**：潜水成员 / 群友印象改取最新 `sender_name`（原 `MAX(sender_name)` 是字典序最大）；超长当前说话人名字不再把群友印象截空；`parseDue` 绝对日期统一按本地时区（纯日期默认 10:00）、认不出时带 `fallback` 提示；`store.update` 的 mutator 抛错不再写半改状态；`director` 夜间边界与免打扰对齐（23–8）、humor 改为按不同词种计。
- **测试**：`tests/evolution.test.mjs` 15 → 23 项；新增 `tests/evolution-tools.test.mjs`（7 项，覆盖 `whale_memory` / `whale_mode` 的 execute + render）。

## 0.4.0-w.1 — 2026-12-20

**人格进化（Persona Evolution）**：让鲸鲸真的认识这个群里的人，而不只是检索画像。

- **关系记忆层**：每个 QQ 会话一份 `evolution/peers/<peer>.json`，分 `fact / relation / event / promise / change / opinion / history / correction / meme / care` 十类，外加 `routine`（今天的小念头）、`members`（名字/旧名）、`levels`、`mode`。`whale_memory` 负责记/翻/划掉，`whale_mode` 负责看/换状态与主动程度。
- **有依据的主动关心**：到期承诺、带 care 备注的条目、到点提醒、近 7 天变化、群里 3–14 天没冒泡的人 → 「可关心的事」；按人可设 `mention`（只在被提及时记得）/ `care`（偶尔关心，默认）/ `initiate`（会主动发起话题），`mention` 会静音该人的所有主动关心提示（按 QQ 或按名字记的都能对上，改名后靠 aliases 继续对上）。
- **群内角色关系图**：从消息库算 21 天发言、关键词、作息、互动相邻边 → 整合包专家 / 负责发乐子 / 经常半夜出现 / 爱抬杠 / 潜水但关键时刻会说话 / 新来的 / 老成员，以及「认真 / 贫嘴 / 自然」的相处提示；只作印象，不贴死标签。
- **观点与纠错**：`opinion` 保留她自己的看法；`correction` 记「旧说法 → 正确的是」，下次自然认一句而不是写检讨。
- **情绪温度**：按最近 90 分钟 12 条消息的用词给 `high / warm / calm / low / cold`，影响表达建议（如 low 时少表情包、多留空间）。
- **日常生活线**：`routine` 支持今天一两个小念头、跨天保留昨天未完成的事、`routine_done` 打勾。
- **对话导演**：每轮给出 `answer / react / light / ask / company / close / wait / leave` 八种倾向之一，附理由与气氛、谁在主导话题；只是提示，不是硬闸门。
- **共同历史 / 群内梗**：`history` 记群名来历、共同经历；窗口里同一短语出现 ≥2 次自动入「群内梗」，也可手动记。
- **鲸鲸模式**：`auto / normal / steward / night / humor / focus / celebrate`，默认按时间与话题自动推断；老大可用 `whale_mode set` 临时指定（默认 24 小时，`ttl_hours: 0` 一直有效），过期自动回落。`set` / `level` 只有 admins 能调。
- **注入方式**：合并为一条 `napcat:evolution` 快照（order 50，排在生活线/惦记着的事/表情库之后），空的小节省略，总内容压到约 1600 字；只对真实 QQ 会话生效，`evolution_enabled: false` 可整体关掉。
- **修复**：`observeInbound` 改名检测 + 6 小时写盘节流；`dist/tools/index.js` 的 evolution 导入路径（`../evolution/tools.js`）。
- 新增离线测试 `tests/evolution.test.mjs`（15 项，`node --test tests/evolution.test.mjs`），不碰真实数据。

## 0.3.6-w.2 — 2026-12-16

- 定时任务派发失败后收敛状态：单次任务标记 `failed`，周期任务推进到下一次执行时间，避免 `pending` 被巡检反复重试；定时回调补上异常捕获。
- 周期规则校验时间格式、频率和 `days_of_week`，无效配置直接报错，不再回退到错误时间执行。
- JSON 请求体增加 1 MiB 上限，超限返回 `413`，对应配置、黑话和表情接口会正确传递状态码。
- TTS 的语音名与输出路径改用 Base64 传入 PowerShell，避免字符串插值注入。
- Gateway token 改为恒时摘要比较，保留原有鉴权头与查询参数兼容。
- 新增 `tests/hardening.test.mjs` 回归测试，覆盖以上行为。
