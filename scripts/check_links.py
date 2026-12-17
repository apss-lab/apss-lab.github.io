#!/usr/bin/env python3
"""Check that every internal link and asset reference in the built site resolves to a file.

Usage: python scripts/check_links.py [build directory, default: public] [base path, e.g. /group-website]
The base path is the URL prefix the site is served under; it is removed from root-relative links.
External links are not fetched; checking them would make the build depend on other sites.
"""
import os
import re
import sys
from urllib.parse import unquote, urlparse

SITE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'public')
BASE = '/' + (sys.argv[2] if len(sys.argv) > 2 else '').strip('/')
REF = re.compile(r'''(?:href|src)=(?:"([^"]*)"|'([^']*)'|([^\s>"']+))''')
problems = []
checked = 0
for dirpath, _, names in os.walk(SITE):
    for n in names:
        if not n.endswith('.html'):
            continue
        page = os.path.join(dirpath, n)
        with open(page, encoding='utf-8') as f:
            html = f.read()
        for m in REF.finditer(html):
            url = next(g for g in m.groups() if g is not None)
            u = urlparse(url)
            if u.scheme or u.netloc or url.startswith(('#', 'mailto:', 'data:')):
                continue
            path = unquote(u.path)
            if BASE != '/' and (path == BASE or path.startswith(BASE + '/')):
                path = path[len(BASE):] or '/'
            if not path:
                continue
            target = os.path.join(SITE, path.lstrip('/')) if path.startswith('/') else os.path.join(dirpath, path)
            if os.path.isdir(target) or path.endswith('/'):
                target = os.path.join(target, 'index.html')
            checked += 1
            if not os.path.exists(target):
                problems.append(f'{os.path.relpath(page, SITE)}: broken link to {url}')
if problems:
    print('\n'.join(sorted(set(problems))))
    sys.exit(1)
print(f'All {checked} internal references resolve.')
