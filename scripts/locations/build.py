#!/usr/bin/env python3
"""Build data/syria-locations.json from data/sources/*.csv.

Run: python3 scripts/locations/build.py
Hierarchy: governorate > city (one per OCHA subdistrict, named after its main
town) > neighborhood | village. Corrections and renames live in this file.
"""
import collections
import csv
import json
import math
import pathlib
import re
import unicodedata

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "data" / "sources"
OUT = ROOT / "data" / "syria-locations.json"

GOVERNORATE = {  # pcode: (id, Arabic, English)
    "SY01": ("damascus", "دمشق", "Damascus"),
    "SY03": ("rif-dimashq", "ريف دمشق", "Rif Dimashq"),
    "SY02": ("aleppo", "حلب", "Aleppo"),
    "SY04": ("homs", "حمص", "Homs"),
    "SY05": ("hama", "حماة", "Hama"),
    "SY06": ("latakia", "اللاذقية", "Latakia"),
    "SY10": ("tartus", "طرطوس", "Tartus"),
    "SY07": ("idlib", "إدلب", "Idlib"),
    "SY12": ("daraa", "درعا", "Daraa"),
    "SY13": ("as-suwayda", "السويداء", "As-Suwayda"),
    "SY14": ("quneitra", "القنيطرة", "Quneitra"),
    "SY09": ("deir-ez-zor", "دير الزور", "Deir ez-Zor"),
    "SY11": ("raqqa", "الرقة", "Raqqa"),
    "SY08": ("al-hasakah", "الحسكة", "Al-Hasakah"),
}

# Subdistricts whose official name is not the name people use for the town.
CITY = {
    "SY020000": ("حلب", "Aleppo"),
    "SY040100": ("حمص", "Homs"),
    "SY060000": ("اللاذقية", "Latakia"),
    "SY070000": ("إدلب", "Idlib"),
    "SY080000": ("الحسكة", "Al-Hasakah"),
    "SY100000": ("طرطوس", "Tartus"),
    "SY110100": ("الرقة", "Raqqa"),
    "SY120000": ("درعا", "Daraa"),
    "SY130000": ("السويداء", "As-Suwayda"),
    "SY090100": ("دير الزور", "Deir ez-Zor"),
    "SY110300": ("الطبقة", "Al-Tabqa"),
    "SY030900": ("داريا", "Darayya"),
    "SY020500": ("منبج", "Manbij"),
    "SY020600": ("عين العرب (كوباني)", "Ain al-Arab (Kobani)"),
    "SY020601": ("الشيوخ", "Shuyukh"),
    "SY080002": ("الشدادي", "Al-Shaddadi"),
    "SY070005": ("معرة مصرين", "Maarrat Misrin"),
}

# Spelling of subdistrict names: OCHA drops the article or a hamza.
CITY_SPELLING = {
    "أتارب": "الأتارب", "اعزاز": "أعزاز", "اخترين": "أخترين",
    "عريمة": "العريمة", "دانا": "الدانا", "احسم": "إحسم",
    "كفر نبل": "كفرنبل", "ازرع": "إزرع", "درباسية": "الدرباسية",
    "قحطانية": "القحطانية", "جوادية": "الجوادية", "يعربية": "اليعربية",
    "دريكيش": "الدريكيش", "عشارة": "العشارة", "بصيرة": "البصيرة",
    "سوسة": "السوسة", "كسرة": "الكسرة", "صور": "الصور",
    "كريمة": "الكريمة", "صفصافة": "الصفصافة", "سبة": "السبة",
    "قمصية": "القمصية", "قورقينا": "قورقنيا", "دالية": "الدالية", "مزيريب": "المزيريب",
    "صبورة": "الصبورة", "تلسلحب": "تل سلحب", "سودا خوابي": "السودا خوابي",
}

