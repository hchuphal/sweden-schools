# Gothenburg School Guide — MVP v0.3

A lightweight static web app for expat families comparing F0/F–9 school options in Gothenburg.

## What this first version includes

- School directory for selected Gothenburg schools.
- Filters by school type and grade coverage.
- Built-in comparison for up to three schools.
- Simple rating and admission-realism bar charts.
- Address-based nearby suggestions using a small built-in set of example address coordinates.
- Source links on each school card.
- Visible **Data year** and **Last verified** field on every school card, nearby card and comparison card.
- Expat guide section explaining municipal versus fristående school applications.

## Important limitations

This is a first-version MVP, not a production data product.

- Data is seeded manually from public/official research and needs verification before launch.
- Distance is straight-line distance, not Göteborg's official school-route distance.
- The address matcher only recognizes a few example Gothenburg locations.
- Private-school queue probability is estimated qualitatively because schools usually do not publish last-admitted queue positions.
- For public use, add a database, geocoding, route-distance API, data refresh job, and admin review workflow.

## Main public sources to keep connected

- Skolverket Skolenhetsregistret API: https://www.skolverket.se/om-skolverket/oppna-data/api-for-skolenhetsregistret
- Skolverket / Utbildningsguiden: https://utbildningsguiden.skolverket.se/
- Göteborg Stad school-placement statistics: https://goteborg.se/wps/portal?uri=gbglnk%3A20198213310779
- Innovitaskolan St Jörgen admissions: https://innovitaskolan.se/st-jorgen/antagning/
- Innovitaskolan St Jörgen queue: https://innovitaskolan.se/st-jorgen/koanmalan/
- Fridaskolan queue FAQ: https://fridautbildning.se/vanlig-fraga/hur-staller-man-sig-i-ko-till-frida-och-hur-fungerar-det/
- IES Södra Änggården: https://engelska.se/our-schools/sodraanggarden/

## Run locally

Use any static file server. Example with Python:

```bash
cd gothenburg-school-guide
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080
```

## Deploy to Render

This can be deployed as a Render Static Site.

1. Put these files in a GitHub repository.
2. In Render, create a new **Static Site**.
3. Connect the repository.
4. Use:
   - Build command: leave empty or use `echo static site`
   - Publish directory: `.`
5. Deploy.

The included `render.yaml` is a starting point for Blueprint deployment.

## Suggested v0.2

- Replace `data/schools.json` with a PostgreSQL-backed school table.
- Add import script for Skolverket Skolenhetsregistret API.
- Add Göteborg placement-stat parser/importer.
- Add real geocoding and route-distance calculation.
- Add a data-review admin page.
- Add generated school profile pages with richer citations and yearly trend charts.


## v0.2 changes

- Changed the directory default sort from a blended quality + admission score to **Quality / rating**.
- Added a visible **Sort by** selector: Quality / rating, Nearby fit for Långströmsgatan F0, Admission realism, and Name.
- Added an explanatory sort note so admission-safe schools are not mistaken for best-rated schools.
- Private-school view now ranks by quality by default, so Innovitaskolan no longer appears above Ebba Pettersson unless the user intentionally chooses a proximity/admission-oriented sort.


## v0.3 changes

- Added `dataYear`, `lastVerified`, and `verificationNote` fields to every school record in `data/schools.json`.
- Added a visible **Data year** and **Last verified** panel to directory cards, nearby-result cards and comparison cards.
- Updated footer and app labels from v0.2 to v0.3.

