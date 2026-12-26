"""Collect named capital-area waterways from OpenStreetMap for offline builds."""
import argparse
import hashlib
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENDPOINT = "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
OUTPUT = ROOT / "scripts/capitals/water-osm-inputs.json"

# Bounded queries select complete OSM ways, not cropped fragments.
QUERIES = [
    ("full-berlin", "river", "Spree|Müggelspree", "50.7,11.8,53.0,15.2"),
    ("extra-berlin", "river", "Havel|Dahme", "51.5,11.5,54.0,14.6"),
    ("full-paris", "river", "La Seine|Seine", "47.0,-0.5,50.0,5.0"),
    ("extra-paris", "river", "La Marne|Marne", "47.0,2.0,49.5,6.0"),
    ("full-vienna", "river", "Donau", "47.7,7.8,49.2,17.2"),
    ("extra-vienna", "river|canal", "Donaukanal|Wien", "48.05,15.8,48.4,16.7"),
    ("full-rome", "river", "Tevere|Fiume Tevere", "41.6,12.1,44.1,13.0"),
    ("extra-rome", "river", "Aniene|Fiume Aniene", "41.8,12.4,42.1,13.4"),
    ("full-madrid", "river", "Río Manzanares", "40.1,-4.1,40.95,-3.3"),
]

# Follow each river's mapped main stream, including unnamed lake centerlines
# and canal segments that cannot be found by a simple name/tag query.
RELATIONS = [
    ("Spree", 390274, "Spree", None),
    ("Havel", 390306, "Havel", None),
    ("Dahme", 410654, "Dahme", None),
    ("Seine", 962076, "La Seine", None),
    ("Marne", 1075837, "La Marne", None),
    ("Danube", 89652, "Donau", "47.7,7.8,49.2,17.2"),
    ("ViennaRiver", 2105845, "Wien", None),
    ("Tiber", 1827384, "Tevere", None),
    ("Aniene", 2069637, "Aniene", None),
    ("Manzanares", 3618224, "Río Manzanares", None),
]

ADDITIONAL = [
    ("Vltava", 1730536, "Vltava", None),
    ("Wisla", 34392, "Wisła", None),
    ("DanubeMore", 89652, "Donau", "45.5,16.0,49.5,23.5"),
    ("Tejo", None, "Rio Tejo", "38,-10,41,-6"),
]


def fetch(query):
    url = ENDPOINT + "?" + urllib.parse.urlencode({"data": query})
    for attempt in range(5):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "TerraDeck water data collector"})
            with urllib.request.urlopen(request, timeout=120) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError):
            if attempt == 4:
                raise
            time.sleep(2 * (attempt + 1))
    raise RuntimeError("OSM collection failed")


