"""Build the bundled prototype water overlay; requires Shapely 2.x.

Run with --collect to refresh pinned Natural Earth inputs; default is offline.
"""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

import shapely
from shapely.geometry import LineString, box, mapping, shape
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
REVISION = "ca96624a56bd078437bca8184e78163e5039ad19"
BASE = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/{REVISION}/geojson/"
COUNTRIES = {"CHE": "ch", "DEU": "de", "FRA": "fr", "AUT": "at", "ITA": "it", "ESP": "es",
             "PRT": "pt", "CZE": "cz", "SVK": "sk", "HUN": "hu", "POL": "pl",
             "NLD": "nl", "BEL": "be", "DNK": "dk", "SWE": "se", "NOR": "no",
             "FIN": "fi", "IRL": "ie", "GBR": "gb", "ISL": "is", "EST": "ee",
             "LVA": "lv", "LTU": "lt", "GRC": "gr", "SVN": "si", "HRV": "hr",
             "BIH": "ba", "SRB": "rs", "ROU": "ro", "BGR": "bg", "UKR": "ua",
             "MAR": "ma", "DZA": "dz", "TUN": "tn", "UGA": "ug", "MRT": "mr",
             "RWA": "rw", "ZMB": "zm", "ZWE": "zw", "MLI": "ml", "BFA": "bf",
             "NER": "ne", "TCD": "td", "NGA": "ng", "GHA": "gh", "TGO": "tg",
             "ETH": "et", "KEN": "ke", "ARM": "am", "GEO": "ge", "BWA": "bw",
             "LUX": "lu", "MKD": "mk", "ALB": "al", "MNE": "me", "MDA": "md", "BLR": "by",
             "AFG": "af", "PAK": "pk", "IND": "in", "NPL": "np", "BTN": "bt", "BGD": "bd",
             "CHN": "cn", "MNG": "mn", "KOR": "kr", "VNM": "vn", "LAO": "la", "KHM": "kh",
             "THA": "th", "MMR": "mm", "IRN": "ir", "IRQ": "iq", "JOR": "jo", "TUR": "tr",
             "SAU": "sa", "OMN": "om", "QAT": "qa", "ARE": "ae", "AZE": "az", "UZB": "uz",
             "RUS": "ru", "CAN": "ca", "USA": "us", "BRA": "br", "AUS": "au", "ARG": "ar",
             "KAZ": "kz", "COD": "cd", "MEX": "mx", "SDN": "sd", "LBY": "ly", "PER": "pe",
             "COL": "co", "TZA": "tz", "VEN": "ve", "NAM": "na", "MOZ": "mz", "CHL": "cl",
             "CAF": "cf", "SDS": "ss", "MDG": "mg", "TKM": "tm", "CMR": "cm", "PNG": "pg",
             "PRY": "py", "JPN": "jp", "PHL": "ph", "COG": "cg", "ECU": "ec", "NZL": "nz"}
ORIGINAL_COUNTRIES = {"CHE", "DEU", "FRA", "AUT", "ITA", "ESP", "PRT", "CZE", "SVK", "HUN", "POL"}
AFRICA_COUNTRIES = {"MAR", "DZA", "TUN", "UGA", "MRT", "RWA", "ZMB", "ZWE", "MLI",
                    "BFA", "NER", "TCD", "NGA", "GHA", "TGO", "ETH", "KEN", "BWA"}
ASIA_COUNTRIES = {"AFG", "PAK", "IND", "NPL", "BTN", "BGD", "CHN", "MNG", "KOR",
                  "VNM", "LAO", "KHM", "THA", "MMR", "IRN", "IRQ", "JOR", "TUR",
                  "SAU", "OMN", "QAT", "ARE", "AZE", "UZB"}
GLOBAL_COUNTRIES = {"RUS", "CAN", "USA", "BRA", "AUS", "ARG", "KAZ", "COD", "MEX",
                    "SDN", "LBY", "PER", "COL", "TZA", "VEN", "NAM", "MOZ", "CHL",
                    "CAF", "SDS", "MDG", "TKM", "CMR", "PNG", "PRY", "JPN", "PHL",
                    "COG", "ECU", "NZL"}
