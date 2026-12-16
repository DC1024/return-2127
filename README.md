# 2127：返航

一段从毁灭的殖民地航港出发的文字冒险。父亲的旧录音里提到了七号泊位，可眼前的港口只剩下一至六号。

[在线试玩](https://dc1024.github.io/return-2127/) · [下载离线 HTML](https://raw.githubusercontent.com/DC1024/return-2127/main/docs/index.html)

用浏览器打开即可。点击选项或按 A、B、C、D，登船后点击箭头确认启程。开局可选三档难度，专长需花航迹学习。首次点击后播放《[2127: Return Flight](https://www.flowmusic.app/song/41a33a14-a2c4-482d-a3b5-e2b29138b23e)》，点击顶部「设置」可切换日夜、静音或查看航行日志。按 Esc 关闭面板。信用点右侧的「专长」显示可用航迹，站数、回合和保存状态也在顶部。进度保存在当前浏览器，网页、离线文件和应用之间不会自动同步。

## 试行规则 v0.3.0

体力上限 6，帮忙、维修和救援花费 1–2 点。第 2、3、5、7 站抵达时恢复 1 点。剩余 2 点或更少时，普通事件可按 R 放弃当次机会休息，恢复 3 点。休息不保留该事件，不能在断油时用来延长宽限。

有风险的行动显示 d20 门槛，点数达到门槛即成功。失败仍支付标出的成本。必成表示动作可以完成，执行仍有代价。航行日志保留点数、成败和资源。

前七站各有一次随机供应判定。轻松、标准、艰难分别为 75%、50%、25%。判定控制商业供货、部分随机发现与深空接管机会，实际能遇到什么还取决于所在位置与卡池。工时折油、打捞、已有凭证、承诺的人情与主线引航另行结算。默认种子 2127001，选择安置船后替落单者作证，留意弥禾后续的短波。

背景音乐来自 Google Flow Music / Lyria 4。游戏只内嵌 `assets/2127-Return-Flight-loop.wav`，取自双循环试听版的首个 48 秒周期，保留 48 kHz、16 位立体声的 2,304,000 帧原始采样。此前的《故乡讯号》保留在仓库中。

## 构建与测试

使用 Node.js 24 和 Python 3.12。在项目根目录运行以下命令。

```sh
npm ci
npm run check
npm run build
npm test
python -m pip install playwright==1.56.0
python -m playwright install --with-deps chromium webkit
npm run smoke
```

开发时改动 `src/` 或 `assets/`，运行 `npm run pages` 更新 `docs/index.html`。单页内嵌脚本、样式和 48 秒 WAV，不依赖服务器。每次发版同步更新项目版本、构建文件名和平台版本。v0.3.0 使用独立存档，保留同源旧档。旧码按原规则重建，旧航程在 ! 处带着满体力续行，~ 仍标记更早的历史边界。补给以种子和站号、骰子以种子和已结算回合分别计算，预览与刷新不消耗随机数。旧版待救援存档仍停在原地，只剩一次行动。离线版如需续玩，请先备份旧文件，再使用相同浏览器和路径替换 HTML。

燃料归零后禁止启程，下一次行动仍无油就自动中断。仅有货的港口可用两枚信用点购买一份应急油，有效凭证可在约定窗口核销。曾帮助安置船队且仍能联系弥禾时可以请求一次援助。学过简易维修且赶上矿站或中继坞的急修单时可以用工换油，每局限一次。

旧规则回归由 `test/coverage.mjs` 与 `test/audit.mjs` 保留。新规则入口为 `src/journey.ts`，复用 `src/rules.ts` 的基础结算和历史重建。`test/journey.mjs` 校验三档供应抽样、全部事件、固定通关路径、结算预览和跨版复盘。随机选项模拟仅用于覆盖检查。

## GitHub Actions

- 针对 main 的 PR 和 main 推送都检查类型、重新构建并逐字节比对网页，运行固定种子事件池和回归测试，再在 Chromium 与 WebKit 中测试键盘、窄屏触控、音乐和续玩。
- 在仓库的 Settings → Pages 中选择 GitHub Actions。main 通过检查后，Pages 仅部署 `docs/`。PR 没有发布权限。
- 打开 Actions → Test, deploy and package 2127 → Run workflow，选择 main。默认只测试和打包，勾选 `publish_pages` 才同时重新部署。下载对应运行的 Artifacts，解压外层压缩包。
- 将来正式发布时，在验证通过的提交上推送匹配 package.json 的版本标签（格式为 `v主版本.次版本.补丁号`），会再次构建工件。工作流不会创建 Release。待各目标成功、完成需要的签名和实机验收后，再从 Releases 手动选择该标签上传核验过的文件。

| 目标 | 工件内容 | 运行条件 |
|---|---|---|
| Web | `index.html` | 可单独离线打开 |
| Windows | `return-2127-windows-x64.zip` | 解压，保留 EXE 与 HTML 同目录。未签名的启动器使用已安装的 Edge 应用窗口 |
| Linux | `return-2127-linux.deb` | Debian 系，使用已安装的 Chromium、Chrome 或 Edge，缺少时交由默认浏览器打开 |
| macOS | `return-2127-macos-<架构>.zip` | macOS 13+，WKWebView。本地临时签名，无 Developer ID 或公证 |
| Android | `return-2127-android-test.apk` | Android 8+，需较新的系统 WebView。每次构建生成一次性测试签名，不能保证覆盖旧版本。卸载会清除本机数据 |
| iOS | `return-2127-ios-simulator-<架构>.zip` | 仅 Xcode 模拟器。真机需单独构建设备版并由开发者团队签名、配置描述文件 |

所有平台都读取同一个 `docs/index.html`。桌面启动器复用现有浏览器。移动端不请求网络权限或本机接口。工作流不读取分发证书，也不会把临时签名私钥放入工件。
