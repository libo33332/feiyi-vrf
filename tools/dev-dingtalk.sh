#!/bin/bash
# 本机开发时带上钉钉扫码登录启动登录服务（11-19）。用法：在项目目录的终端里 `bash tools/dev-dingtalk.sh`，窗口别关。
#   - Client ID / Client Secret 在终端里输（密钥不显示），只放进这一次启动的环境变量，不写文件、不打印；
#   - 回调地址用 http://localhost:5188/api/auth/dingtalk/callback（钉钉官方文档：「本地测试可使用localhost」），
#     要先请钉钉应用的管理员把它加进「开发配置 > 安全设置」的重定向 URL（「支持配置多个回调域名，用逗号分隔」）；
#   - 本机打开 http://localhost:5188/login/ （不是 127.0.0.1），扫码后才回得来。
# 会先停掉本项目已经开着的 8788 登录服务（别的目录开的不动）。
set -euo pipefail
cd "$(dirname "$0")/.."
PORT=${PORT:-8788}
pid=$(lsof -tnP -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null || true)
if [ -n "$pid" ]; then
  dir=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | tail -1 | cut -c2-)
  if [ "$dir" = "$PWD" ]; then kill "$pid"; while lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; do sleep 0.3; done; echo "已停掉原来的登录服务（$PORT）"
  else echo "$PORT 被别的目录（$dir）占着，没动它；换个端口：PORT=8789 bash tools/dev-dingtalk.sh"; exit 1; fi
fi
read -r -p "钉钉应用 Client ID: " ID
read -r -s -p "钉钉应用 Client Secret（输入时不显示）: " SECRET; echo
[ -n "$ID" ] && [ -n "$SECRET" ] || { echo "两项都要填"; exit 1; }
echo "启动登录服务（钉钉回调 http://localhost:5188/api/auth/dingtalk/callback），按 Ctrl+C 停"
DINGTALK_CLIENT_ID="$ID" DINGTALK_CLIENT_SECRET="$SECRET" DINGTALK_REDIRECT="${DINGTALK_REDIRECT:-http://localhost:5188/api/auth/dingtalk/callback}" PORT="$PORT" exec node server/auth.mjs
