# CLI 动作路由

首次运行读 [直接调用与安装](guide-and-cli.md)，再以 `node <skill>/scripts/awc.mjs help` 为准。所有 `<...>` 占位符由当前 Agent 填成实际路径、ID 或参数。无需工具服务器配置。

| 校园动作 | CLI 入口（前缀均为 `node <skill>/scripts/awc.mjs`） | 前提与证据 |
|---|---|---|
| 启动检查与安装依赖 | `check` / `setup` / `help` | Node22+；启动成功不等于编辑器已连接 |
| 读取当前工程 | `editor scene --project <工程>` | 原生编辑器就绪、工程身份与保存状态正确 |
| 检查保存文件 | `scene inspect --file <scene.data>` | 只读；文件结构不代表已看图/实走 |
| 查询可复用素材 | `library search` / `resource native-list --input <请求>` | 索引缺失或账号权限不足单列，不当成无素材；依照实际合约 |
| 查验本地模型 | `asset inspect --file <模型.glb>` | GLB 结构/面数/依赖；不能推导世界尺寸或贴地正确 |
| 入库 | `asset import --project <工程> --file <模型> --name <名称> --description <说明> --out <新目录>` | 正常上传注册，有资源 ID；不等于场景有实例 |
| 加入场景 | `editor add-asset --project <工程> --asset-id <真实ID> --out <新目录>` | 先用资产/实例回执核身份，不盲目重复导入或添加 |
| 图纸标定 | `design inspect-image` / `design plan` | 比例/参考点/独立检查点/高度/模型正面有证据；见 `runtime/cli/docs/design-layout.md` |
| 测量模型与地面 | `surface geometry` / `surface sample` | 实际实例、坐标系和采样范围；见 `runtime/cli/docs/surface-contracts.md` |
| 贴地与变换 | `layout ground` / `layout plan` + 候选校验链，或 `scene edit-apply` | 严格按各自合约，不能把离线计划直接当已写入；见 spatial/scene-edit 合约 |
| Lua/交互/UI/音频 | `script plan/stage/revise` / `behavior build` | 新脚本/自有版本、有界声明式能力；离线绑定与原生重开分别验 |
| 保存与重开 | `editor save/open/close` + `scene compare` | 原生保存回执、clean 状态、冷开回读；归一化差异与严格一致分开 |
| 运行、看图与实走 | `runtime start/status/observe/input/assert/stop` | 正常输入 ACK 不代表结果通过；实际看 PNG、读状态、验证碰撞/路线 |
| 中断续做 | 原始任务状态 + 原始回执 + `campus_checkpoint.py` | 未知写入先排查现场，不清 claim、不换输出目录重放 |
| 云端图片/模型、内置 Agent | 本版尚无正式通用 CLI 入口 | 明确待接线，不假造命令；不把灰盒当照片复刻资产 |
| 发布 | 平台准备/审核/上传命令，以当前 help/合约为准 | 制作授权不等于发布授权；本 Skill 不自动公开世界 |

复杂命令的 JSON 输入必须读随附合约后构造。`scene edit-apply` 和 `layout ground` 是不同执行链，不能混用 revision、位置空间或输入格式。离线改工程前关闭全部编辑器/主页；实时操作核会话/实例身份，同一场景单写入。

精准摆放的必要链：地图标定 → 模型实际尺寸/正面/锚点 → 地形高度 → 位置/旋转/缩放 → 原生回读 → 全周接地及入口实走。缺少哪个数据就保留未知，不声称所有模型都能一键精确落位。

窗口/相机/笔刷等若当前 CLI 未覆盖，记录具体缺口并继续独立工作；默认不退回 computer use 或让选手手工搭建。用户另行选择其他路线时再按其授权执行。
