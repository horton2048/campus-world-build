# Agent 直接调用 CLI

当前使用方式：安装/同步本 Skill → 当前 Agent 读工作流程并负责研究、提问和规划 → 直接运行自带 CLI。Codex、dsh、Kimi Code 等只需提供本地命令执行能力；工具入口不要求安装第二家 Agent 或另配工具服务器。具体宿主仍需逐一实测，不能从接口通用推导所有宿主已验证。

## 首次运行

从当前安装的 Skill 文件夹定位入口，不假定工作目录、系统或用户名。下文 `<skill>`、`<工程>`、`<新输出目录>` 都是需由 Agent 解析的绝对路径，不要把尖括号当真实路径。

```text
node <skill>/scripts/awc.mjs check
node <skill>/scripts/awc.mjs setup
node <skill>/scripts/awc.mjs help
```

1. 先 `check`。运行依赖是 Node.js 22+ 与首次安装用的 npm；现有记录助手另需 Python 3。缺少 Node 时，按已获准范围由 Agent 协助正常安装，不能让小白自己猜命令。没有 npm 的 Node 发行版需补齐 npm。
2. 仅缺 JS 依赖时执行 `setup`：使用仓库随附 lockfile 安装依赖（需要网络），不运行安装钩子、不启动编辑器或模型回合，不生成模型、不写场景。已装好则复核启动，不重复安装。`check`、`setup` 退出非零时先读诊断，不继续写工程。
3. `help` 读取实际命令与能力；复杂输入先读对应合约，不把命令名当参数 schema。命令在 `runtime/cli/docs/`，入口统一由本脚本转交，原始 JSON 与退出码保留。
4. 本地原生编辑仍需用户正常安装并登录造世界编辑器。Agent 按当前平台查可执行文件，核对使用该 CLI 对应的版本，并以 loopback 调试端口启动；当前默认 49221，可用实际命令支持的 `--endpoint` 指定。已有连接先复用，不修改安装包或完整性保护。不得假定运行 `setup` 已经建立原生编辑连接。
5. 本版本实时写入只支持名为 `AWC-CLI-TEST-*` 的独立工程。首次创建与用户目标对应的独立制作测试工程并记录其真实路径；后续在同一工程继续。已有正式校园只读盘点，不能改名绕过或直接覆盖。正式工程升级为受管理的可写制作工程仍需后续实现。

用户日常只需要说学校和校区。依赖安装、连接、参数、回执由 Agent 处理；本人登录、必要权限和预算由用户确认。

## 最小读写顺序

```text
node <skill>/scripts/awc.mjs editor create-test --name AWC-CLI-TEST-Campus
node <skill>/scripts/awc.mjs editor open --project <创建回执中的真实工程路径>
node <skill>/scripts/awc.mjs editor scene --project <工程>
```

这些命令需正常安装、已登录且可连接的编辑器；先查已在开的工程及未保存状态。创建会写工程，不为连接测试重复创建同名或多份工程。输出文件必须位于工程和安装目录外，使用新的明确目录；旧任务恢复用其原始句柄和回执。

## 由当前 Agent 规划，不再套另一家 Agent

校园地图研究、照片识别、询问用户、逐栋规格及布局数据由当前宿主 Agent 完成。布局计算、参数校验、原生动作和回执由 CLI 执行。

- 常规命令如 `editor scene`、`asset import`、`scene edit-*`、`surface *`、`runtime *` 不要求 Codex/OpenCode。
- 若适用固定灰盒模板，可由当前 Agent 按 `runtime/cli/docs/pipeline.md` 或 `world-blueprint.md` 的合约生成 spec 文件，使用 `pipeline plan --spec` 或 `world plan --spec`。这条路径只校验/编译数据，不启动规划模型。模板支持范围不等于任意校园自动施工。
- `world plan --idea`、`pipeline plan --idea`、`brief`、`design draft`、`agent start` 等是另行调用本地规划模型的便利命令，不作为本 Skill 默认链路。不能要求 dsh/Kimi 用户再装 Codex/OpenCode来满足默认流程。
- `doctor` 中某个可选规划后端缺失，不应被误判为所有编辑能力不可用；执行基础能力以启动检查及实际场景只读探测为准。

## 能力边界

随附的是版本化代码快照，来源与文件 hash 在 `runtime/source-manifest.json`。内部保留资源构建共用模块，不需要启动里面的服务入口。不要让用户安装或理解另一套协议。

目前云端图片/3D 生成仅有独立本机测试，尚未成为本 Skill 的正式 CLI 命令；不要编造 `generate` 子命令、静默转回 APP 生成或声称内置 Agent 已免费接通。已有可用 GLB 可先导入并校准。无模型且云端入口未接线时，资料与布局可以继续，生成项明确待接入。

当前课桌云端试验观察积分减少15、星光不变，不是定价或免费承诺；用户自己的账号、生成权限和预算须独立核对。生成任务、最终模型、入库、实例、保存、视觉和运行分别登记。历史来源和接口演变见 [历史工具研究](guide-and-mcp.md)，不作为当前配置步骤。
