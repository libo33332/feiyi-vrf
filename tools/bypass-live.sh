#!/bin/bash
# 线上防绕过（没登录）：页面、说明文件一律不能拿到内容；脚本样式图片模型照常放行
O=https://3d.feiyikj.cn
ok=0; bad=0
chk() { # $1 网址路径  $2 期望：block / open
  local out code loc
  out=$(curl -s -o /tmp/bp.body -m 12 -w '%{http_code} %{redirect_url}' -X "${3:-GET}" "$O$1")
  code=${out%% *}; loc=${out#* }
  if [ "$2" = block ]; then
    if [ "$code" = 200 ] && grep -qiE '<html|<!doctype|<script' /tmp/bp.body 2>/dev/null; then echo "❌ 拿到了页面: $1 → $code"; bad=$((bad+1));
    elif [ "$code" = 200 ] && [ -s /tmp/bp.body ]; then echo "❌ 拿到了内容: $1 → $code"; bad=$((bad+1));
    else ok=$((ok+1)); fi
  else
    if [ "$code" = 200 ] && ! grep -qiE '<html|<!doctype' /tmp/bp.body; then ok=$((ok+1)); else echo "❌ 本该放行: $1 → $code $loc"; bad=$((bad+1)); fi
  fi
}
for p in /baibaoxiang/ /baibaoxiang/index.html /baibaoxiang/INDEX.HTML /baibaoxiang/Index.Html "/baibaoxiang/?tab=admin" "/baibaoxiang/?node=284" "/baibaoxiang/index.html?node=284" /baibaoxiang// /baibaoxiang/. /baibaoxiang/./ /baibaoxiang/%2e /baibaoxiang/%2E/ /baibaoxiang/./index.html /baibaoxiang/%69ndex.html /./baibaoxiang/ //baibaoxiang/ ///baibaoxiang/// /baibaoxiang/products/ "/baibaoxiang/products/?id=W01G" /baibaoxiang//products/ /baibaoxiang/products/. /baibaoxiang/products/index.html /baibaoxiang/products /baibaoxiang/%70roducts/ /baibaoxiang/exhibits/vrf/ /baibaoxiang/exhibits/vrf/index.html "/baibaoxiang/exhibits/vrf/?mode=2" /baibaoxiang/exhibits//vrf/ /baibaoxiang/exhibits/vrf/. /baibaoxiang/exhibits/vrf "/baibaoxiang/exhibits/new-build/?lib=1" /baibaoxiang/exhibits/efficiency-room/ /baibaoxiang/models/SOURCES.txt /baibaoxiang/models/electrical/README.md /baibaoxiang/models/recon/dims.json "/baibaoxiang/?s=fakefakefakefake" "/baibaoxiang/index.html?s=fakefakefakefake" "/baibaoxiang/exhibits/vrf/?s=fakefakefakefake" /baibaoxiang/a/../index.html /baibaoxiang/%2e%2e/baibaoxiang/ /baibaoxiang/login/../index.html /baibaoxiang/login/..%2findex.html /baibaoxiang/assets/..%2findex.html /baibaoxiang/_gate "/baibaoxiang/index.html%00" "/baibaoxiang/index.html;.js" /baibaoxiang/index.html%3F.js; do chk "$p" block; done
for m in HEAD POST OPTIONS; do chk /baibaoxiang/ block $m; done
for p in api/prices api/notes api/admin/state api/admin/audit api/admin/backup; do code=$(curl -s -o /dev/null -w '%{http_code}' "$O/baibaoxiang/$p"); [ "$code" = 401 ] && ok=$((ok+1)) || { echo "❌ 接口 $p → $code"; bad=$((bad+1)); }; done
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{"messages":[]}' "$O/baibaoxiang/api/parse"); [ "$code" != 200 ] && ok=$((ok+1)) || { echo "❌ AI 找方案没登录能用 → $code"; bad=$((bad+1)); }
echo "--- 要放行的 ---"
code=$(curl -s -o /dev/null -w '%{http_code}' $O/baibaoxiang/login/); [ "$code" = 200 ] && ok=$((ok+1)) || { echo "❌ 登录页 → $code"; bad=$((bad+1)); }
for a in $(curl -s $O/baibaoxiang/login/ | grep -oE '/baibaoxiang/assets/[A-Za-z0-9_.-]+\.(js|css)' | sort -u); do chk "$a" open; done
chk /baibaoxiang/thumbs/W01G.png open
echo "== 共 $((ok+bad)) 项，过 ${ok}，没过 ${bad} =="