# Select major features by country rather than adding every small waterway.
EUROPE_SUPPLEMENT = {
    "ch": {
        "river": {"Aare", "Reuss", "Limmat"},
        "lake": {"Zürichsee", "Vierwaldstättersee", "Neuchâtel", "Bielersee",
                 "Thunersee", "Lago di Lugano - Ceresio", "Zugersee"},
    },
    "de": {
        "river": {"Neckar", "Ruhr", "Isar", "Saale", "Aller", "Lippe", "Fulda"},
        "lake": {"CHIEMSEE", "Starnberger See", "Ammersee", "Steinhuder Meer", "Plauer See"},
    },
    "fr": {
        "river": {"Saône", "Allier", "Cher", "Lot", "Adour", "Somme", "Vilaine", "Aude"},
        "lake": {"Lac du Bourget", "Lac d' Annecy", "Sainte-Croix"},
    },
    "at": {
        "river": {"Salzach", "Enns", "Traun", "Raab"},
        "lake": {"Neusiedlersee", "Attersee", "Traunsee", "Wörthersee"},
    },
    "it": {
        "river": {"Arno", "Piave", "Adda", "Oglio", "Tanaro", "Reno", "Volturno"},
        "lake": {"Lago d' Iseo", "Lago di Bolsena", "Trasimeno", "Lago di Bracciano"},
    },
    "es": {
        "river": {"Júcar", "Segura", "Turia", "Sil", "Pisuerga", "Genil",
                  "Tormes", "Henares", "Jalón", "Cinca"},
        "lake": set(),
    },
    "pt": {"river": {"Zêzere", "Sado", "Mondego", "Sorraia"}, "lake": set()},
    "cz": {"river": {"Eger", "Sázava", "Elbe", "Dyje"}, "lake": set()},
    "sk": {"river": {"Váh", "Hron", "Hornád", "Ipel"}, "lake": set()},
    "hu": {"river": {"Raab", "Zala", "Mosoni-Duna"}, "lake": {"Lake Tisza"}},
    "pl": {"river": {"Narew", "Bug", "San", "Pilica", "Noteć", "Dunajec"},
           "lake": {"Jezioro Łebsko", "Miedwie", "Gopło"}},
}
OSM_NAMES = {
    "Spree": "Spree", "Müggelspree": "Spree", "Havel": "Havel", "Dahme": "Dahme",
    "La Seine": "Seine", "Seine": "Seine", "La Marne": "Marne", "Marne": "Marne",
    "Donau": "Danube", "Donaukanal": "Danube Canal", "Wien": "Vienna River",
    "Tevere": "Tiber", "Fiume Tevere": "Tiber", "Aniene": "Aniene",
    "Fiume Aniene": "Aniene", "Río Manzanares": "Manzanares",
    "Vltava": "Vltava", "Wisła": "Vistula", "Rio Tejo": "Tagus",
}
REPLACED_BASE_RIVERS = {"Seine", "Danube", "Tiber", "Vltava", "Vistula"}
INPUTS = ROOT / "scripts/capitals/water-inputs.json"
OSM_INPUTS = ROOT / "scripts/capitals/water-osm-inputs.json"
PROVENANCE = ROOT / "scripts/capitals/water-provenance.json"
OUTPUT = ROOT / "src/data/generated/capital-water.json"
PORTUGAL_OUTPUT = ROOT / "src/data/generated/capital-portugal.json"
SCANDINAVIA_OUTPUT = ROOT / "src/data/generated/capital-scandinavia.json"


def download(name):
    url = BASE + name + ".geojson"
    with urllib.request.urlopen(url) as response:
        content = response.read()
    return json.loads(content), {
        "url": url, "sha256": hashlib.sha256(content).hexdigest(),
    }


def mainland(feature, iso):
    geometry = shape(feature["geometry"])
    # Exclude distant overseas territories (including French Guiana).
    parts = list(geometry.geoms) if geometry.geom_type == "MultiPolygon" else [geometry]
    if iso in GLOBAL_COUNTRIES:
        pass
    elif iso in ORIGINAL_COUNTRIES:
        parts = [part for part in parts if -10 < part.centroid.x < 26 and 35 < part.centroid.y < 56]
    elif iso in AFRICA_COUNTRIES:
        parts = [part for part in parts if -30 < part.centroid.x < 55 and -36 < part.centroid.y < 38]
    elif iso in {"ARM", "GEO"}:
        parts = [part for part in parts if 39 < part.centroid.x < 51 and 37 < part.centroid.y < 45]
    elif iso in ASIA_COUNTRIES:
        parts = [part for part in parts if 25 < part.centroid.x < 140 and 0 < part.centroid.y < 55]
    else:
        # European mainland and nearby islands, excluding remote overseas territories.
        parts = [part for part in parts if -30 < part.centroid.x < 45 and 34 < part.centroid.y < 72]
    if not parts:
        raise ValueError(f"No mainland geometry for {iso}")
    return unary_union(parts)


