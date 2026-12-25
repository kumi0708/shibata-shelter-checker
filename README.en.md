# Shibata Shelter Checker
[日本語 README](README.md) | [Live web app](https://kumi0708.github.io/shibata-shelter-checker/)

A static preparedness map based on Shibata City's public open data: **51 designated shelter records and 59 evacuation site records** (110 CSV rows, not necessarily unique physical facilities). This is an unofficial application for advance planning, not live emergency guidance.

> The map does not show opening status, safety, available capacity or safe evacuation routes. Follow [official emergency information](https://www.city.shibata.lg.jp/1008718/index.html) in an emergency.

## Features
- Different symbols and colors for indoor shelters and evacuation sites.
- Filter by locality, facility name/address, and designated disaster type.
- View address, phone, estimated capacity, designation and notes from the original data.
- Device location only on request; sort by straight-line distance, not travel distance.
- Responsive UI with official hazard-map and emergency-information links.

![Data pipeline](docs/data-flow.svg)

Two CP932 CSVs are converted to UTF-8 JSON using Python. A key based on category and row number preserves repeated facility IDs. JavaScript applies the same filters to the map and list; a Haversine calculation runs in the browser. Location is not stored or sent to an application server; map tile requests are made for the visible map.

![Disaster type filter](docs/hazard-filter.svg)

A disaster filter displays only evacuation sites with a value of 1 in the corresponding source field. Missing values stay unspecified. The shelter CSV does not have disaster-type fields and these are not inferred. Capacity is an estimate, not available spaces; the records do not guarantee safety or opening.

## Sources and license
[Shibata City open data](https://www.city.shibata.lg.jp/machidukuri/opendata/1024525.html), shelter and evacuation area CSVs as of 2024-08-01, retrieved 2026-12-25, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original CSVs and transformed JSON are included. [GSI pale map tiles](https://maps.gsi.go.jp/development/ichiran.html), loaded on demand; Leaflet BSD-2-Clause in vendor/LICENSE-Leaflet.txt. Evangelion-inspired interface informed by [anime-design-skills](https://github.com/TakuroFukamizu/anime-design-skills), without official logos, images, or fonts.

## Run locally
```sh
python tools/convert.py
python tools/test_data.py
python -m http.server 8381
```
Open http://localhost:8381/. The UI test script uses Python Playwright and Chromium. Geolocation requires HTTPS or localhost and permission. Revalidate official data before updating.
