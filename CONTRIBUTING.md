# Editing the APSS website

This guide is for members of the group who update the website. Every change is one small text file, and every change goes through a pull request that another editor reviews. The automated checks run on each pull request and report any problem with the file and field concerned.

You can edit in the GitHub web interface (open a file, select the pencil icon, then "Propose changes") or on your own computer. If you prefer not to edit files, open an issue with one of the forms under **Issues → New issue** and an editor will make the change.

## Where things are

| What | Where |
|---|---|
| Papers and patents | `content/publications/<slug>.md`, one file per paper |
| News | `content/news/<yyyy-mm>-<slug>.md`, one file per announcement |
| People and alumni | `content/people/<name>/index.md`, one folder per person, with an optional `photo.jpg` |
| Research topics on the map | `data/topics.yaml` |
| Home page introduction | `content/_index.md` |
| Join us page | `content/join/_index.md` |

The research map, the timeline, the filters and the counts are generated from these files when the site is built. They are never edited by hand.

## Add a publication

1. Create `content/publications/<firstauthor>-<year>-<keyword>.md`, for example `you-2027-lidar.md`. You can copy an existing file or run `hugo new publications/you-2027-lidar.md`.
2. Fill in the fields:

   ```yaml
   ---
   title: "Exact paper title"
   authors:
     - "Chengzeng You"
     - "Soteris Demetriou"
   venue: "CCS '27"
   venue_full: "Proceedings of the 34th ACM SIGSAC Conference on Computer and Communications Security (CCS)"
   year: 2027
   type: conference        # conference, journal, workshop, patent or other
   topics: [adv, cps]      # one to three keys from data/topics.yaml
   award: "Best Paper Award"   # omit if none
   links:
     pdf: "https://..."
     preprint: "https://arxiv.org/abs/..."
     doi: "https://doi.org/..."
     code: "https://github.com/..."
     video: "https://www.youtube.com/watch?v=..."
     slides: "https://..."
   ---
   ```

   Only the link types shown above and `dataset`, `poster` and `project` are accepted, and every link must start with `https://`.
3. Spell the names of group members exactly as in their file under `content/people/`; they are then shown in bold. If a paper uses a different spelling, add it to that person's `name_variants`.
4. Choose topics carefully. The paper's position on the map is computed from its topics. If a paper is placed badly, for example because it is the only one with its combination of topics, add `map_position: [x, y]` (percentages) to fix its position.

## Add a news item

Create `content/news/2027-05-ccs-paper.md`:

```yaml
---
title: "Short title"
date: 2027-05-01
category: publication     # publication, award, grant, talk, people or event
---

Our paper titled “...” has been accepted at ...
```

The home page shows the four most recent items, and the rest appear under "Show all announcements".

## A new member joins

Create the folder `content/people/<first-last>/` with `index.md`:

```yaml
---
title: "Full Name"
role: "PhD student"
status: current
weight: 40          # order on the page; lower numbers come first
start: "2027-10-01" # optional; a future date shows "Incoming PhD student (October 2027)"
---
```

Optional links, shown under the person's name on the People page:

```yaml
website: "https://..."
linkedin: "https://www.linkedin.com/in/..."
scholar: "https://scholar.google.com/citations?user=..."
```

Add a square portrait as `photo.jpg` in the same folder (at least 400 × 400 pixels, under 2 MB). Without a photo, the person's initials are shown.

## A member graduates or leaves

Edit the person's `index.md`: change `status: current` to `status: alumni` and add the alumni fields.

```yaml
status: alumni
alumni_group: phd        # phd, masters or undergraduate
degree: PhD
destination: "Research Scientist at ..."
```

Master's students also need `period: "2026–2027"`. Undergraduate visitors use `note:` for the programme. Remove `role` and `start` if you wish; they are not shown for alumni.

## Add or change a research topic

Edit `data/topics.yaml`. Each topic has a short `key` (used in publication files), a `name`, a `kind` (`ml`, `systems` or `human`, which sets its colour), a `description`, and an `x`, `y` position in percent. The map's edges stand for Security (top), Privacy (right), Safety (bottom) and Performance & Reliability (left); place a topic nearest the concerns it addresses. Renaming a topic's `name` is safe. Changing a `key` requires updating every publication that uses it; the checks list any that are missed.

## Preview and check locally

Install [Hugo](https://gohugo.io/installation/) (version 0.159 or later) and Python 3, then:

```bash
pip install -r scripts/requirements.txt
python scripts/validate.py      # checks all content files
hugo server                     # preview at http://localhost:1313
```

## Rules for pull requests

- One topic per pull request, for example one paper and its news item.
- Do not add raw HTML, scripts, styles or third-party embeds to content files; they are not rendered and the site's security policy blocks them.
- Do not commit personal email addresses, telephone numbers or other personal data beyond what a member has agreed to show.
- Merging requires one approving review and passing checks. The site is published automatically after merging.