# Places renamed after December 2024, with the evidence in data/README.md.
RENAMED = {
    ("quneitra", "البعث"): ("السلام", "Al Salam"),
    ("hama", "البعث"): ("الكرامة", "Al Karama"),
    ("rif-dimashq", "ضاحية الأسد"): ("ضاحية الشام", "Dahiyat Al Sham"),
    ("rif-dimashq", "قرى الأسد"): ("قرى الشام", "Qura Al Sham"),
    ("latakia", "جامعة تشرين"): ("جامعة اللاذقية", "Latakia University"),
}

# Everyday local name used in place of a name honouring the former regime.
LOCAL_NAME = {
    ("rif-dimashq", "مدينة الشهيد باسل الأسد العمالية بعدرا"):
        ("عدرا العمالية", "Adra Al Omaliyah"),
    ("latakia", "الباسل / اليابسة"): ("اليابسة", "Al Yabisah"),
    ("aleppo", "الأسد_آصلان كوي"): ("آصلان كوي", "Aslan Koy"),
    ("aleppo", "البعثية_كردوشان"): ("كردوشان", "Kardoushan"),
}

# Left out until their new names are known (listed in data/README.md).
OMITTED = {
    ("latakia", "الأسد"), ("latakia", "البعث"), ("daraa", "البعث"),
    ("daraa", "الشهيد باسل الأسد"), ("raqqa", "البعث"), ("aleppo", "الباسل"),
    ("idlib", "مزرعة الباسل"), ("tartus", "بساتين الأسد"),
}

NEIGHBORHOOD_SPELLING = {
    "aleppo": {
        "حيدرية": "الحيدرية", "خالدية": "الخالدية", "مشارقة": "المشارقة",
        "جميلية": "الجميلية", "كلاسة": "الكلاسة", "مرجة": "المرجة",
        "فردوس": "الفردوس", "صالحين": "الصالحين", "رصافة": "الرصافة",
        "حلوانية": "الحلوانية", "جابرية": "الجابرية", "عروبة": "العروبة",
        "بياضة": "البياضة", "شيخ سعيد": "الشيخ سعيد", "شيخ فارس": "الشيخ فارس",
        "شيخ خضر": "الشيخ خضر", "شيخ أبو بكر": "الشيخ أبو بكر",
        "تراب الحيلوك": "تراب الهلك", "هنانو": "مساكن هنانو",
        "قصطل مشط": "قسطل المشط", "صاجيليخان": "صاجليخان",
        "الألمه جي": "الألمجي", "بيت محب/ جديدة": "الجديدة (بيت محب)",
        "الراموسة/ المنطقة الصناعية": "الراموسة (المنطقة الصناعية)",
        "كرم ميسر": "كرم الميسر", "حي السريان": "السريان",
        "باب قنيصرين": "باب قنسرين", "سكن شبابي معصرانيه":
        "السكن الشبابي (المعصرانية)",
    },
    "homs": {"خالدية": "الخالدية"},
    "damascus": {
        "ساروجا": "ساروجة", "مأذنة الشحم": "مئذنة الشحم",
        "الحرية_ عش الورور": "عش الورور", "ضاحية دمر": "مشروع دمر",
    },
    "hama": {"صابونية": "الصابونية", "الحرية_ المحافظة": "المحافظة (الحرية)"},
    "deir-ez-zor": {
        "الثورة_ الجورة": "الجورة (الثورة)", "تشرين_ هرابش": "هرابش (تشرين)",
    },
    "tartus": {"المينة": "الميناء", "الجنوبي-الرادار": "الرادار (الجنوبي)"},
}

# Main town of a subdistrict where its spelling differs too much to match.
MAIN_TOWN = {
    "SY020601": "C2007",  # شيوخ تحتاني
    "SY060003": "C3519",  # عين البيضة
    "SY070005": "C3947",  # معر تمصرين
    "SY070304": "C4174",  # قورقانيا
    "SY080002": "C4446",  # الشدادة
    "SY080201": "C4639",  # تل حميس
}

YARMOUK = "C1002"  # a separate OCHA community inside the Damascus subdistrict