def collect(directory, additional_only):
    previous = json.loads(OUTPUT.read_text()) if additional_only else {"sources": [], "ways": []}
    sources = previous["sources"]
    ways = {way["id"]: way for way in previous["ways"]}

    def add_way(element, name):
        coords = [[p["lon"], p["lat"]] for p in element["geometry"]]
        if len(coords) < 2:
            raise ValueError(f"Invalid geometry for OSM way {element['id']}")
        way = {"id": element["id"], "name": name, "coordinates": coords}
        existing = ways.get(element["id"])
        if existing is not None and existing["coordinates"] != coords:
            raise ValueError(f"Conflicting OSM geometry for way {element['id']}")
        if existing is None:
            ways[element["id"]] = way

    for label, waterway, names, bounds in ([] if additional_only else QUERIES):
        waterway_filter = '[waterway=river]' if waterway == "river" else f'[waterway~"^({waterway})$"]'
        if label == "full-vienna":
            name_filter = "[name=Donau]"
        elif label == "full-madrid":
            name_filter = '[name="Río Manzanares"]'
        else:
            name_filter = f'[name~"^({names})$"]'
        query = f"[out:json][timeout:90];way{waterway_filter}{name_filter}({bounds});out geom;"
        content = (directory / f"terradeck-{label}.json").read_bytes() if directory else fetch(query)
        data = json.loads(content)
        elements = data["elements"]
        if not elements:
            raise ValueError(f"No OpenStreetMap ways returned for {label}")
        for element in elements:
            tags = element["tags"]
            if (element["type"] != "way" or not re.fullmatch(names, tags["name"])
                    or not re.fullmatch(waterway, tags["waterway"])):
                raise ValueError(f"Unexpected OpenStreetMap way in {label}")
            add_way(element, tags["name"])
        sources.append({
            "label": label, "endpoint": ENDPOINT, "query": query,
            "osmTimestamp": data["osm3s"]["timestamp_osm_base"],
            "responseSha256": hashlib.sha256(content).hexdigest(),
            "wayCount": len(elements),
        })
    for label, relation_id, name, bounds in ([] if additional_only else RELATIONS):
        info_query = f"[out:json][timeout:60];rel({relation_id});out body;"
        suffix = f"({bounds})" if bounds else ""
        geometry_query = f"[out:json][timeout:90];rel({relation_id});way(r){suffix};out geom;"
        info = ((directory / f"terradeck-relinfo-{relation_id}.json").read_bytes()
                if directory else fetch(info_query))
        content = ((directory / f"terradeck-rel-{label}.json").read_bytes()
                   if directory else fetch(geometry_query))
        relation_data, data = json.loads(info), json.loads(content)
        relation = relation_data["elements"][0]
        if relation["id"] != relation_id:
            raise ValueError(f"Unexpected relation for {label}")
        main_ids = {member["ref"] for member in relation["members"]
                    if member["type"] == "way" and member["role"] == "main_stream"}
        main = [element for element in data["elements"] if element["id"] in main_ids]
        if not main:
            raise ValueError(f"No main-stream ways returned for {label}")
        for element in main:
            add_way(element, name)
        sources.append({
            "label": f"relation-{label}", "endpoint": ENDPOINT,
            "query": geometry_query, "relationQuery": info_query,
            "osmTimestamp": data["osm3s"]["timestamp_osm_base"],
            "relationTimestamp": relation_data["osm3s"]["timestamp_osm_base"],
            "responseSha256": hashlib.sha256(content).hexdigest(),
            "relationResponseSha256": hashlib.sha256(info).hexdigest(),
            "wayCount": len(main),
        })
    for label, relation_id, name, bounds in ADDITIONAL:
        if relation_id:
            suffix = f"({bounds})" if bounds else ""
            query = f"[out:json][timeout:90];rel({relation_id});out body;way(r){suffix};out geom;"
        else:
            query = f'[out:json][timeout:90];way[waterway=river][name="{name}"]({bounds});out geom;'
        content = ((directory / f"terradeck-{label}-new.json").read_bytes()
                   if directory else fetch(query))
        data = json.loads(content)
        if relation_id:
            relations = [e for e in data["elements"] if e["type"] == "relation" and e["id"] == relation_id]
            if len(relations) != 1:
                raise ValueError(f"Missing relation for {label}")
            main_ids = {m["ref"] for m in relations[0]["members"]
                        if m["type"] == "way" and m["role"] == "main_stream"}
            elements = [e for e in data["elements"] if e["type"] == "way" and e["id"] in main_ids]
        else:
            elements = [e for e in data["elements"] if e["type"] == "way" and e.get("tags", {}).get("name") == name]
        if not elements:
            raise ValueError(f"No OpenStreetMap ways returned for {label}")
        for element in elements:
            add_way(element, name)
        sources.append({
            "label": f"additional-{label}", "endpoint": ENDPOINT, "query": query,
            "osmTimestamp": data["osm3s"]["timestamp_osm_base"],
            "responseSha256": hashlib.sha256(content).hexdigest(),
            "wayCount": len(elements),
        })
    OUTPUT.write_text(json.dumps({
        "provider": "OpenStreetMap contributors",
        "licence": "ODbL-1.0",
        "licenceUrl": "https://opendatacommons.org/licenses/odbl/1-0/",
        "sources": sources,
        "ways": sorted(ways.values(), key=lambda way: way["id"]),
    }, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(f"Collected {len(ways)} OpenStreetMap ways")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, help="Use previously downloaded Overpass responses")
    parser.add_argument("--additional-only", action="store_true", help="Append the additional rivers to the existing snapshot")
    args = parser.parse_args()
    collect(args.input_dir, args.additional_only)
