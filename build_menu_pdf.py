# -*- coding: utf-8 -*-
"""
Печатное меню «Норманс Холл» — A4, 5 страниц.
Обложка с фотографией, столы, две страницы кухни, доставка.
"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps

from menu_data import GROUPS

DPI = 300
MM = DPI / 25.4
W, H = int(210 * MM), int(297 * MM)

INK = (20, 18, 15)
INK_SOFT = (40, 35, 30)
BONE = (243, 237, 226)
CLAY = (162, 90, 60)
BRASS = (180, 146, 98)
BRASS_LT = (211, 185, 139)
MUTED = (107, 97, 87)
LINE = (200, 188, 170)
LINE_DARK = (62, 56, 47)

FONTS = "C:/Windows/Fonts/"
SERIF = FONTS + "constan.ttf"
SERIF_I = FONTS + "constani.ttf"
SANS = FONTS + "segoeui.ttf"
SANS_B = FONTS + "segoeuib.ttf"

_cache = {}


def F(path, pt):
    key = (path, pt)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(path, int(round(pt * DPI / 72)))
    return _cache[key]


def page(bg):
    img = Image.new("RGB", (W, H), bg)
    return img, ImageDraw.Draw(img)


def text(d, xy, s, font, fill, tracking=0):
    x, y = xy
    if not tracking:
        d.text((x, y), s, font=font, fill=fill)
        return
    for ch in s:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + tracking


def wrap(d, s, font, max_w):
    words = s.split()
    lines, cur = [], ""
    for w in words:
        probe = (cur + " " + w).strip()
        if d.textlength(probe, font=font) <= max_w or not cur:
            cur = probe
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def para(d, x, y, s, font, fill, max_w, leading=1.5):
    h = font.size * leading
    lines = wrap(d, s, font, max_w)
    for i, line in enumerate(lines):
        d.text((x, y + i * h), line, font=font, fill=fill)
    return y + len(lines) * h


def rule(d, x1, y, x2, fill=LINE, width=1):
    d.rectangle([x1, y, x2, y + width], fill=fill)


def leader(d, x1, x2, y, fill=(188, 178, 162), gap=15):
    x = x1
    while x < x2 - 2:
        d.ellipse([x, y, x + 4, y + 4], fill=fill)
        x += gap


def label(d, xy, s, fill, pt=8, tracking=None):
    f = F(SANS_B, pt)
    tr = tracking if tracking is not None else pt * DPI / 72 * 0.22
    text(d, xy, s.upper(), f, fill, tr)


# ─────────────────────────────  1. ОБЛОЖКА  ─────────────────────────────
def cover():
    photo = Image.open("assets/img/hero.jpg").convert("RGB")
    bg = ImageOps.fit(photo, (W, H), method=Image.LANCZOS, centering=(0.5, 0.42))

    # затемнение снизу и общий тёплый тон
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for y in range(H):
        t = y / H
        alpha = int(255 * (0.30 + 0.55 * t ** 1.5))
        sd.line([(0, y), (W, y)], fill=(12, 10, 8, alpha))
    bg = Image.alpha_composite(bg.convert("RGBA"), shade).convert("RGB")

    d = ImageDraw.Draw(bg)
    m = int(16 * MM)
    d.rectangle([m, m, W - m, H - m], outline=(150, 138, 120), width=2)

    label(d, (m + 12 * MM, m + 12 * MM), "Мытищи · Дмитровское шоссе · 25 км от МКАД",
          (208, 192, 166), 7.5)

    base = H - m - 12 * MM
    d.text((m + 12 * MM, base - 74 * MM), "Норманс Холл", font=F(SERIF, 58), fill=BONE)
    rule(d, m + 12 * MM, base - 56 * MM, W - m - 12 * MM, (150, 138, 120), 2)
    d.text((m + 12 * MM, base - 48 * MM), "Меню", font=F(SERIF_I, 40), fill=BRASS_LT)
    label(d, (m + 14 * MM, base - 32 * MM), "осень — зима 2026 / 27", (196, 186, 168), 7.5)

    d.text((m + 12 * MM, base - 4 * MM),
           "д. Малое Ивановское, Центральная ул., 13   ·   +7 905 584-69-10",
           font=F(SANS, 9), fill=(214, 206, 192))
    return bg


# ─────────────────────────────  2. СТОЛЫ  ─────────────────────────────
SETS = [
    ("01", "Полдень", "светлый стол: зелень, тандыр, мангал", "5 500",
     ["Бокал игристого, морс",
      "Ассорти солений и свежих овощей",
      "Салат «Грузинский» с грецким орехом",
      "Хачапури по-аджарски, лаваш",
      "Шашлык из говяжьей вырезки",
      "Люля из баранины",
      "Бейби-картофель с розмарином"]),
    ("02", "Закат", "вечерний: сыры, хинкали, баранина", "6 500",
     ["Игристое, морсы",
      "Сырное ассорти и мясная нарезка",
      "Салат с куриной печенью и апельсином",
      "Хинкали со свининой и говядиной",
      "Шашлык из бараньей корейки",
      "Оджахури с курицей",
      "Овощи гриль, лаваш",
      "Яблочный штрудель"]),
    ("03", "Полночь", "долгий: суп, мангал, десерт", "7 500",
     ["Игристое, морсы и лимонады",
      "Том Ям с креветками",
      "Карпаччо из говядины",
      "Салат из хрустящих баклажанов с креметто",
      "Хачапури по-аджарски",
      "Шашлык из бараньей корейки",
      "Люля из баранины",
      "Феттучини с креветками",
      "Овощи гриль, лаваш",
      "Яблочный штрудель"]),
]


def sets_page():
    img, d = page(BONE)
    m = int(20 * MM)
    right = W - m

    label(d, (m, m), "02 · Банкеты", CLAY, 7.5)
    text(d, (m, m + 8 * MM), "Три стола", F(SERIF, 38), INK)
    d.text((m, m + 22 * MM), "Три времени — от светлого полудня до долгой полуночи.",
           font=F(SERIF_I, 12), fill=MUTED)
    d.text((m, m + 27 * MM), "Собираются из блюд действующего меню, любую подачу можно заменить.",
           font=F(SERIF_I, 12), fill=MUTED)

    y = m + 42 * MM
    for num, name, sub, price, items in SETS:
        rule(d, m, y, right, LINE, 3)
        y += 9 * MM

        label(d, (m, y + 3 * MM), num, BRASS, 7.5)
        d.text((m + 13 * MM, y - 5 * MM), name, font=F(SERIF, 31), fill=INK)
        d.text((m + 13 * MM, y + 12 * MM), sub, font=F(SERIF_I, 11.5), fill=MUTED)

        d.text((right, y - 3 * MM), price, font=F(SERIF, 28), fill=CLAY, anchor="ra")
        d.text((right, y + 11 * MM), "₽ на гостя", font=F(SANS, 8.5), fill=MUTED, anchor="ra")

        ly = y + 25 * MM
        col2 = m + 78 * MM
        half = (len(items) + 1) // 2
        for i, it in enumerate(items):
            cx = m if i < half else col2
            cy = ly + (i % half) * 8.4 * MM
            d.ellipse([cx, cy + 2.4 * MM, cx + 3, cy + 2.4 * MM + 3], fill=CLAY)
            d.text((cx + 6 * MM, cy), it, font=F(SANS, 9.5), fill=INK_SOFT)

        rows = max(half, len(items) - half)
        y = ly + rows * 8.4 * MM + 4 * MM

    rule(d, m, y, right, LINE, 3)
    d.text((m, y + 7 * MM), "от 20 гостей · 8–12 подач · минимальный банкет уточняется на встрече",
           font=F(SANS, 8.5), fill=MUTED)
    return img


# ─────────────────────────────  3–4. КУХНЯ  ─────────────────────────────
G = dict(GROUPS)

MENU_PAGES = [
    ([("Супы", G["Супы"]), ("Холодные закуски", G["Холодные закуски"])],
     [("Горячие закуски", G["Горячие закуски"]), ("Салаты", G["Салаты"])]),
    ([("Мангал", G["Мангал"]), ("Мясные блюда", G["Мясные блюда"])],
     [("Рыбные блюда", G["Рыбные блюда"]), ("Хинкали", G["Хинкали"]), ("Выпечка", G["Выпечка"])]),
    ([("Гарниры", G["Гарниры"]), ("Паста", G["Паста"]), ("Ризотто", G["Ризотто"])],
     [("Пицца, 33 см", G["Пицца, 33 см"]), ("Бургеры", G["Бургеры"]), ("Десерты", G["Десерты"])]),
]


def column(d, x, width, groups, y):
    for title, items in groups:
        label(d, (x, y), title, CLAY, 7.5)
        rule(d, x, y + 6 * MM, x + width, LINE, 2)
        y += 12 * MM

        for name, weight, price in items:
            nf, wf, pf = F(SANS, 9.2), F(SANS, 7.6), F(SANS, 9.2)
            full = name + (", " + weight if weight else "")
            d.text((x, y), full, font=nf, fill=INK)
            wx = x + d.textlength(full, font=nf)

            px = x + width - d.textlength(price, font=pf)
            d.text((x + width, y), price, font=pf, fill=INK_SOFT, anchor="ra")

            if wx + 5 * MM < px - 4 * MM:
                leader(d, wx + 4 * MM, px - 4 * MM, y + 4 * MM)
            y += 9.8 * MM

        y += 6 * MM
    return y


def kitchen_page(idx):
    img, d = page(BONE)
    m = int(20 * MM)
    col1, col2 = MENU_PAGES[idx]

    label(d, (m, m), "04 · Кухня", CLAY, 7.5)
    text(d, (m, m + 8 * MM), "Меню", F(SERIF, 38), INK)
    d.text((m + 60 * MM, m + 21 * MM), "%02d / 03" % (idx + 1), font=F(SANS, 8.5), fill=MUTED)

    col_w = int(79 * MM)
    gap = int(11 * MM)
    top = m + 34 * MM

    column(d, m, col_w, col1, top)
    column(d, m + col_w + gap, col_w, col2, top)

    d.text((m, H - m - 5 * MM), "Аллергены: если у вас есть ограничения в питании, сообщите — состав блюд уточним.",
           font=F(SANS, 8), fill=CLAY)
    d.text((m, H - m), "Цены указаны в рублях. Банкетное меню собирается индивидуально.",
           font=F(SANS, 8), fill=MUTED)
    return img


# ─────────────────────────────  5. ДОСТАВКА  ─────────────────────────────
def delivery_page():
    img, d = page(INK)
    m = int(20 * MM)

    label(d, (m, m), "05 · Доставка", BRASS, 7.5)
    text(d, (m, m + 8 * MM), "Тот же мангал,", F(SERIF, 40), BONE)
    text(d, (m, m + 21 * MM), "у вас дома", F(SERIF, 40), BONE)

    y = m + 40 * MM
    body = ("Готовим банкетные блюда и на вынос: шашлык, плов, хачапури, салаты и пиццу. "
            "Привозим горячим, в закрытой посуде.")
    y = para(d, m, y, body, F(SERIF, 13), (200, 192, 178), int(118 * MM), 1.55)

    facts = [("Зона", "Мытищи, Лобня, Долгопрудный, Пушкино"),
             ("Время", "60–90 минут, с 11:00 до 22:00"),
             ("Заказ", "от 1 500 ₽, бесплатно от 5 000 ₽")]
    y += 12 * MM
    for k, v in facts:
        rule(d, m, y, m + 150 * MM, LINE_DARK, 2)
        label(d, (m, y + 5 * MM), k, BRASS, 7.5)
        d.text((m + 38 * MM, y + 4 * MM), v, font=F(SANS, 10.5), fill=(220, 212, 198))
        y += 16 * MM

    qy = int(H * 0.56)
    rule(d, m, qy - 8 * MM, m + 30 * MM, (120, 104, 84), 2)
    quote = "Гости редко уезжают сразу.\nКто-то остаётся в отеле, кто-то — на завтрак."
    d.multiline_text((m, qy), quote, font=F(SERIF_I, 19), fill=BRASS_LT, spacing=14)

    rule(d, m, H - 78 * MM, W - m, LINE_DARK, 2)
    yb = H - 68 * MM
    label(d, (m, yb), "Контакты", BRASS, 7.5)
    d.text((m, yb + 7 * MM), "+7 905 584-69-10", font=F(SERIF, 26), fill=BONE)
    d.text((m, yb + 17 * MM), "д. Малое Ивановское, Центральная ул., 13", font=F(SANS, 9.5),
           fill=(200, 192, 178))
    d.text((m, yb + 24 * MM), "ежедневно 11:00–23:00 · банкеты — по договорённости",
           font=F(SANS, 9.5), fill=(200, 192, 178))
    return img


# ─────────────────────────────  3. УСЛОВИЯ  ─────────────────────────────
TERMS = [
    ("Зал и сервировка",
     "Зал, посуда, приборы и официанты на всё время банкета. Скатерти, салфетки и цвет — под ваш повод."),
    ("Тайминг",
     "Сбор гостей, подача блюд по вашей программе. Гуляем до двух ночи — по договорённости."),
    ("Бронь и депозит",
     "Дата закрепляется депозитом: сумма идёт в счёт банкета. До события остаток вносится по договору."),
    ("Отель для гостей",
     "Номера на территории — гостям не нужно уезжать. Завтрак включён, машину можно оставить до утра."),
    ("Программа и декор",
     "Ведущий, диджей, декор, торт, фейерверк. Своих подрядчиков пускаем — согласуем заранее."),
    ("Дети и парковка",
     "Детское меню и отдельная зона, парковка на территории. Вход с улицы, без лестниц и переходов."),
]


def terms_page():
    img, d = page(BONE)
    m = int(20 * MM)
    right = W - m

    label(d, (m, m), "03 · Условия", CLAY, 7.5)
    text(d, (m, m + 8 * MM), "Как проходит вечер", F(SERIF, 34), INK)
    d.text((m, m + 24 * MM), "Коротко о том, что входит в банкет и как мы работаем.",
           font=F(SERIF_I, 12), fill=MUTED)

    col_w = int(79 * MM)
    gap = int(11 * MM)
    top = m + 42 * MM
    step = 56 * MM

    for i, (title, text_) in enumerate(TERMS):
        col = i % 2
        row = i // 2
        x = m + col * (col_w + gap)
        y = top + row * step

        label(d, (x, y), "0%d" % (i + 1), BRASS, 7.5)
        d.text((x + 12 * MM, y - 4 * MM), title, font=F(SERIF, 16), fill=INK)
        para(d, x, y + 9 * MM, text_, F(SANS, 9), MUTED, col_w - int(12 * MM), 1.5)

    # что дальше
    yb = H - 62 * MM
    rule(d, m, yb, right, LINE, 3)
    d.text((m, yb + 10 * MM), "Дальше — встреча в зале", font=F(SERIF, 20), fill=INK)
    d.text((m, yb + 21 * MM),
           "Покажем рассадку, соберём смету под ваш стол и зафиксируем дату. Это бесплатно и ни к чему не обязывает.",
           font=F(SANS, 9), fill=MUTED)
    d.text((m, yb + 30 * MM), "+7 905 584-69-10", font=F(SERIF, 17), fill=CLAY)

    d.text((m, H - m), "Точные условия — депозит, сроки и отмену — фиксируем в договоре.",
           font=F(SANS, 8), fill=MUTED)
    return img


def main():
    os.makedirs("assets/menu", exist_ok=True)
    os.makedirs("_preview", exist_ok=True)

    pages = [cover(), sets_page(), terms_page(),
             kitchen_page(0), kitchen_page(1), kitchen_page(2), delivery_page()]

    for i, p in enumerate(pages, 1):
        p.resize((int(W / 3.4), int(H / 3.4)), Image.LANCZOS).save(f"_preview/s{i}.png")

    pages[0].save("assets/menu/normans-menu.pdf", save_all=True,
                  append_images=pages[1:], resolution=DPI, quality=90)
    size = os.path.getsize("assets/menu/normans-menu.pdf")
    print("PDF:", round(size / 1024 / 1024, 2), "МБ,", len(pages), "страниц")


if __name__ == "__main__":
    main()
