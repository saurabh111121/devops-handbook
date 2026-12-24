#!/usr/bin/env python3
"""Check the handbook's pages, internal links and site map. Standard library only.

    python3 tools/check_site.py              check everything that needs no network
    python3 tools/check_site.py --external   also fetch every external link (slow; used weekly in CI)

Errors (exit code 1):
  - js/app.js has no readable site map, or the site map lists a page that does not exist
  - a section folder has no index.html, or a content page is missing from the site map
  - a page lacks the shared skeleton: <html lang>, charset, viewport, a non-empty unique <title>,
    a meta description, the stylesheet and js/app.js at the right relative depth, and the
    topnav and footer placeholders
  - a relative link, script or image points at a missing file, or a #fragment at a missing id
  - an id is used twice on one page
  - js/search-index.js is out of date (fix: python3 tools/build_search_index.py)
  - the site map or a public page points into a private/ folder (local-only pages are never published)
  - with --external: an external link answers 404 or 410, or its host does not resolve
Warnings: other external-link failures (timeouts, 403 or 429 from bot protection, 5xx).

404.html is checked with its absolute /devops-handbook/ paths, since GitHub Pages serves it at
any unknown URL.

Folders named private/ hold local-only pages: .gitignore keeps them out of git, so this check
skips them.
"""
import concurrent.futures
import importlib.util
import os
import posixpath
import socket
import sys
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SITE_BASE = '/devops-handbook/'          # path of the site on GitHub Pages
SKIP_DIRS = {'tools', 'node_modules'}
PRIVATE_DIR = 'private'                  # local-only pages: git-ignored, never published
EXTERNAL_SCHEMES = ('http:', 'https:', '//')
IGNORED_SCHEMES = ('mailto:', 'tel:', 'javascript:', 'data:')


def load_index_builder():
    # Loaded by path so this works under python3 -I, which leaves the script folder off sys.path.
    spec = importlib.util.spec_from_file_location('build_search_index',
                                                  os.path.join(HERE, 'build_search_index.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def html_files():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = sorted(d for d in dirnames
                             if not d.startswith('.') and d not in SKIP_DIRS and d != PRIVATE_DIR)
        for name in sorted(filenames):
            if name.endswith('.html'):
                yield os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, '/')


class Report:
    def __init__(self):
        self.errors, self.warnings = [], []

    def error(self, where, msg):
        self.errors.append(f'{where}: {msg}')

    def warn(self, where, msg):
        self.warnings.append(f'{where}: {msg}')


def resolve(page, url):
    """Map a link on `page` to (site-relative file path, fragment), or None if not internal."""
    target, _, fragment = url.partition('#')
    target = target.split('?')[0]
    if not target:
        return page, fragment
    target = urllib.parse.unquote(target)
    is_dir = target.endswith('/')
    if target.startswith(SITE_BASE):
        rel = posixpath.normpath(target[len(SITE_BASE):] or '.')
    elif target.startswith('/'):
        return None
    else:
        rel = posixpath.normpath(posixpath.join(posixpath.dirname(page), target))
    if rel == '.':
        rel = 'index.html'
    elif is_dir or os.path.isdir(os.path.join(ROOT, rel)):
        rel = rel + '/index.html'
    return rel, fragment


def check_external(urls, report):
    def fetch(url):
        full = 'https:' + url if url.startswith('//') else url
        headers = {'User-Agent': 'devops-handbook-link-check/1.0 (+https://github.com/saurabh111121/devops-handbook)'}
        for method in ('HEAD', 'GET'):
            try:
                req = urllib.request.Request(full, method=method, headers=headers)
                with urllib.request.urlopen(req, timeout=20) as resp:
                    return url, resp.status, None
            except urllib.error.HTTPError as e:
                if method == 'HEAD' and e.code in (403, 405, 501):
                    continue  # some servers refuse HEAD; try GET
                return url, e.code, None
            except urllib.error.URLError as e:
                if isinstance(e.reason, socket.gaierror):
                    return url, None, 'host does not resolve'
                return url, None, str(e.reason)
            except Exception as e:  # timeouts, TLS errors, resets
                return url, None, str(e)
        return url, None, 'no answer'

    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for url, status, problem in pool.map(fetch, sorted(urls)):
            where = ', '.join(sorted(urls[url])[:3]) + (' ...' if len(urls[url]) > 3 else '')
            if status in (404, 410) or problem == 'host does not resolve':
                report.error(where, f'external link broken ({status or problem}): {url}')
            elif status is None or status >= 400:
                report.warn(where, f'external link answered {status or problem}: {url}')


