#!/usr/bin/env python3
"""Check the site's content files before they are merged.

Usage: python scripts/validate.py [repository root]

The script checks every publication, person and news file against the JSON Schemas in schemas/,
and then checks references between files: topics named by papers must exist, titles and names
must be unique, and an author name that differs from a member's name only in letter case is reported.
It prints one line per problem and exits with status 1 if any problem is found.
"""
import json
import os
import re
import sys

import yaml
from jsonschema import Draft202012Validator

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
FM = re.compile(r'\A---\s*\n(.*?)\n---\s*(?:\n|\Z)', re.S)
MAX_PHOTO_BYTES = 2 * 1024 * 1024
errors = []


def rel(path):
    return os.path.relpath(path, ROOT)


def error(path, msg):
    errors.append(f'{rel(path)}: {msg}')


def schema(name):
    with open(os.path.join(ROOT, 'schemas', name)) as f:
        return Draft202012Validator(json.load(f))


def front_matter(path):
    with open(path, encoding='utf-8') as f:
        text = f.read()
    m = FM.match(text)
    if not m:
        error(path, 'missing front matter (the file must start with a line containing only ---)')
        return None
    try:
        data = yaml.safe_load(m.group(1)) or {}
    except yaml.YAMLError as e:
        error(path, f'front matter is not valid YAML: {e}')
        return None
    if not isinstance(data, dict):
        error(path, 'front matter must be a set of "field: value" lines')
        return None
    # YAML reads unquoted dates as date objects; the schemas expect text.
    return {k: (v.isoformat() if hasattr(v, 'isoformat') else v) for k, v in data.items()}


def check(validator, path, data):
    for e in sorted(validator.iter_errors(data), key=lambda e: list(e.path)):
        where = '.'.join(str(p) for p in e.path) or '(file)'
        error(path, f'{where}: {e.message}')


def files(section, pattern):
    base = os.path.join(ROOT, 'content', section)
    out = []
    for dirpath, _, names in os.walk(base):
        for n in names:
            p = os.path.join(dirpath, n)
            if n.endswith('.md') and n != '_index.md' and re.search(pattern, rel(p)):
                out.append(p)
    return sorted(out)


# Topics
topics_path = os.path.join(ROOT, 'data', 'topics.yaml')
with open(topics_path) as f:
    topics_data = yaml.safe_load(f)
check(schema('topics.schema.json'), topics_path, topics_data)
topic_keys = [t.get('key') for t in topics_data.get('topics', [])]
for k in set(topic_keys):
    if topic_keys.count(k) > 1:
        error(topics_path, f'topic key "{k}" is used more than once')

# People
person_v = schema('person.schema.json')
names = {}
for p in files('people', r'^content/people/[^/]+/index\.md$'):
    d = front_matter(p)
    if d is None:
        continue
    check(person_v, p, d)
    for n in [d.get('title')] + list(d.get('name_variants') or []):
        if not n:
            continue
        if n in names:
            error(p, f'name "{n}" is also used in {rel(names[n])}')
        names[n] = p
    folder = os.path.dirname(p)
    for n in os.listdir(folder):
        if n.startswith('photo'):
            if not n.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
                error(os.path.join(folder, n), 'photo must be a .jpg, .png or .webp file')
            elif os.path.getsize(os.path.join(folder, n)) > MAX_PHOTO_BYTES:
                error(os.path.join(folder, n), 'photo is larger than 2 MB; please resize it')
stray = [n for n in os.listdir(os.path.join(ROOT, 'content', 'people')) if n.endswith('.md') and n != '_index.md']
for n in stray:
    error(os.path.join(ROOT, 'content', 'people', n), 'each person needs a folder: content/people/<name>/index.md')
folded = {n.casefold(): n for n in names}

# Venue ranks
venues_path = os.path.join(ROOT, 'data', 'venues.yaml')
with open(venues_path) as f:
    venues = (yaml.safe_load(f) or {}).get('venues') or {}
for k, info in venues.items():
    if not isinstance(info, dict) or info.get('rank') not in ('A*', 'A', 'B', 'C', 'unranked'):
        error(venues_path, f'venue "{k}": rank must be one of A*, A, B, C or unranked')

# Publications
pub_v = schema('publication.schema.json')
titles = {}
for p in files('publications', r'^content/publications/[^/]+\.md$'):
    d = front_matter(p)
    if d is None:
        continue
    check(pub_v, p, d)
    for k in d.get('topics') or []:
        if k not in topic_keys:
            error(p, f'topics: "{k}" is not a topic key in data/topics.yaml (known keys: {", ".join(topic_keys)})')
    series = re.sub(r"\s+'\d{2}$", '', str(d.get('venue') or ''))
    if d.get('type') in ('conference', 'journal') and series not in venues:
        error(p, f'venue "{series}" is not in data/venues.yaml; add it with its ICORE rank (or "unranked")')
    t = (d.get('title') or '').strip().casefold()
    if t in titles:
        error(p, f'the same title is used in {rel(titles[t])}')
    titles[t] = p
    for a in d.get('authors') or []:
        if isinstance(a, str) and a not in names and a.casefold() in folded:
            error(p, f'author "{a}" differs only in letter case from "{folded[a.casefold()]}"; use the exact spelling')

# Pinned papers must exist and belong to the topic
for t in topics_data.get('topics', []):
    for s in t.get('pinned') or []:
        p = os.path.join(ROOT, 'content', 'publications', s + '.md')
        if not os.path.exists(p):
            error(topics_path, f'topic "{t.get("key")}": pinned paper "{s}" has no file content/publications/{s}.md')
        else:
            d = front_matter(p) or {}
            if t.get('key') not in (d.get('topics') or []):
                error(topics_path, f'topic "{t.get("key")}": pinned paper "{s}" does not list this topic')

# News
news_v = schema('news.schema.json')
for p in files('news', r'^content/news/[^/]+\.md$'):
    d = front_matter(p)
    if d is None:
        continue
    check(news_v, p, d)
    if not re.match(r'^\d{4}-\d{2}-', os.path.basename(p)):
        error(p, 'news file names start with the date, for example 2026-09-ccs-paper.md')

if errors:
    print(f'{len(errors)} problem(s) found:')
    for e in errors:
        print('  ' + e)
    sys.exit(1)
print(f'Content is valid: {len(titles)} publications, {len(names)} names, {len(topic_keys)} topics.')
