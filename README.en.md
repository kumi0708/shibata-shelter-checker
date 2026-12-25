# Niigata Shelter Checker (Shibata default)
[日本語 README](README.md) | [Live web app](https://kumi0708.github.io/shibata-shelter-checker/)

A static preparedness map based on Shibata City's public open data: **51 designated shelter records and 59 evacuation site records** (110 CSV rows, not necessarily unique physical facilities). This is an unofficial application for advance planning, not live emergency guidance.

> The map does not show opening status, safety, available capacity or safe evacuation routes. Follow [official emergency information](https://www.city.shibata.lg.jp/1008718/index.html) in an emergency.

## Prefecture-wide coverage (2026-12-25)

![Prefecture coverage](docs/prefecture.svg)

Shibata retains the original municipal dataset by default (110 records, 2024-08-01). Select any of 30 municipalities or the entire prefecture. The GSI dataset contains 5,044 records (2,132 shelters including 305 welfare shelters, 2,912 emergency evacuation sites). Shibata can switch to the GSI dataset (62 shelters, 59 sites); sources are not mixed. GSI lists only three shelters and no published evacuation sites for Aga; this does not imply there are no designated sites. See the town's official hazard map. GSI blank hazard values mean not designated in that source, and capacity/phone are not supplied. Six JSON batches are loaded on demand; clusters and a paginated list manage the prefecture-wide view.

[Prefecture-wide view](https://kumi0708.github.io/shibata-shelter-checker/?area=all) | [Responsive tests](https://kumi0708.github.io/shibata-shelter-checker/tools/responsive-test.html)

## Features
- Different symbols and colors for indoor shelters and evacuation sites.
- Filter by locality, facility name/address, and designated disaster type.
- View address, phone, estimated capacity, designation and notes from the original data.
- Device location only on request; sort by straight-line distance, not travel distance.
- Responsive UI with official hazard-map and emergency-information links.

![Data pipeline](docs/data-flow.svg)

Two CP932 CSVs are converted to UTF-8 JSON using Python. A key based on category and row number preserves repeated facility IDs. JavaScript applies the same filters to the map and list; a Haversine calculation runs in the browser. Location is not stored or sent to an application server; map tile requests are made for the visible map.

![Disaster type filter](docs/hazard-filter.svg)

A disaster filter displays only evacuation sites with a value of 1 in the corresponding source field. Municipal blank hazard fields stay unspecified; GSI blanks indicate not designated for that hazard. The shelter CSV does not have disaster-type fields and these are not inferred. Capacity is an estimate, not available spaces; the records do not guarantee safety or opening.

## Sources and license
The Niigata Prefecture [GSI evacuation site/shelter dataset](https://hinanmap.gsi.go.jp/hinanjocp/hinanbasho/koukaidate.html) (database update 2026-12-22, retrieved 2026-12-25) is processed under the [GSI terms](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html). Original CSVs are archived in data/gsi/source.zip. Database update dates differ from designation dates. Some facilities may be unpublished or records outdated. Confirm up-to-date details with the municipality and the [Niigata disaster portal](https://www.bousai.pref.niigata.jp/). Welfare shelter classification uses the [common ID specification](https://hinanmap.gsi.go.jp/hinanjocp/hinanbasho/pdf/kyotsu_ID.pdf).

[Shibata City open data](https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html), shelter and evacuation area CSVs as of 2024-08-01, retrieved 2026-12-25, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original CSVs and transformed JSON are included. [GSI pale map tiles](https://maps.gsi.go.jp/development/ichiran.html), loaded on demand; Leaflet BSD-2-Clause in vendor/LICENSE-Leaflet.txt and Leaflet.markercluster MIT in vendor/markercluster/LICENSE.txt. Evangelion-inspired interface informed by [anime-design-skills](https://github.com/TakuroFukamizu/anime-design-skills), without official logos, images, or fonts.

## Run locally
```sh
python tools/convert.py
python tools/test_data.py
python tools/convert_prefecture.py
python tools/test_prefecture.py
python -m http.server 8381
```
Open http://localhost:8381/. The UI test script uses Python Playwright and Chromium. Geolocation requires HTTPS or localhost and permission. Revalidate official data before updating.
