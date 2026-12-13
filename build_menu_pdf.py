# -*- coding: utf-8 -*-
"""Банкетное предложение «Норманс Холл» — A4, 4 страницы: обложка, столы, условия, доставка."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageOps

DPI = 300
MM = DPI / 25.4
W, H = int(210 * MM), int(297 * MM)

INK = (20, 18, 15)
BONE = (243, 237, 226)
CLAY = (162, 90, 60)
BRASS = (180, 146, 98)
BRASS_LT = (211, 185, 139)
MUTED = (107, 97, 87)
LINE = (200, 188, 170)
LINE_DARK = (62, 56, 47)

F = "C:/Windows/Fonts/"
SERIF, SERIF_I = F + "constan.ttf", F + "constani.ttf"
SANS = F + "segoeui.ttf"

_cache = {}


def font(path, pt):
    key = (path, pt)
    if key not in _cache:
        _cache[key] = ImageFont.truetype(path, int(round(pt * DPI / 72)))
    return _cache[key]


def page(bg):
    img = Image.new("RGB", (W, H), bg)
    return img, ImageDraw.Draw(img)


def text(d, xy, s, f, fill, tracking=0):
    x, y = xy
    if not tracking:
        d.text((x, y), s, font=f, fill=fill)
        return
    for ch in s:
        d.text((x, y), ch, font=f, fill=fill)
        x += d.textlength(ch, font=f) + tracking


def wrap(d, s, f, max_w):
    words, lines, cur = s.split(), [], ""
    for w in words:
        probe = (cur + " " + w).strip()
        if d.textlength(probe, font=f) <= max_w or not cur:
            cur = probe
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def para(d, x, y, s, f, fill, max_w, leading=1.5):
    h = f.size * leading
    lines = wrap(d, s, f, max_w)
    for i, line in enumerate(lines):
        d.text((x, y + i * h), line, font=f, fill=fill)
    return y + len(lines) * h


def rule(d, x1, y, x2, fill=LINE, width=1):
    d.rectangle([x1, y, x2, y + width], fill=fill)


def label(d, xy, s, fill, pt=8, tracking=None):
    f = font(SANS, pt)
    tr = tracking if tracking is not None else pt * DPI / 72 * 0.22
    text(d, xy, s.upper(), f, fill, tr)


# ───────────── обложка ─────────────
def cover():
    photo = Image.open("assets/img/hero.jpg").convert("RGB")
    bg = ImageOps.fit(photo, (W, H), method=Image.LANCZOS, centering=(0.5, 0.42))

    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for y in range(H):
        t = y / H
        sd.line([(0, y), (W, y)], fill=(12, 10, 8, int(255 * (0.30 + 0.55 * t ** 1.5))))
    bg = Image.alpha_composite(bg.convert("RGBA"), shade).convert("RGB")

    d = ImageDraw.Draw(bg)
    m = int(16 * MM)
    d.rectangle([m, m, W - m, H - m], outline=(150, 138, 120), width=2)

    label(d, (m + 12 * MM, m + 12 * MM), "Мытищи · Дмитровское шоссе · 25 км от МКАД",
          (208, 192, 166), 7.5)

    base = H - m - 12 * MM
    d.text((m + 12 * MM, base - 74 * MM), "Норманс Холл", font=font(SERIF, 58), fill=BONE)
    rule(d, m + 12 * MM, base - 56 * MM, W - m - 12 * MM, (150, 138, 120), 2)
    d.text((m + 12 * MM, base - 48 * MM), "Банкетное меню", font=font(SERIF_I, 38), fill=BRASS_LT)
    label(d, (m + 14 * MM, base - 32 * MM), "осень — зима 2026 / 27", (196, 186, 168), 7.5)

    d.text((m + 12 * MM, base - 4 * MM),
           "д. Малое Ивановское, 10   ·   +7 905 584-69-10",
           font=font(SANS, 9), fill=(214, 206, 192))
    return bg


# ───────────── столы ─────────────
SETS = [
    ("01", "Банкетное предложение №1", "дневной стол", "5 500", [
        ("Холодные закуски", "без ограничений"),
        ("Салаты", "3 на выбор"),
        ("Горячие закуски", "1 на выбор"),
        ("Горячие блюда", "3 на выбор"),
        ("Гарниры", "2 на выбор"),
        ("Напитки", "без ограничений"),
    ]),
    ("02", "Банкетное предложение №2", "вечерний стол", "6 500", [
        ("Холодные закуски", "без ограничений"),
        ("Салаты", "3 на выбор"),
        ("Горячие закуски", "2 на выбор"),
        ("Горячие блюда", "3 на выбор"),
        ("Гарниры", "3 на выбор"),
        ("Напитки", "без ограничений"),
    ]),
    ("03", "Банкетное предложение №3", "долгий вечер", "7 500", [
        ("Холодные закуски", "без ограничений"),
        ("Салаты", "3 на выбор"),
        ("Горячие закуски", "2 на выбор"),
        ("Горячие блюда", "3 на выбор"),
        ("Гарниры", "3 на выбор"),
        ("Напитки", "без ограничений"),
        ("Вино", "1 бутылка на стол"),
        ("Мороженое", "бесплатно"),
    ]),
]


def sets_page():
    img, d = page(BONE)
    m = int(20 * MM)
    right = W - m

    label(d, (m, m), "02 · Банкеты", CLAY, 7.5)
    text(d, (m, m + 8 * MM), "Три предложения", font(SERIF, 38), fill=INK)
    d.text((m, m + 22 * MM), "Состав собираете сами: холодное и напитки без ограничений, горячее — по выбору.",
           font=font(SERIF_I, 12), fill=MUTED)

    y = m + 28 * MM
    for num, name, sub, price, rules in SETS:
        rule(d, m, y, right, LINE, 3)
        y += 8 * MM

        label(d, (m, y + 1 * MM), num, BRASS, 7.5)
        d.text((m + 12 * MM, y - 4 * MM), name, font=font(SERIF, 19), fill=INK)
        d.text((m + 12 * MM, y + 6 * MM), sub, font=font(SERIF_I, 10), fill=MUTED)
        d.text((right, y - 5 * MM), price, font=font(SERIF, 24), fill=CLAY, anchor="ra")
        d.text((right, y + 6 * MM), "₽ на гостя", font=font(SANS, 8), fill=MUTED, anchor="ra")

        ry = y + 20 * MM
        for k, v in rules:
            d.text((m, ry), k, font=font(SANS, 9.5), fill=INK)
            d.text((right, ry), v, font=font(SANS, 9.5), fill=INK, anchor="ra")
            kw = d.textlength(k, font=font(SANS, 9.5))
            vw = d.textlength(v, font=font(SANS, 9.5))
            if kw + 12 * MM < right - vw - 4 * MM:
                x = m + kw + 4 * MM
                while x < right - vw - 6 * MM:
                    d.ellipse([x, ry + 10, x + 3, ry + 13], fill=(198, 188, 170))
                    x += 5 * MM
            ry += 6.9 * MM

        y = ry + 5 * MM

    rule(d, m, y, right, LINE, 3)
    d.text((m, y + 6 * MM), "от 20 гостей · минимальный банкет и депозит уточняются на встрече",
           font=font(SANS, 8.5), fill=MUTED)
    return img


# ───────────── условия ─────────────
TERMS = [
    ("Зал и сервировка", "Зал, посуда, приборы и официанты на всё время банкета. Скатерти и цвет — под ваш повод."),
    ("Тайминг", "Сбор гостей, подача блюд по вашей программе. Гуляем до двух ночи — по договорённости."),
    ("Бронь и депозит", "Дата закрепляется депозитом: сумма идёт в счёт банкета, остаток вносится по договору."),
    ("Гостиница", "Номера на территории — гостям не нужно уезжать. Завтрак включён, машину можно оставить до утра."),
    ("Программа и декор", "Ведущий, диджей, декор, торт, фейерверк. Своих подрядчиков пускаем — согласуем заранее."),
    ("Дети и парковка", "Детское меню и отдельная зона, парковка на территории. Вход с улицы, без лестниц."),
]


def terms_page():
    img, d = page(BONE)
    m = int(20 * MM)
    right = W - m

    label(d, (m, m), "03 · Условия", CLAY, 7.5)
    text(d, (m, m + 8 * MM), "Как проходит вечер", font(SERIF, 34), fill=INK)
    d.text((m, m + 24 * MM), "Коротко о том, что входит в банкет и как мы работаем.",
           font=font(SERIF_I, 12), fill=MUTED)

    col_w, gap, top, step = int(79 * MM), int(11 * MM), m + 42 * MM, 56 * MM
    for i, (title, body) in enumerate(TERMS):
        x = m + (i % 2) * (col_w + gap)
        y = top + (i // 2) * step
        label(d, (x, y), "0%d" % (i + 1), BRASS, 7.5)
        d.text((x + 12 * MM, y - 4 * MM), title, font=font(SERIF, 16), fill=INK)
        para(d, x, y + 9 * MM, body, font(SANS, 9), MUTED, col_w - int(12 * MM), 1.5)

    yb = H - 62 * MM
    rule(d, m, yb, right, LINE, 3)
    d.text((m, yb + 10 * MM), "Дальше — встреча в зале", font=font(SERIF, 20), fill=INK)
    d.text((m, yb + 21 * MM),
           "Покажем рассадку, соберём смету под ваш стол и зафиксируем дату. Это бесплатно и ни к чему не обязывает.",
           font=font(SANS, 9), fill=MUTED)
    d.text((m, yb + 30 * MM), "+7 905 584-69-10", font=font(SERIF, 17), fill=CLAY)
    d.text((m, H - m), "Точные условия — депозит, сроки и отмену — фиксируем в договоре.",
           font=font(SANS, 8), fill=MUTED)
    return img


# ───────────── доставка ─────────────
def delivery_page():
    img, d = page(INK)
    m = int(20 * MM)

    label(d, (m, m), "04 · Доставка", BRASS, 7.5)
    text(d, (m, m + 8 * MM), "Тот же мангал,", font(SERIF, 40), fill=BONE)
    text(d, (m, m + 21 * MM), "у вас дома", font(SERIF, 40), fill=BONE)

    y = m + 40 * MM
    para(d, m, y, "Готовим банкетные блюда и на вынос: шашлык, плов, хачапури, салаты и пиццу. "
                  "Привозим горячим, в закрытой посуде.", font(SERIF, 13), (200, 192, 178), int(118 * MM), 1.55)

    y += 12 * MM
    for k, v in (("Зона", "радиус 15 км: Лобня, Федоскино, Марфино"),
                 ("Время", "60–90 минут, с 11:00 до 22:00"),
                 ("Заказ", "от 1 500 ₽, бесплатно от 5 000 ₽")):
        rule(d, m, y, m + 150 * MM, LINE_DARK, 2)
        label(d, (m, y + 5 * MM), k, BRASS, 7.5)
        d.text((m + 38 * MM, y + 4 * MM), v, font=font(SANS, 10.5), fill=(220, 212, 198))
        y += 16 * MM

    qy = int(H * 0.56)
    rule(d, m, qy - 8 * MM, m + 30 * MM, (120, 104, 84), 2)
    d.multiline_text((m, qy), "Гости редко уезжают сразу.\nКто-то остаётся в гостинице, кто-то — на завтрак.",
                     font=font(SERIF_I, 19), fill=BRASS_LT, spacing=14)

    rule(d, m, H - 78 * MM, W - m, LINE_DARK, 2)
    yb = H - 68 * MM
    label(d, (m, yb), "Контакты", BRASS, 7.5)
    d.text((m, yb + 7 * MM), "+7 905 584-69-10", font=font(SERIF, 26), fill=BONE)
    d.text((m, yb + 17 * MM), "д. Малое Ивановское, 10", font=font(SANS, 9.5), fill=(200, 192, 178))
    d.text((m, yb + 24 * MM), "ежедневно 11:00–23:00 · банкеты — по договорённости",
           font=font(SANS, 9.5), fill=(200, 192, 178))
    return img


def main():
    os.makedirs("assets/menu", exist_ok=True)
    os.makedirs("_preview", exist_ok=True)

    pages = [cover(), sets_page(), terms_page(), delivery_page()]
    for i, p in enumerate(pages, 1):
        p.resize((int(W / 3.4), int(H / 3.4)), Image.LANCZOS).save(f"_preview/s{i}.png")

    pages[0].save("assets/menu/normans-menu.pdf", save_all=True,
                  append_images=pages[1:], resolution=DPI, quality=90)
    print("PDF:", round(os.path.getsize("assets/menu/normans-menu.pdf") / 1024 / 1024, 2), "МБ,",
          len(pages), "страницы")


if __name__ == "__main__":
    main()