def collect():
    countries, country_source = download("ne_50m_admin_0_countries")
    detailed_countries, portugal_source = download("ne_10m_admin_0_countries")
    detailed = {feature["properties"]["ADM0_A3"]: feature for feature in detailed_countries["features"]
                if feature["properties"]["ADM0_A3"] in {"PRT", "DNK", "SWE"}}
    if set(detailed) != {"PRT", "DNK", "SWE"}:
        raise ValueError("Missing detailed country masks")
    selected = []
    for feature in countries["features"]:
        iso = feature["properties"]["ADM0_A3"]
        if iso in COUNTRIES:
            selected.append({
                "countryId": COUNTRIES[iso],
                "geometry": mapping(mainland(detailed.get(iso, feature), iso)),
            })
    if len(selected) != len(COUNTRIES):
        raise ValueError("Missing Natural Earth country masks")
    region = unary_union([shape(country["geometry"]) for country in selected])
    waters = []
    sources = [country_source, portugal_source]
    for layer, kind in [("ne_10m_rivers_lake_centerlines", "river"), ("ne_10m_lakes", "lake")]:
        data, source = download(layer)
        sources.append(source)
        for index, feature in enumerate(data["features"]):
            props = feature["properties"]
            rank = props.get("scalerank", 10)
            if rank > 8 or not shape(feature["geometry"]).intersects(region):
                continue
            waters.append({
                "id": f"{kind}-{index}",
                "properties": {
                    "kind": kind, "name": props.get("name_en") or props.get("name"),
                    "sourceName": props.get("name"), "scaleRank": rank,
                },
                "geometry": feature["geometry"],
            })
    masks = {c["countryId"]: shape(c["geometry"]) for c in selected}
    for layer, kind in [("ne_10m_rivers_europe", "river"), ("ne_10m_lakes_europe", "lake")]:
        data, source = download(layer)
        sources.append(source)
        for index, feature in enumerate(data["features"]):
            props = feature["properties"]
            name = props.get("name")
            geometry = shape(feature["geometry"])
            if not any(name in selections[kind] and geometry.intersects(masks[country])
                       for country, selections in EUROPE_SUPPLEMENT.items()):
                continue
            waters.append({
                "id": f"{kind}-eu-{index}",
                "properties": {
                    "kind": kind, "name": props.get("name"),
                    "sourceName": props.get("name"), "scaleRank": props.get("scalerank", 12),
                },
                "geometry": feature["geometry"],
            })
    INPUTS.write_text(json.dumps({"countries": selected, "water": waters}, separators=(",", ":")) + "\n")
    PROVENANCE.write_text(json.dumps({
        "provider": "Natural Earth", "revision": REVISION,
        "licence": "Public domain",
        "terms": "https://www.naturalearthdata.com/about/terms-of-use/",
        "sources": sources,
        "selection": "Selected 111 countries worldwide (50m, with region-specific masks for the original selection), with Portugal, Denmark and Sweden from 10m; rivers and lakes with scalerank <= 8, plus selected major features from the Natural Earth European supplement (scalerank 9-12).",
        "transformation": "Clip 10m water to the union of country masks; simplify at 0.005 degrees when valid; round to 4 decimal places or more when needed to preserve valid geometry; clockwise polygon exteriors for d3-geo.",
        "shapelyVersion": shapely.__version__,
    }, indent=2) + "\n")


def parts(geometry, kind):
    wanted = "LineString" if kind == "river" else "Polygon"
    if geometry.is_empty:
        return []
    if geometry.geom_type == wanted:
        return [orient(geometry, sign=-1) if wanted == "Polygon" else geometry]
    if hasattr(geometry, "geoms"):
        return [part for child in geometry.geoms for part in parts(child, kind)]
    return []


def rounded(value, digits=4):
    if isinstance(value, (tuple, list)):
        return [rounded(child, digits) for child in value]
    return round(value, digits)


if "--collect" in sys.argv:
    collect()
data = json.loads(INPUTS.read_text())
masks = {country["countryId"]: shape(country["geometry"]) for country in data["countries"]}
region = unary_union(list(masks.values()))
portugal_parts = parts(masks["pt"], "lake")
portugal_geometry = mapping(portugal_parts[0]) if len(portugal_parts) == 1 else {
    "type": "MultiPolygon",
    "coordinates": [mapping(part)["coordinates"] for part in portugal_parts],
}
portugal_geometry["coordinates"] = rounded(portugal_geometry["coordinates"])
if not shape(portugal_geometry).is_valid:
    raise ValueError("Invalid Portugal mainland geometry")
