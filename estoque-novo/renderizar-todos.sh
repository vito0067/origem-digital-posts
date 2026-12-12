#!/bin/bash
# Renderiza a prévia de cada post do estilo novo (fotos das cenas e, nos Reels, o vídeo). Tenta 3 vezes se o navegador do Remotion travar.
cd "$(dirname "$0")/.."
OUT="C:/Users/User/Desktop/Origem-Digital/posts-novos-teste/previas"
for d in estoque-novo/20*/; do
  id=$(basename "$d")
  [ -f "$OUT/$id/folha.jpg" ] && continue
  f=""; grep -q '"formato": "reel"' "$d/post.json" && f="--video"
  for t in 1 2 3; do
    if timeout 900 node estoque/piloto.mjs "$d" "$OUT/$id" $f > "$OUT-$id.log" 2>&1; then
      python estoque-novo/folha.py "$OUT/$id"
      echo "ok $id"; break
    else echo "falhou $id (tentativa $t)"; sleep 30; fi
  done
done
echo FIM
