"""Pack, validate and retrieve JalWatch data snapshots using GitHub Releases."""

import argparse
import csv
import json
import math
import os
import re
import shutil
import tempfile
import zipfile
from datetime import date
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_SNAPSHOT_DIR = PROJECT_ROOT / "data" / "processed" / "snapshots"
RELEASE_TAG = "jalwatch-data"
ID_PATTERN = re.compile(r"\d{8}_\d{6}_\d{6}")
ASSET_PATTERN = re.compile(r"snapshot-(\d{8}_\d{6}_\d{6})\.zip")
REPO_PATTERN = re.compile(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+")
MAX_COMPRESSED_BYTES = 128 * 1024 * 1024
MAX_UNCOMPRESSED_BYTES = 512 * 1024 * 1024

GROUNDWATER_FILE = "groundwater_daily.csv"
WEATHER_FILE = "weather_daily.csv"
POINTER_FILE = "current_snapshot.json"
REQUIRED_COLUMNS = {
    GROUNDWATER_FILE: {
        "station_id", "date", "groundwater_depth_m", "observation_count",
        "observation_span_hours", "quality_pass",
    },
    WEATHER_FILE: {
        "grid_latitude", "grid_longitude", "date", "precipitation_mm",
    },
}


def snapshot_id(manifest):
    value = manifest.get("snapshot_id")
    if not isinstance(value, str) or not ID_PATTERN.fullmatch(value):
        raise ValueError("Invalid snapshot ID.")
    return value


def read_manifest(pointer):
    manifest = json.loads(pointer.read_text(encoding="utf-8"))
    if not isinstance(manifest, dict):
        raise ValueError("Snapshot manifest must be a JSON object.")
    snapshot_id(manifest)
    for field in ("groundwater_records", "weather_records"):
        if type(manifest.get(field)) is not int or manifest[field] <= 0:
            raise ValueError(f"Invalid snapshot manifest field: {field}")
    for field in ("latest_valid_groundwater_date", "latest_weather_date"):
        date.fromisoformat(manifest[field])
    return manifest


def calendar_date(value):
    # Daily pandas CSVs may use a date or a midnight timestamp.
    return date.fromisoformat(value[:10])


def validate_snapshot(directory, manifest, check_duplicates=True):
    """Validate schema, nonempty row counts, dates and unique keys."""
    sid = snapshot_id(manifest)
    if directory.name != sid:
        raise ValueError("Manifest and snapshot directory do not match.")
    for filename, count_field, date_field in (
        (GROUNDWATER_FILE, "groundwater_records", "latest_valid_groundwater_date"),
        (WEATHER_FILE, "weather_records", "latest_weather_date"),
    ):
        seen = set() if check_duplicates else None
        count = 0
        latest = None
        with (directory / filename).open("r", encoding="utf-8-sig", newline="") as handle:
            reader = csv.DictReader(handle)
            if not REQUIRED_COLUMNS[filename].issubset(reader.fieldnames or []):
                raise ValueError(f"Missing required columns in {filename}.")
            for row in reader:
                day = calendar_date(row["date"])
                count += 1
                if filename == GROUNDWATER_FILE:
                    if not row["station_id"]:
                        raise ValueError("Empty groundwater station ID.")
                    key = (row["station_id"], day)
                    depth = row["groundwater_depth_m"].strip()
                    valid = bool(depth) and math.isfinite(float(depth))
                else:
                    latitude = float(row["grid_latitude"])
                    longitude = float(row["grid_longitude"])
                    if not math.isfinite(latitude) or not math.isfinite(longitude):
                        raise ValueError("Invalid weather grid coordinate.")
                    key = (latitude, longitude, day)
                    valid = True
                if seen is not None:
                    if key in seen:
                        raise ValueError(f"Duplicate observation key in {filename}.")
                    seen.add(key)
                if valid and (latest is None or day > latest):
                    latest = day
        if count == 0 or count != manifest[count_field]:
            raise ValueError(f"Record count mismatch in {filename}.")
        if latest is None or latest.isoformat() != manifest[date_field]:
            raise ValueError(f"Latest date mismatch in {filename}.")


def assert_no_regression(new_manifest, old_manifest):
    for field in ("latest_valid_groundwater_date", "latest_weather_date"):
        if date.fromisoformat(new_manifest[field]) < date.fromisoformat(old_manifest[field]):
            raise ValueError(f"Refresh would regress {field}.")
    for field in ("groundwater_records", "weather_records"):
        if new_manifest[field] < old_manifest[field]:
            raise ValueError(f"Refresh would reduce {field}.")


def pack_snapshot(snapshot_dir, previous_manifest=None):
    """Create a versioned ZIP from exactly the active validated snapshot."""
    snapshot_dir = Path(snapshot_dir)
    manifest = read_manifest(snapshot_dir / POINTER_FILE)
    sid = snapshot_id(manifest)
    current = snapshot_dir / sid
    validate_snapshot(current, manifest)
    if previous_manifest is not None:
        assert_no_regression(manifest, read_manifest(Path(previous_manifest)))

    bundle_dir = snapshot_dir / "_bundles"
    bundle_dir.mkdir(parents=True, exist_ok=True)
    destination = bundle_dir / f"snapshot-{sid}.zip"
    temporary = destination.with_suffix(".zip.part")
    if sum((current / f).stat().st_size for f in REQUIRED_COLUMNS) > MAX_UNCOMPRESSED_BYTES:
        raise ValueError("Snapshot exceeds the uncompressed size limit.")
    try:
        with zipfile.ZipFile(temporary, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            archive.writestr(POINTER_FILE, json.dumps(manifest, indent=4))
            for filename in REQUIRED_COLUMNS:
                archive.write(current / filename, f"{sid}/{filename}")
        if temporary.stat().st_size > MAX_COMPRESSED_BYTES:
            raise ValueError("Snapshot exceeds the compressed size limit.")
        temporary.replace(destination)
    finally:
        temporary.unlink(missing_ok=True)
    return destination


def current_manifest(snapshot_dir):
    try:
        manifest = read_manifest(Path(snapshot_dir) / POINTER_FILE)
        directory = Path(snapshot_dir) / snapshot_id(manifest)
        if all((directory / name).is_file() for name in REQUIRED_COLUMNS):
            return manifest
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def install_snapshot(bundle, snapshot_dir, expected_id):
    """Install validated archive files before atomically switching the pointer."""
    snapshot_dir = Path(snapshot_dir)
    snapshot_dir.mkdir(parents=True, exist_ok=True)
    previous = current_manifest(snapshot_dir)
    with tempfile.TemporaryDirectory(prefix=".snapshot-", dir=snapshot_dir) as scratch:
        stage = Path(scratch)
        with zipfile.ZipFile(bundle, "r") as archive:
            members = archive.infolist()
            required = {POINTER_FILE, *(f"{expected_id}/{f}" for f in REQUIRED_COLUMNS)}
            if len(members) != len(required) or {x.filename for x in members} != required:
                raise ValueError("Unexpected archive members.")
            if sum(x.file_size for x in members) > MAX_UNCOMPRESSED_BYTES:
                raise ValueError("Snapshot archive is too large.")
            if archive.getinfo(POINTER_FILE).file_size > 64 * 1024:
                raise ValueError("Snapshot manifest is too large.")
            # Extract only the expected files; do not use extractall().
            for name in required:
                target = stage / name
                target.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(name) as source, target.open("wb") as destination:
                    shutil.copyfileobj(source, destination)

        manifest = read_manifest(stage / POINTER_FILE)
        if snapshot_id(manifest) != expected_id:
            raise ValueError("Archive manifest does not match its asset name.")
        # The publisher checks duplicates. The receiver rechecks integrity,
        # columns, counts and dates without duplicating large in-memory sets.
        validate_snapshot(stage / expected_id, manifest, check_duplicates=False)
        if previous:
            assert_no_regression(manifest, previous)

        target = snapshot_dir / expected_id
        if target.exists():
            # Recover safely after an interrupted pointer update.
            validate_snapshot(target, manifest, check_duplicates=False)
        else:
            (stage / expected_id).replace(target)

        (stage / POINTER_FILE).replace(snapshot_dir / POINTER_FILE)

    return manifest


def pull_latest_snapshot(repository, snapshot_dir=DEFAULT_SNAPSHOT_DIR, token=None):
    """Find and download the newest complete versioned asset from one release."""
    import requests

    if not REPO_PATTERN.fullmatch(repository or ""):
        raise ValueError("Expected a GitHub repository in owner/name format.")
    snapshot_dir = Path(snapshot_dir)
    snapshot_dir.mkdir(parents=True, exist_ok=True)
    api = f"https://api.github.com/repos/{repository}"
    headers = {"Accept": "application/vnd.github+json"}
    token = token or os.getenv("JALWATCH_SNAPSHOT_TOKEN") or os.getenv("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    with requests.Session() as session:
        response = session.get(f"{api}/releases/tags/{RELEASE_TAG}", headers=headers, timeout=(10, 30))
        response.raise_for_status()
        release_id = response.json()["id"]

        assets = []
        page = 1
        while True:
            response = session.get(
                f"{api}/releases/{release_id}/assets",
                params={"per_page": 100, "page": page},
                headers=headers,
                timeout=(10, 30),
            )
            response.raise_for_status()
            batch = response.json()
            if not isinstance(batch, list):
                raise ValueError("Unexpected release asset response.")
            assets.extend(a for a in batch if a.get("state") == "uploaded" and ASSET_PATTERN.fullmatch(a.get("name", "")))
            if len(batch) < 100:
                break
            page += 1

        if not assets:
            raise ValueError("No complete JalWatch snapshot assets are available.")
        asset = max(assets, key=lambda a: a["name"])
        sid = ASSET_PATTERN.fullmatch(asset["name"]).group(1)
        previous = current_manifest(snapshot_dir)
        if previous and snapshot_id(previous) >= sid:
            return previous

        size = asset.get("size")
        if not isinstance(size, int) or not 0 < size <= MAX_COMPRESSED_BYTES:
            raise ValueError("Release snapshot asset has an invalid size.")

        with tempfile.TemporaryDirectory(prefix=".download-", dir=snapshot_dir) as scratch:
            bundle = Path(scratch) / asset["name"]
            # requests strips Authorization when redirected to another host.
            if token:
                url = f"{api}/releases/assets/{asset['id']}"
                download_headers = {**headers, "Accept": "application/octet-stream"}
            else:
                url = f"https://github.com/{repository}/releases/download/{RELEASE_TAG}/{asset['name']}"
                download_headers = {}
            with session.get(url, headers=download_headers, stream=True, timeout=(10, 60)) as response:
                response.raise_for_status()
                total = 0
                with bundle.open("wb") as handle:
                    for chunk in response.iter_content(chunk_size=1024 * 1024):
                        total += len(chunk)
                        if total > MAX_COMPRESSED_BYTES:
                            raise ValueError("Release snapshot download exceeds limit.")
                        handle.write(chunk)
            if total != size:
                raise ValueError("Incomplete snapshot download.")
            return install_snapshot(bundle, snapshot_dir, sid)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--snapshot-dir", type=Path, default=DEFAULT_SNAPSHOT_DIR)
    subparsers = parser.add_subparsers(dest="command", required=True)
    pack = subparsers.add_parser("pack")
    pack.add_argument("--previous-manifest", type=Path)
    pull = subparsers.add_parser("pull")
    pull.add_argument("--repository", default=os.getenv("JALWATCH_SNAPSHOT_REPOSITORY"))
    args = parser.parse_args()
    if args.command == "pack":
        print(pack_snapshot(args.snapshot_dir, args.previous_manifest))
    else:
        print(json.dumps(pull_latest_snapshot(args.repository, args.snapshot_dir), indent=2))


if __name__ == "__main__":
    main()
