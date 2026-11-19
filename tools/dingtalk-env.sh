#!/bin/bash
# 百宝箱钉钉扫码登录：把钉钉应用的 Client ID / Client Secret（和可选的公司组织编号 corpId）写进 /etc/bbx-api/env，再重启接口。
# 用法（在自己的终端里跑，要输 sudo 密码）：
#   ssh -t <上传账号>@<服务器> 'sudo bash ~/bbx-deploy/dingtalk-env.sh'（先把本文件传到服务器 ~/bbx-deploy/）
# 密钥输入时不显示，脚本不打印、不写日志；env 文件只有 root 能读。改之前自动备份一份。
set -euo pipefail
ENVF=${BBX_ENV_FILE:-/etc/bbx-api/env}
if [ -z "${BBX_TEST:-}" ] && [ "$(id -u)" != 0 ]; then echo "要用 sudo 运行"; exit 1; fi
[ -f "$ENVF" ] || { echo "没找到 $ENVF，没改任何东西"; exit 1; }

read -r -p "钉钉应用 Client ID（开发者后台 › 凭证与基础信息）: " ID
read -r -s -p "钉钉应用 Client Secret（输入时不显示）: " SECRET; echo
read -r -p "公司钉钉组织编号 corpId（不知道就直接回车，以后再填）: " CORP
[ -n "$ID" ] && [ -n "$SECRET" ] || { echo "Client ID 和 Client Secret 都要填，没改任何东西"; exit 1; }
for v in "$ID" "$SECRET" "$CORP"; do
  if ! [[ "$v" =~ ^[A-Za-z0-9._+/=-]*$ ]]; then echo "填的内容里有空格、引号之类的字符，没改任何东西；请把这个情况告诉开发（不要发密钥本身）"; exit 1; fi
done

cp -p "$ENVF" "$ENVF.bak-$(date +%Y%m%d%H%M%S)"
TMP=$(mktemp)
grep -v -E '^(DINGTALK_CLIENT_ID|DINGTALK_CLIENT_SECRET|DINGTALK_CORP_ID)=' "$ENVF" > "$TMP" || true
{
  echo "DINGTALK_CLIENT_ID=$ID"
  echo "DINGTALK_CLIENT_SECRET=$SECRET"
  if [ -n "$CORP" ]; then echo "DINGTALK_CORP_ID=$CORP"; fi
} >> "$TMP"
cat "$TMP" > "$ENVF"; rm -f "$TMP"; chmod 600 "$ENVF"
unset SECRET
echo "已写入 ${ENVF}（Client ID ${#ID} 位、密钥已写、组织编号$([ -n "$CORP" ] && echo "已填" || echo "没填")），改之前的备份在同目录 .bak-时间"

[ -n "${BBX_TEST:-}" ] && exit 0
systemctl restart bbx-api
for i in $(seq 1 15); do curl -s -o /dev/null http://127.0.0.1:8788/health && break; sleep 1; done
echo "接口 health: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8788/health)"
journalctl -u bbx-api -n 20 --no-pager | grep "钉钉扫码登录" | tail -1 || echo "（日志里没看到钉钉那一行）"