def read(name):
    with open(SRC / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def slug(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    text = re.sub(r"['`]", "", text.lower())
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def tidy(name):
    """'رسمي_محلي' and 'رسمي / محلي' become 'رسمي (محلي)'."""
    name = name.replace("ک", "ك").replace("ی", "ي")
    parts = [p.strip() for p in re.split(r"_+|/", name) if p.strip()]
    if len(parts) == 2 and "(" not in name:
        return f"{parts[0]} ({parts[1]})"
    return " ".join(name.replace("_", " ").split())


def key(name):
    """Compare spellings: ignore hamzas, article, spaces and punctuation."""
    name = re.sub("[أإآا]", "ا", name).replace("ة", "ه").replace("ى", "ي")
    words = re.findall("[ء-ي]+", name)
    return "".join(w[2:] if w.startswith("ال") and len(w) > 4 else w for w in words)


def number(value):
    return round(float(value), 5) if value else None


def distance(a, b):
    return math.hypot(a["lat"] - b["lat"], (a["lng"] - b["lng"]) * 0.82)


def corrected(gov, ar, en):
    for table in (RENAMED, LOCAL_NAME):
        if (gov, ar) in table:
            return table[gov, ar]
    return ar, en


def main():
    places = read("ocha-places.csv")
    kinds = collections.defaultdict(list)
    for p in places:
        kinds[p["kind"]].append(p)

    govs, cities, children = [], [], []
    for pcode, (gid, ar, en) in GOVERNORATE.items():
        g = next(p for p in kinds["governorate"] if p["pcode"] == pcode)
        govs.append(dict(id=gid, parentId=None, type="governorate", nameAr=ar,
                         nameEn=en, lat=number(g["lat"]), lng=number(g["lng"])))

    communities = collections.defaultdict(list)
    for c in kinds["community"]:
        communities[c["parent_pcode"]].append(c)

    city_by_adm3, city_by_community, absorbed = {}, {}, {}
    for s in kinds["subdistrict"]:
        gid = GOVERNORATE[s["pcode"][:4]][0]
        ar = re.sub(r"^مركز\s*", "", s["name_ar"])
        ar, en = CITY.get(s["pcode"], (CITY_SPELLING.get(ar, ar), s["name_en"]))
        members = communities[s["pcode"]]
        target = key(re.sub(r"\(.*\)", "", ar))
        same = [c for c in members if c["pcode"] == MAIN_TOWN.get(s["pcode"])]
        same = same or [c for c in members if key(c["name_ar"]) == target]
        same = same or [c for c in members if target in
                        {key(p) for p in re.split("[_/]", c["name_ar"])}]
        main_town = same[0] if len(same) == 1 else None
        at = main_town or s
        city = dict(id=f"{gid}-{slug(en)}", parentId=gid, type="city", nameAr=ar,
                    nameEn=en, lat=number(at["lat"]), lng=number(at["lng"]),
                    pcode=s["pcode"])
        cities.append(city)
        city_by_adm3[s["pcode"]] = city
        if main_town:
            absorbed[main_town["pcode"]] = city
            city_by_community[main_town["pcode"]] = city
    yarmouk = next(c for c in kinds["community"] if c["pcode"] == YARMOUK)
    city = dict(id="damascus-yarmouk", parentId="damascus", type="city",
                nameAr="مخيم اليرموك", nameEn="Yarmouk Camp",
                lat=number(yarmouk["lat"]), lng=number(yarmouk["lng"]),
                pcode=YARMOUK)
    cities.append(city)
    absorbed[YARMOUK] = city_by_community[YARMOUK] = city

    def add(kind, city, ar, en, lat, lng, pcode):
        children.append(dict(
            id=f"{city['id']}-{slug(en)}", parentId=city["id"], type=kind,
            nameAr=ar, nameEn=en or None, lat=number(lat), lng=number(lng),
            pcode=pcode))

    for n in kinds["neighborhood"]:
        gid, ar = GOVERNORATE[n["adm3_pcode"][:4]][0], n["name_ar"]
        if (gid, ar) in OMITTED:
            continue
        city = city_by_community[n["parent_pcode"]]
        new, en = corrected(gid, ar, n["name_en"])
        new = NEIGHBORHOOD_SPELLING.get(gid, {}).get(new, new)
        add("neighborhood", city, tidy(new), en, n["lat"], n["lng"], n["pcode"])

    known = {(c["parentId"], key(c["nameAr"])) for c in children}
    for n in read("extra-neighborhoods.csv"):
        city = city_by_adm3[n["adm3_pcode"]]
        if (city["id"], key(n["name_ar"])) in known:
            continue
        known.add((city["id"], key(n["name_ar"])))
        add("neighborhood", city, n["name_ar"], n["name_en"], n["lat"], n["lng"],
            "")

    for c in kinds["community"] + read("extra-villages.csv"):
        gid, ar = GOVERNORATE[c["adm3_pcode"][:4]][0], c["name_ar"]
        if c["pcode"] in absorbed or (gid, ar) in OMITTED:
            continue
        new, en = corrected(gid, ar, c["name_en"])
        add("village", city_by_adm3[c["adm3_pcode"]], tidy(new), en, c["lat"],
            c["lng"], c["pcode"])

    # Same Arabic name twice under one city: say which other place it is near.
    groups = collections.defaultdict(list)
    for c in children:
        groups[c["parentId"], c["nameAr"]].append(c)
    city_names = {(c["id"], c["nameAr"]) for c in cities}
    clashes = [c for k, g in groups.items() if len(g) > 1 or k in city_names
               for c in g]
    clashing = {id(c) for c in clashes}
    suffix, used = {}, set()
    for c in clashes:
        others = [o for o in children
                  if o["parentId"] == c["parentId"] and id(o) not in clashing
                  and o["type"] == "village" and o["lat"] is not None
                  and (o["id"], c["nameAr"]) not in used]
        if c["type"] == "village" and others:
            near = min(others, key=lambda o: distance(o, c))
            used.add((near["id"], c["nameAr"]))
            suffix[id(c)] = f" - قرب {re.sub(r' [(].*', '', near['nameAr'])}"
    for c in clashes:
        c["nameAr"] += suffix.get(id(c), "")

    # Ids: when two places share a slug, all of them carry their OCHA code.
    rows = govs + cities + children
    count = collections.Counter(r["id"] for r in rows)
    for r in rows:
        if count[r["id"]] > 1 and r.get("pcode"):
            r["id"] += "-" + r["pcode"].lower()
    check(rows, govs)

    order = {t: i for i, t in enumerate(
        ("governorate", "city", "neighborhood", "village"))}
    rows[len(govs):] = sorted(rows[len(govs):], key=lambda r: (
        order[r["type"]], r["parentId"], r["nameAr"], r["id"]))
    with open(ROOT / "data" / "syria-locations-pcodes.csv", "w",
              encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["id", "ocha_pcode"])
        w.writerows((r["id"], r["pcode"]) for r in rows if r.get("pcode"))
    lines = [json.dumps({k: v for k, v in r.items() if k != "pcode"},
                        ensure_ascii=False) for r in rows]
    OUT.write_text("[\n" + ",\n".join(lines) + "\n]\n", encoding="utf-8")
    print(dict(collections.Counter(r["type"] for r in rows)), "total", len(rows))


def check(rows, govs):
    by_id = {r["id"]: r for r in rows}
    assert len(govs) == 14 and len(by_id) == len(rows), "duplicate id"
    names = collections.Counter((r["parentId"], r["nameAr"]) for r in rows)
    assert not [n for n, c in names.items() if c > 1], [
        n for n, c in names.items() if c > 1]
    parent_type = {"governorate": None, "city": "governorate",
                   "neighborhood": "city", "village": "city"}
    for r in rows:
        assert re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", r["id"]), r
        assert re.search("[ء-ي]", r["nameAr"]), r
        parent = by_id[r["parentId"]]["type"] if r["parentId"] else None
        assert parent == parent_type[r["type"]], r
        if r["lat"] is not None:
            assert 32.2 < r["lat"] < 37.5 and 35.5 < r["lng"] < 42.5, r


if __name__ == "__main__":
    main()