def main(argv):
    report = Report()
    builder = load_index_builder()

    try:
        site = builder.load_site_map(ROOT)
    except (OSError, ValueError) as e:
        print(f'ERROR {e}')
        return 1
    mapped = {}
    for section, page in builder.site_pages(site):
        if not page['path'].startswith(section['dir'] + '/'):
            report.error('js/app.js', f"{page['path']} is listed under section {section['dir']}")
        if page['path'] in mapped:
            report.error('js/app.js', f"{page['path']} is listed twice in the site map")
        mapped[page['path']] = page
        if PRIVATE_DIR in page['path'].split('/'):
            report.error('js/app.js', f"site map lists {page['path']}, a local-only page in a private/ folder")
        if not os.path.isfile(os.path.join(ROOT, page['path'])):
            report.error('js/app.js', f"site map lists {page['path']}, which does not exist")
    section_dirs = {s['dir'] for s in site['sections']}
    for d in sorted(section_dirs):
        if not os.path.isfile(os.path.join(ROOT, d, 'index.html')):
            report.error(d, 'section folder has no index.html')

    files = list(html_files())
    parsed = {}
    for rel in files:
        try:
            parsed[rel] = builder.parse_page(os.path.join(ROOT, rel))
        except Exception as e:  # unreadable or badly broken HTML
            report.error(rel, f'could not parse: {e}')

    titles = {}
    external = {}
    for rel, p in parsed.items():
        is_404 = rel == '404.html'
        depth = rel.count('/')
        prefix = SITE_BASE if is_404 else '../' * depth
        top = rel.split('/')[0]
        if rel not in ('index.html', '404.html') and not rel.endswith('/index.html') and top in section_dirs \
                and rel not in mapped:
            report.error(rel, 'content page is missing from the site map in js/app.js')
        if rel.endswith('/index.html') and top in section_dirs and rel != f'{top}/index.html' and rel not in mapped:
            report.error(rel, 'index page is missing from the site map in js/app.js')

        if not p.lang:
            report.error(rel, '<html> has no lang attribute')
        if not p.has_charset:
            report.error(rel, 'no <meta charset>')
        if 'viewport' not in p.meta:
            report.error(rel, 'no viewport meta tag')
        if not p.title:
            report.error(rel, 'empty or missing <title>')
        else:
            titles.setdefault(p.title, []).append(rel)
        if not p.meta.get('description', '').strip():
            report.error(rel, 'no meta description')
        hrefs = [(tag, attr, value) for tag, attr, value, _ in p.links]
        if ('link', 'href', prefix + 'css/style.css') not in hrefs:
            report.error(rel, f'stylesheet link should be {prefix}css/style.css')
        if ('script', 'src', prefix + 'js/app.js') not in hrefs:
            report.error(rel, f'script should be {prefix}js/app.js')
        if 'topnav' not in p.ids or 'footer' not in p.ids:
            report.error(rel, 'missing <div id="topnav"> or <div id="footer"> placeholder')
        seen = set()
        for i in p.ids:
            if i in seen:
                report.error(rel, f'id "{i}" is used more than once')
            seen.add(i)

        for tag, attr, value, line in p.links:
            value = value.strip()
            low = value.lower()
            if not value or low.startswith(IGNORED_SCHEMES):
                continue
            if low.startswith(EXTERNAL_SCHEMES):
                if tag == 'a':
                    external.setdefault(value, set()).add(rel)
                continue
            target = resolve(rel, value)
            if target is None:
                report.error(f'{rel}:{line}', f'absolute path outside the site: {value}')
                continue
            path, fragment = target
            if PRIVATE_DIR in path.split('/'):
                report.error(f'{rel}:{line}', f'link to a local-only page in a private/ folder: {value}')
                continue
            if not os.path.isfile(os.path.join(ROOT, path)):
                report.error(f'{rel}:{line}', f'link to a missing file: {value}')
                continue
            if fragment and path.endswith('.html'):
                tp = parsed.get(path)
                if tp is None:
                    tp = parsed[path] = builder.parse_page(os.path.join(ROOT, path))
                if urllib.parse.unquote(fragment) not in builder.all_ids(tp):
                    report.error(f'{rel}:{line}', f'link to a missing anchor: {value}')

    for title, pages in sorted(titles.items()):
        if len(pages) > 1:
            report.error(', '.join(pages), f'pages share the title "{title}"')

    try:
        expected = builder.render(builder.build_rows(ROOT))
        with open(os.path.join(ROOT, 'js', 'search-index.js'), encoding='utf-8') as f:
            if f.read() != expected:
                report.error('js/search-index.js', 'out of date: run python3 tools/build_search_index.py')
    except FileNotFoundError:
        report.error('js/search-index.js', 'missing: run python3 tools/build_search_index.py')

    if '--external' in argv:
        check_external(external, report)

    for w in report.warnings:
        print('WARN ', w)
    for e in report.errors:
        print('ERROR', e)
    ext = f'{len(external)} external links ' + ('checked' if '--external' in argv else 'not fetched (use --external)')
    print(f'\n{len(parsed)} HTML files, {len(mapped)} pages in the site map, {ext}: '
          f'{len(report.errors)} error(s), {len(report.warnings)} warning(s)')
    return 1 if report.errors else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