PORTUGAL_OUTPUT.write_text(json.dumps(portugal_geometry, separators=(",", ":")) + "\n")
scandinavia = {}
for code in ("dk", "se", "no"):
    country_parts = parts(masks[code].simplify(0.001, preserve_topology=True), "lake")
    geometry = mapping(country_parts[0]) if len(country_parts) == 1 else {
        "type": "MultiPolygon",
        "coordinates": [mapping(part)["coordinates"] for part in country_parts],
    }
    geometry["coordinates"] = rounded(geometry["coordinates"])
    if not shape(geometry).is_valid:
        raise ValueError(f"Invalid {code} geometry")
    scandinavia[code] = geometry
SCANDINAVIA_OUTPUT.write_text(json.dumps(scandinavia, separators=(",", ":")) + "\n")
features = []
for feature in data["water"]:
    original = shape(feature["geometry"])
    props = feature["properties"]
    if props["kind"] == "river" and props["name"] in REPLACED_BASE_RIVERS:
        if props["name"] != "Danube":
            continue
        # The detailed OSM selection ends near the Serbian border; retain the
        # Natural Earth downstream continuation instead of losing the lower Danube.
        original = original.intersection(box(19.4, -90, 180, 90))
        if original.is_empty:
            continue
    clip_region = region
    if props["kind"] == "river" and props["name"] in {"Tagus", "Tajo"}:
        clip_region = region.difference(masks["pt"])
    clipped = original.intersection(clip_region)
    simplified = clipped.simplify(0.005, preserve_topology=True)
    if simplified.is_valid:
        clipped = simplified
    components = parts(clipped, props["kind"])
    if not components:
        continue
    geometry = mapping(components[0]) if len(components) == 1 else {
        "type": "MultiLineString" if props["kind"] == "river" else "MultiPolygon",
        "coordinates": [mapping(component)["coordinates"] for component in components],
    }
    coordinates = geometry["coordinates"]
    for digits in range(4, 9):
        geometry["coordinates"] = rounded(coordinates, digits)
        final = shape(geometry)
        if not final.is_empty and final.is_valid:
            break
    else:
        raise ValueError(f"Invalid rounded geometry: {feature['id']}")
    features.append({
        "type": "Feature", "id": feature["id"],
        "properties": {
            **props,
            "countryIds": [country for country, mask in masks.items() if original.intersects(mask)],
        },
        "geometry": geometry,
    })

# Keep the detailed city rivers separate from Natural Earth; the original OSM
# ways and their source queries remain available in the offline snapshot.
osm = json.loads(OSM_INPUTS.read_text())
osm_groups = {}
for way in osm["ways"]:
    name = OSM_NAMES[way["name"]]
    osm_groups.setdefault(name, []).append(LineString(way["coordinates"]))
if set(osm_groups) != set(OSM_NAMES.values()):
    raise ValueError("The OpenStreetMap snapshot is missing a selected river")
for name, lines in osm_groups.items():
    original = unary_union(lines)
    clipped = original.intersection(region).simplify(0.0004, preserve_topology=True)
    components = parts(clipped, "river")
    if not components:
        raise ValueError(f"No in-country geometry for {name}")
    # Rounding can collapse short OSM junction segments to a single point.
    lines = []
    for component in components:
        coordinates = rounded(mapping(component)["coordinates"])
        distinct = [point for index, point in enumerate(coordinates)
                    if index == 0 or point != coordinates[index - 1]]
        if len(distinct) >= 2:
            lines.append(distinct)
    if not lines:
        raise ValueError(f"No usable rounded OSM geometry for {name}")
    geometry = {"type": "LineString", "coordinates": lines[0]} if len(lines) == 1 else {
        "type": "MultiLineString",
        "coordinates": lines,
    }
    if shape(geometry).is_empty or not shape(geometry).is_valid:
        raise ValueError(f"Invalid rounded OSM geometry: {name}")
    features.append({
        "type": "Feature", "id": f"osm-{name}",
        "properties": {
            "kind": "river", "name": name, "sourceName": name, "scaleRank": 0,
            "countryIds": [country for country, mask in masks.items() if original.intersects(mask)],
        },
        "geometry": geometry,
    })
features.sort(key=lambda feature: feature["properties"]["kind"] == "lake")
collection = {"type": "FeatureCollection", "features": features}
OUTPUT.parent.mkdir(parents=True, exist_ok=True)
OUTPUT.write_text(json.dumps(collection, ensure_ascii=False, separators=(",", ":")) + "\n")
print(f"Built {len(features)} water features ({OUTPUT.stat().st_size} bytes)")
