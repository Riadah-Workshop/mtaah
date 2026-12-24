<div dir="rtl">

# بيانات المواقع في سوريا

`syria-locations.json` هو ملف المحافظات والمدن والأحياء والقرى الذي تقرأه تطبيقات متاح. لا يُعدَّل يدوياً: عدّل ملفات `sources/` أو قوائم التصحيح في `scripts/locations/build.py` ثم شغّل:

</div>

```bash
python3 scripts/locations/build.py
```

## Shape

A flat JSON array of `{id, parentId, type, nameAr, nameEn, lat, lng}`.

| type | parent | count |
|---|---|---|
| `governorate` | none | 14 |
| `city` | governorate | 273 |
| `neighborhood` | city | 556 |
| `village` | city | 7,686 |

- A `city` is an official subdistrict (ناحية) named after its main town, plus Yarmouk Camp. Smaller towns such as سقبا are `village` rows under it, so search should cover every level.
- 4 cities have no children: البطيحة، الحجر الأسود، الرحيبة، أرواد. The third picker must be optional.
- `lat` and `lng` are null for 70 neighborhoods.
- When two places share an id, both ids end in their OCHA code. When two villages in one city share an Arabic name, the name says what each is near.
- `syria-locations-pcodes.csv` maps ids to OCHA codes.

## Sources

| File | Source | Licence |
|---|---|---|
| `sources/ocha-places.csv` | UN OCHA Syria, common operational datasets: places updated to June 2024, neighborhoods 2020 ([HDX](https://data.humdata.org/dataset/cod-ab-syr)). Read from public copies in `omar6685/syria-address` and `hadabo/damascus`, not from HDX directly | CC BY 3.0 IGO |
| `sources/extra-neighborhoods.csv`, `osm:` rows | OpenStreetMap contributors, through Overture Maps 2026-12-16 | ODbL 1.0 |
| `sources/extra-neighborhoods.csv`, other rows | City articles on areq.net and marefa.org | names only |
| `sources/extra-villages.csv` | GeoNames, through `Open-Syria/data-geography` | CC BY 4.0 |

The apps must credit the sources, for example on the About page: "Location data: UN OCHA, © OpenStreetMap contributors, GeoNames". ODbL also asks that a published database derived from its rows stay under ODbL. Dropping the `osm:` rows and rebuilding removes that condition.

## Names changed since December 2024

| Old | New | Evidence |
|---|---|---|
| البعث (القنيطرة) | السلام | [Ministerial decision, August 2026](https://www.enabbaladi.net/821525/) |
| حي البعث (حماة) | الكرامة | same article |
| ضاحية الأسد (حرستا) | ضاحية الشام | [Syria Report](https://hlp.syria-report.com/) |
| قرى الأسد (الديماس) | قرى الشام | [Wikipedia](https://en.wikipedia.org/wiki/Qura_al-Assad) |
| جامعة تشرين (اللاذقية) | جامعة اللاذقية | [Syria TV](https://www.syria.tv/) |

Left out because no new name was found: حي الأسد وحي البعث (اللاذقية)، حي البعث وحي الشهيد باسل الأسد (درعا)، حي البعث (الرقة)، حي الباسل (حلب)، مزرعة الباسل (جسر الشغور)، بساتين الأسد (بانياس). To add one, put its new name in `RENAMED` and remove it from `OMITTED`.

## Known gaps

- Neighborhoods are official only for 12 governorate capitals and Yarmouk Camp. Another 13 cities, such as القامشلي and جرمانا, have partial lists from the extra sources. The rest, including دوما، داريا، سلمية، الرستن and البوكمال, have none yet.
- OpenStreetMap shows several hundred small villages and hamlets that OCHA does not list.
