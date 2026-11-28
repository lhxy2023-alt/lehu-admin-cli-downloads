# 乐湖通员工 CLI

安装后使用 `lehu-admin`。员工用自己的后台账号登录，服务端按已分配的模块授权。安装包内已包含 Node.js。

## 下载和安装

从 [GitHub Releases](https://github.com/lhxy2023-alt/lehu-admin-cli-downloads/releases/latest) 下载对应的 ZIP 并完整解压。

| 电脑 | 安装包 | 安装 |
| --- | --- | --- |
| Windows 10/11，Intel 或 AMD | `lehu-admin-cli-win-x64.zip` | 在解压目录打开 PowerShell，运行 `.\Install.cmd` |
| Windows 10/11，ARM64 | `lehu-admin-cli-win-arm64.zip` | 在解压目录打开 PowerShell，运行 `.\Install.cmd` |
| macOS 13.5 及以上，Apple 芯片 | `lehu-admin-cli-macos-arm64.zip` | 终端进入解压目录，运行 `sh ./install.sh` |
| macOS 13.5 及以上，Intel 芯片 | `lehu-admin-cli-macos-x64.zip` | 终端进入解压目录，运行 `sh ./install.sh` |

Windows 在「设置 › 系统 › 关于」查看系统类型。Mac 在「关于本机」查看芯片。安装使用当前用户目录，升级时解压新版并重新运行安装命令。安装后关闭终端窗口并重新打开，运行 `lehu-admin --version`。若终端仍找不到命令，可用安装结束时显示的完整路径运行。

## 登录及使用

```text
lehu-admin auth login
lehu-admin auth whoami
lehu-admin commands
lehu-admin commands campus
lehu-admin --help
lehu-admin auth logout
```

`auth login` 会提示输入员工账号和后台密码，密码输入时不回显。`auth whoami` 显示当前账号的权限。命令按后台现有规则执行。

普通班级和作业需要先运行 `lehu-admin campus connect`，在乐湖通小程序「电脑登录」输入显示的码并确认。用 `lehu-admin campus identity` 查看是否已确认，用 `lehu-admin campus ordinary-classes` 查询自己管理的班级。批改权限取决于当前微信账号在该班级的角色。

写操作可先用 `--dry-run` 预检。若回执显示待核对，先查后台，支持恢复的操作可用同一请求 ID 和原文件加 `--resume`。涉及视频探测或自动抽取关键帧的命令需要另装 FFmpeg。

## 更新与校验

发布页提供 `SHA256SUMS.txt`。Windows 可用 `Get-FileHash <ZIP文件名> -Algorithm SHA256`，macOS 可用 `shasum -a 256 <ZIP文件名>`。核对下载文件对应的一行。

系统兼容范围来自 [Node.js 官方平台支持表](https://github.com/nodejs/node/blob/v24.22.3/BUILDING.md#platform-list)。安装包包含 Node.js 发行版许可证。
