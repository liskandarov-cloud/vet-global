#!/usr/bin/env bash
# Пост в Telegram-канал площадки из content/channel/<имя>.json; обложка —
# <имя>.png рядом (делается cover.py). Текст: сначала по-узбекски, затем
# по-русски, первая строка каждой части — заголовок.
#
#   bash content/channel/post.sh [имя …]   без имён — посты на сегодня
#                                          (имя начинается с даты по Ташкенту)
#   DRY_RUN=1 …                            только проверить и показать
#   ALREADY="имя …"                        эти посты уже в канале — пропустить
#
# Нужны TG_TOKEN и TG_CHANNEL (секреты TELEGRAM_BOT_TOKEN, TELEGRAM_CHANNEL).
set -euo pipefail
cd "$(dirname "$0")"

names=("$@")
if [ ${#names[@]} -eq 0 ]; then
  today=$(TZ=Asia/Tashkent date +%F)
  for f in "$today"-*.json; do [ -e "$f" ] && names+=("${f%.json}"); done
  [ ${#names[@]} -gt 0 ] || { echo "на $today постов нет"; exit 0; }
fi

for name in "${names[@]}"; do
  [[ $name =~ ^[a-z0-9-]+$ ]] || { echo "::error::недопустимое имя $name"; exit 1; }
  f="$name.json"
  [ -f "$f" ] || { echo "::error::нет файла content/channel/$f"; exit 1; }
  if [[ " ${ALREADY:-} " == *" $name "* ]]; then echo "уже в канале: $name — пропуск"; continue; fi
  # Пост публичный: кнопки ведут только на сайт и бота площадки.
  jq -e '(.buttons | length) > 0 and ([.buttons[].url | test("^https://(vethub\\.uz/|t\\.me/vethubuz_bot)")] | all)' "$f" >/dev/null \
    || { echo "::error::$name: нет кнопок или ссылка не на vethub.uz"; exit 1; }
  text=$(jq -r 'def esc: gsub("&"; "&amp;") | gsub("<"; "&lt;") | gsub(">"; "&gt;");
    def part: split("\n") | "<b>\(.[0] | esc)</b>\n\(.[1:] | join("\n") | esc)";
    "\(.uz | part)\n\n\(.ru | part)"' "$f")
  kb=$(jq -c '{inline_keyboard: [[.buttons[] | {text, url}]]}' "$f")
  # Подпись к картинке — до 1024 символов (Telegram считает в UTF-16).
  len=$(printf '%s' "$text" | sed 's/<[^>]*>//g' | python3 -c 'import sys; print(len(sys.stdin.read().encode("utf-16-le")) // 2)')
  img="$name.png"
  [ ! -f "$img" ] || [ "$len" -le 1024 ] || { echo "::error::$name: подпись $len символов, предел 1024"; exit 1; }

  if [ "${DRY_RUN:-}" = 1 ]; then
    echo "== $name · $len симв. · обложка: $([ -f "$img" ] && echo да || echo нет)"
    echo "$text"; echo "$kb"; echo
    continue
  fi
  api="https://api.telegram.org/bot$TG_TOKEN"
  if [ -f "$img" ]; then
    res=$(curl -sS "$api/sendPhoto" --form-string "chat_id=$TG_CHANNEL" -F "photo=@$img" \
      --form-string "caption=$text" --form-string parse_mode=HTML --form-string "reply_markup=$kb")
  else
    res=$(jq -n --arg c "$TG_CHANNEL" --arg t "$text" --argjson k "$kb" \
      '{chat_id: $c, text: $t, parse_mode: "HTML", link_preview_options: {is_disabled: true}, reply_markup: $k}' \
      | curl -sS "$api/sendMessage" -H 'Content-Type: application/json' --data @-)
  fi
  echo "$res" | jq -e .ok >/dev/null || { echo "::error::$name: $(echo "$res" | jq -r '.description // .')"; exit 1; }
  echo "опубликовано: $name (сообщение $(echo "$res" | jq .result.message_id))"
done
