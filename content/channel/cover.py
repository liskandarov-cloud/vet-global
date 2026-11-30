# Обложка поста канала: content/channel/<имя>.json (поле cover) → <имя>.png.
#
#   python3 content/channel/cover.py <шрифт.ttf> [имя …]   без имён — все посты без обложки
#
# Шрифт — Manrope (заголовочный шрифт сайта, variable TTF из Google Fonts).
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

W, H, PAD = 1280, 720, 72
HERE = os.path.dirname(os.path.abspath(__file__))
ICON = os.path.join(HERE, '..', '..', 'frontend', 'public', 'icon-512.png')


def font(path, size, weight):
    f = ImageFont.truetype(path, size)
    f.set_variation_by_name(weight)
    return f


def wrap(draw, text, f, width, max_lines):
    lines, cur = [], ''
    for word in text.split():
        nxt = f'{cur} {word}'.strip()
        if draw.textlength(nxt, font=f) <= width or not cur:
            cur = nxt
        else:
            lines.append(cur)
            cur = word
    lines.append(cur)
    assert len(lines) <= max_lines, f'не влезает в {max_lines} строки: {text}'
    return lines


def cover(font_path, name):
    with open(os.path.join(HERE, name + '.json'), encoding='utf-8') as fh:
        c = json.load(fh)['cover']
    # В Manrope нет ʻ (U+02BB) — на картинке его заменяет похожая ‘.
    uz, ru, tag = (c[k].replace('ʻ', '‘').replace('ʼ', '’') for k in ('uz', 'ru', 'tag'))

    # Фон — диагональный градиент цветов значка площадки.
    a, b = (13, 128, 120), (18, 178, 128)
    mid = tuple((x + y) // 2 for x, y in zip(a, b))
    corners = Image.new('RGB', (2, 2))
    corners.putdata([a, mid, mid, b])
    img = corners.resize((W, H), Image.BILINEAR, box=(0.5, 0.5, 1.5, 1.5))

    # Крупный полупрозрачный росток справа — белая часть значка.
    icon = Image.open(ICON).convert('RGBA')
    sprout = icon.convert('L').point(lambda v: 255 if v > 240 else 0)
    big = sprout.resize((620, 620))
    img.paste(Image.new('RGB', big.size, (255, 255, 255)), (W - 480, H - 560), big.point(lambda v: v * 0.12))

    d = ImageDraw.Draw(img)
    # Шапка: значок, имя, метка рубрики.
    img.paste(icon.resize((64, 64)), (PAD, PAD - 8), icon.resize((64, 64)))
    d.text((PAD + 80, PAD + 24), 'VetHub', font=font(font_path, 38, b'ExtraBold'), fill='white', anchor='lm')
    tf = font(font_path, 24, b'SemiBold')
    tw = d.textlength(tag, font=tf)
    d.rounded_rectangle((W - PAD - tw - 40, PAD - 2, W - PAD, PAD + 50), radius=26, outline=(255, 255, 255), width=2)
    d.text((W - PAD - tw / 2 - 20, PAD + 24), tag, font=tf, fill='white', anchor='mm')

    # Заголовки: узбекский крупно, русский ниже.
    f1, f2 = font(font_path, 66, b'ExtraBold'), font(font_path, 40, b'Medium')
    l1, l2 = wrap(d, uz, f1, W - 2 * PAD - 120, 3), wrap(d, ru, f2, W - 2 * PAD - 120, 2)
    block = len(l1) * 80 + 28 + len(l2) * 52
    y = (H - block) // 2 + 20
    for line in l1:
        d.text((PAD, y), line, font=f1, fill='white')
        y += 80
    y += 28
    for line in l2:
        d.text((PAD, y), line, font=f2, fill=(220, 245, 238))
        y += 52

    # Подвал.
    d.line((PAD, H - PAD - 40, PAD + 64, H - PAD - 40), fill='white', width=4)
    d.text((PAD, H - PAD), 'vethub.uz', font=font(font_path, 30, b'Bold'), fill='white', anchor='ls')
    d.text((W - PAD, H - PAD), 'Veterinariya preparatlari · Ветпрепараты', font=font(font_path, 24, b'Medium'), fill=(220, 245, 238), anchor='rs')
    img.save(os.path.join(HERE, name + '.png'), optimize=True)
    print('обложка:', name + '.png')


if __name__ == '__main__':
    font_path, names = sys.argv[1], sys.argv[2:]
    if not names:
        names = sorted(f[:-5] for f in os.listdir(HERE) if f.endswith('.json') and not os.path.exists(os.path.join(HERE, f[:-5] + '.png')))
    for n in names:
        cover(font_path, n)
