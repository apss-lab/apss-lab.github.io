# APSS group website

Source for the website of the Applications, Platforms and Systems Security (APSS) research group, Department of Computing, Imperial College London. The site is intended to replace the current WordPress site at apss.doc.ic.ac.uk.

To update content, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Design

- **Static site.** [Hugo](https://gohugo.io/) builds plain HTML, CSS and a small JavaScript file. There is no server-side code, database, login, form or comment system.
- **One file per item.** Papers, news items and people are separate Markdown files with front matter, so that several editors can work in parallel and each change is easy to review.
- **Generated views.** The research map, the publication timeline, the publication filters, the counts and the bold lab-member names are computed from the content files at build time and in the browser. They are not edited by hand.
- **Machine-readable exports.** Each build also writes `/publications/index.json` and `/publications/index.bib`.

## Repository layout

```
content/            pages and content files (see CONTRIBUTING.md)
data/topics.yaml    research topics and their positions on the map
themes/apss/        layouts, CSS, JavaScript, fonts and images
schemas/            JSON Schemas for each type of content file
scripts/            validate.py (content checks) and check_links.py (built-site link check)
archetypes/         templates used by `hugo new`
.github/            CI and deployment workflows, issue forms, Dependabot
```

## Local development

```bash
pip install -r scripts/requirements.txt
python scripts/validate.py
hugo server
```

## Checks and deployment

- `.github/workflows/ci.yml` runs on every pull request. It validates the content, builds the site with warnings treated as errors, and checks every internal link.
- `.github/workflows/deploy.yml` publishes `main` with GitHub Pages. It runs only when the repository is public, because GitHub Pages on the organisation's free plan serves public repositories only. Before the first deployment, set **Settings → Pages → Source** to "GitHub Actions".
- Actions are pinned to commit SHAs, and the Hugo binary is verified against its published SHA-256 checksum. Dependabot proposes updates monthly.

## Security

- A Content Security Policy in every page allows scripts, styles, fonts and images from the site itself only, and blocks frames, plugins and form submissions.
- Fonts (Inter and Manrope, SIL Open Font License) are self-hosted, so pages make no requests to third parties.
- Markdown is rendered with raw HTML disabled.
- Recommended organisation settings before going live: require two-factor authentication, set the default member permission to read, give a "web-editors" team write access to this repository, protect `main` (one approving review and passing checks), and enable secret scanning.

## Custom domain

At cut-over, the Department of Computing's computing support group (CSG) must point `apss.doc.ic.ac.uk` to GitHub Pages with a CNAME record. The domain is then set under **Settings → Pages → Custom domain**, with HTTPS enforced. Until then the site is available at https://apss-lab.github.io/ (this repository is named `apss-lab.github.io` so that GitHub serves it at the organisation's root address).

## Content sources

The initial content was taken from the current APSS site (introduction, announcements, PhD information and alumni) and from soteris.github.io (publications, artefact links and talks). From now on this repository is the authoritative source for the group's content.
