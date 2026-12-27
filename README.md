# Abhishek Bhaskar Kadam — Portfolio

A responsive portfolio for my Java and Spring engineering work. The site is a static GitHub Pages project; a GitHub Actions workflow scans public repositories, uses the OpenAI API to write and rank project cards, saves the generated selection, and deploys the updated site.

## GitHub project updates

1. Add an OpenAI API key in the portfolio repository under **Settings → Secrets and variables → Actions → New repository secret**. Name it `OPENAI_API_KEY`. The key is read only by GitHub Actions and is never placed in the website. If it is not configured yet, the workflow still deploys the site and reports that AI analysis was skipped.
2. In **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
3. Push these changes to the repository's default branch. The workflow runs on relevant pushes and once each day at **04:30 UTC (10:00 AM India time)**.
4. To run a scan on demand, open **Actions → Refresh AI-curated projects and deploy portfolio → Run workflow**. Keep **Force re-analyze every repository** off for a normal scan. Turn it on when you want AI to reconsider every eligible README, even if it has not changed.

## What gets sent to the AI

The scanner reads public, non-fork repositories owned by `Abhishek1061`. It skips archived, empty, excluded, and poorly documented repositories. For each new or changed candidate it sends the repository name, GitHub description, topics, language names, up to 6,000 characters of README text, and a compact profile summary with skills and existing featured project names. It does not fetch source files or send profile contact details; any code snippets already written into a README are part of that README excerpt.

Unchanged repository analyses are cached in `data/project-analysis-cache.json`; an ordinary scan still refreshes GitHub metadata but only calls AI for new or changed README/profile evidence. The AI must return a grounded summary and portfolio-fit score. A deterministic score threshold and a five-project limit keep the generated section focused, and existing manually highlighted projects are not duplicated. Repositories need a README of at least 220 characters to be considered.

The AI uses the OpenAI Responses API with a strict output schema. Model use is billed separately from ChatGPT according to the OpenAI API account and model settings. The generated summaries are based on repository documentation, so clear READMEs produce better cards.

## Project structure

```text
.
├── .github/workflows/refresh-projects.yml
├── assets/
│   ├── ABHISHEK_KADAM_RESUME_V3.docx
│   └── projects/
├── data/
│   ├── profile.json
│   ├── projects.generated.json
│   ├── project-analysis-cache.json
│   └── analytics-config.json
├── google-apps-script/Code.gs
├── scripts/update_projects.py
├── index.html
├── script.js
└── styles.css
```

`data/profile.json` contains manually highlighted projects and profile details. `data/projects.generated.json` contains the selected GitHub projects displayed below them. `data/project-analysis-cache.json` stores hashes and analyses so unchanged repositories do not incur another AI request.

## Google Sheets contact form and anonymous visit counts

The bottom contact form sends a visitor's name, email, optional topic, and message to a `Contact Requests` tab in the Google Sheet through an Apps Script web app. The separate `Visits` tab contains anonymous page-view records (timestamp, temporary session identifier, page path, referrer domain, and device class); those records do not include names, email addresses, or IP addresses. Setup and deployment steps are in [docs/visitor-analytics.md](docs/visitor-analytics.md). Both features use the endpoint in `data/analytics-config.json`.

To exclude your own visits in one browser, open the portfolio once with `?excludeVisits=1` at the end of the URL. To count that browser again, use `?includeVisits=1`. The choice is stored locally in that browser and the parameter is removed from the address bar.

## Run locally

Serve the files over HTTP so the browser can load the JSON files:

```powershell
python -m http.server 5500
```

Then open `http://localhost:5500`.

The website itself does not need an API key. To run the scanner locally, set `OPENAI_API_KEY` and optionally `GITHUB_TOKEN` in your shell, then run:

```powershell
python scripts/update_projects.py
```

Do not commit local API keys. Use GitHub Actions Secrets for hosted runs.
