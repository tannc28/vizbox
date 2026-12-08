#!/usr/bin/env python3
"""Build tools/illustrate/art-pack.js from verified CC0 & MIT open-source SVG sources.

Sources & Licenses:
  - Open Doodles by Pablo Stanley (CC0 Public Domain) via lunahq/react-open-doodles (MIT)
  - Humaaans by Pablo Stanley (CC0 Public Domain) via jzarca01/react-humaaans (MIT)
  - GitLab Pajamas Illustrations by GitLab Inc. (MIT License) via @gitlab/svgs@3.175.0
"""
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'tools' / 'illustrate' / 'art-pack.js'

DOODLES = [
    ('doodle:coffee',          'CoffeeDoodle.tsx',          'Coffee break'),
    ('doodle:reading',         'ReadingDoodle.tsx',         'Reading book'),
    ('doodle:sitting-reading', 'SittingReadingDoodle.tsx',  'Sitting & reading'),
    ('doodle:sitting',         'SittingDoodle.tsx',         'Sitting relaxed'),
    ('doodle:chilling',        'ChillingDoodle.tsx',        'Chilling with headphones'),
    ('doodle:strolling',       'StrollingDoodle.tsx',       'Strolling outdoors'),
    ('doodle:running',         'RunningDoodle.tsx',         'Running forward'),
    ('doodle:sprinting',       'SprintingDoodle.tsx',       'Sprinting fast'),
    ('doodle:meditating',      'MeditatingDoodle.tsx',      'Calm meditation'),
    ('doodle:unboxing',        'UnboxingDoodle.tsx',        'Unboxing delivery'),
    ('doodle:groovy',          'GroovyDoodle.tsx',          'Celebrating win'),
    ('doodle:jumping',         'JumpingDoodle.tsx',         'Jumping with joy'),
]

HUMAAANS = [
    ('human:standing-1',  'standing/standing-1/Standing1.js',   'Engineer standing'),
    ('human:standing-3',  'standing/standing-3/Standing3.js',   'Designer walking'),
    ('human:standing-5',  'standing/standing-5/Standing5.js',   'Product lead standing'),
    ('human:standing-7',  'standing/standing-7/Standing7.js',   'Reviewer thinking'),
    ('human:standing-11', 'standing/standing-11/Standing11.js', 'Presenter gesturing'),
    ('human:standing-14', 'standing/standing-14/Standing14.js', 'Researcher with notebook'),
    ('human:standing-19', 'standing/standing-19/Standing19.js', 'Developer waving'),
    ('human:standing-22', 'standing/standing-22/Standing22.js', 'Operator checking phone'),
    ('human:sitting-1',   'sitting/sitting-1/Sitting1.js',      'Sitting with laptop'),
    ('human:sitting-2',   'sitting/sitting-2/Sitting2.js',      'Sitting reviewing notes'),
    ('human:sitting-4',   'sitting/sitting-4/Sitting4.js',      'Sitting in discussion'),
    ('human:sitting-7',   'sitting/sitting-7/Sitting7.js',      'Sitting relaxed'),
]

GITLAB_VER = '3.175.0'
GITLAB_SPOTS = [
    ('spot:rocket',    'rocket-launch-md.svg',                   'Rocket launch'),
    ('spot:pipeline',  'empty-state/empty-pipeline-md.svg',      'CI/CD pipeline'),
    ('spot:devops',    'empty-state/empty-devops-md.svg',        'DevOps workflow'),
    ('spot:ai',        'empty-state/empty-ai-catalog-md.svg',    'AI catalog'),
    ('spot:agent',     'empty-state/empty-agent-sessions-md.svg','Agent sessions'),
    ('spot:dashboard', 'empty-state/empty-dashboard-md.svg',     'Analytics dashboard'),
    ('spot:cloud',     'empty-state/empty-cloud-md.svg',         'Cloud infrastructure'),
    ('spot:cloud-ok',  'cloud-check-sm.svg',                     'Cloud verified'),
    ('spot:chart',     'empty-state/empty-chart-md.svg',         'Metrics chart'),
    ('spot:shield',    'empty-state/empty-secure-md.svg',        'Security shield'),
    ('spot:flags',     'empty-state/empty-feature-flag-md.svg',  'Feature flags'),
    ('spot:merge',     'empty-state/empty-merge-requests-md.svg','Merge request'),
    ('spot:package',   'empty-state/empty-package-md.svg',       'Package registry'),
    ('spot:search',    'empty-state/empty-search-md.svg',        'Code search'),
    ('spot:monitor',   'empty-state/empty-radar-md.svg',         'Live monitoring'),
    ('spot:workspace', 'empty-state/empty-workspaces-md.svg',    'Dev workspace'),
    ('spot:geo',       'empty-state/empty-geo-md.svg',           'Multi-region geo'),
    ('spot:schedule',  'schedule-md.svg',                        'Cron schedule'),
    ('spot:success',   'purchase-success-md.svg',                'Success state'),
    ('spot:alert',     'status/status-alert-md.svg',             'Alert warning'),
    ('spot:error-404', 'error/error-404-lg.svg',                 '404 Not Found'),
    ('spot:error-500', 'error/error-500-lg.svg',                 '500 Server Error'),
]

JSX_ATTR_MAP = {
    'fillRule=': 'fill-rule=',
    'clipRule=': 'clip-rule=',
    'strokeWidth=': 'stroke-width=',
    'strokeLinecap=': 'stroke-linecap=',
    'strokeLinejoin=': 'stroke-linejoin=',
    'strokeMiterlimit=': 'stroke-miterlimit=',
    'strokeDasharray=': 'stroke-dasharray=',
    'fillOpacity=': 'fill-opacity=',
    'strokeOpacity=': 'stroke-opacity=',
    'stopColor=': 'stop-color=',
    'stopOpacity=': 'stop-opacity=',
    'xlinkHref=': 'href=',
    'xmlnsXlink=': 'xmlns:xlink=',
}

COLOR_MAP = {
    '{ink}': '"var(--dk-ill-ink)"',
    '{accent}': '"var(--dk-ill-accent)"',
    '{skinColor}': '"var(--dk-ill-skin)"',
    '{darken(skinColor)}': '"var(--dk-ill-skin-dark)"',
    '{hairColor}': '"var(--dk-ill-hair)"',
    '{darken(hairColor)}': '"var(--dk-ill-hair)"',
    '{coatColor}': '"var(--dk-ill-accent)"',
    '{darken(coatColor)}': '"var(--dk-ill-accent-dark)"',
    '{shirtColor}': '"var(--dk-ill-shirt)"',
    '{darken(shirtColor)}': '"var(--dk-ill-shirt-dark)"',
    '{pantColor}': '"var(--dk-ill-pant)"',
    '{darken(pantColor)}': '"var(--dk-ill-pant-dark)"',
    '{shoeColor}': '"var(--dk-ill-shoe)"',
    '{darken(shoeColor)}': '"var(--dk-ill-shoe-dark)"',
    '{objectColor}': '"var(--dk-ill-obj)"',
    '{darken(objectColor)}': '"var(--dk-ill-obj-dark)"',
    '{hatColor}': '"var(--dk-ill-accent)"',
    '{darken(hatColor)}': '"var(--dk-ill-accent-dark)"',
    '{wheelchairColor}': '"var(--dk-ill-obj)"',
    '{darken(wheelchairColor)}': '"var(--dk-ill-obj-dark)"',
    '{backgroundColor}': '"var(--dk-ill-bg)"',
}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={'User-Agent': 'docs-kit-art-pack'})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode('utf-8', 'replace')


def round_floats(svg: str, integers: bool = False) -> str:
    def repl(m):
        num = float(m.group(0))
        if integers:
            return str(int(round(num)))
        r = round(num, 1)
        if r == int(r):
            return str(int(r))
        return f'{r:.1f}'
    return re.sub(r'\b\d+\.\d+\b' if integers else r'\b\d+\.\d{2,}\b', repl, svg)


def extract_jsx_svg(src: str) -> tuple[str, str]:
    m = re.search(r'<svg\b([^>]*)>([\s\S]*?)</svg>', src)
    if not m:
        raise ValueError('No <svg> found')
    open_attrs, body = m.group(1), m.group(2)

    # viewBox can be viewBox="0 0 380 480" or viewBox={`0 0 380 480`}
    vb_m = re.search(r'viewBox=(?:"([^"]+)"|\{`([^`]+)`\}|\{\'([^\']+)\'\})', open_attrs)
    if not vb_m:
        raise ValueError(f'No viewBox in {open_attrs}')
    vb = vb_m.group(1) or vb_m.group(2) or vb_m.group(3)

    # Replace JSX template literals like id={`mask-2-${uniqueId}`} / mask={`url(#mask-2-${uniqueId})`} / xlinkHref={`#path-1-${uniqueId}`}
    body = re.sub(r'\{`([^`]*)`\}', lambda mm: '"' + mm.group(1).replace('${uniqueId}', '__ID__') + '"', body)

    # Replace JSX color expressions & JSX camelCase attrs
    for k, v in COLOR_MAP.items():
        body = body.replace(k, v)
    # Catch any darken(color, ...) variant or remaining *Color prop
    body = re.sub(r'\{darken\(([a-zA-Z]+)(?:,\s*[^)]+)?\)\}', lambda mm: COLOR_MAP.get(f'{{darken({mm.group(1)})}}', '"var(--dk-ill-accent-dark)"'), body)
    body = re.sub(r'\{[a-zA-Z]+Color\}', '"var(--dk-ill-obj)"', body)
    for k, v in JSX_ATTR_MAP.items():
        body = body.replace(k, v)

    # Strip JSX comments {/* ... */} and non-referenced decorative ids (keep mask/path/clip/grad ids!)
    body = re.sub(r'\{/\*[\s\S]*?\*/\}', '', body)
    body = re.sub(r'\s+id="(?!path-|mask-|clip|grad|linear|radial|filter|__ID__)[^"]*"', '', body)
    body = re.sub(r'\s+className=\{[^}]+\}', '', body)
    body = re.sub(r'\s+className="[^"]*"', '', body)

    # Verify no stray JSX braces remain
    stray = re.findall(r'\{[^}]+\}', body)
    if stray:
        raise ValueError(f'Unconverted JSX expressions: {stray[:5]}')

    # Scope any remaining static ids (e.g. from defs/masks) if not already containing __ID__
    ids = set(re.findall(r'\bid="([^"]+)"', body))
    for oid in ids:
        if '__ID__' not in oid:
            nid = f'{oid}-__ID__'
            body = body.replace(f'id="{oid}"', f'id="{nid}"')
            body = body.replace(f'url(#{oid})', f'url(#{nid})')
            body = body.replace(f'href="#{oid}"', f'href="#{nid}"')

    # Clean whitespace ONLY — never mutate numeric coordinates inside relative SVG d="..." paths
    body = re.sub(r'\s+', ' ', body).strip()
    body = re.sub(r'>\s+<', '><', body)
    return vb, body


def extract_raw_svg(src: str) -> tuple[str, str]:
    m = re.search(r'<svg\b([^>]*)>([\s\S]*?)</svg>', src)
    if not m:
        raise ValueError('No <svg> found')
    open_attrs, body = m.group(1), m.group(2)
    vb_m = re.search(r'viewBox="([^"]+)"', open_attrs)
    if not vb_m:
        w_m = re.search(r'width="(\d+)"', open_attrs)
        h_m = re.search(r'height="(\d+)"', open_attrs)
        vb = f'0 0 {w_m.group(1) if w_m else 144} {h_m.group(1) if h_m else 144}'
    else:
        vb = vb_m.group(1)
    body = re.sub(r'<!--[\s\S]*?-->', '', body)
    # Scope internal ids for multi-instance safety
    ids = set(re.findall(r'\bid="([^"]+)"', body))
    for oid in ids:
        if '__ID__' not in oid:
            nid = f'{oid}-__ID__'
            body = body.replace(f'id="{oid}"', f'id="{nid}"')
            body = body.replace(f'url(#{oid})', f'url(#{nid})')
            body = body.replace(f'href="#{oid}"', f'href="#{nid}"')
            body = body.replace(f'xlink:href="#{oid}"', f'href="#{nid}"')
    body = re.sub(r'\s+', ' ', body).strip()
    body = re.sub(r'>\s+<', '><', body)
    return vb, body


def main():
    items = {}
    meta = []

    print('Fetching Open Doodles (CC0)...')
    for key, fname, label in DOODLES:
        url = f'https://raw.githubusercontent.com/lunahq/react-open-doodles/master/src/components/{fname}'
        vb, body = extract_jsx_svg(fetch(url))
        items[key] = {'vb': vb, 'pack': 'doodle', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    print('Fetching Humaaans (CC0)...')
    for key, rel, label in HUMAAANS:
        url = f'https://raw.githubusercontent.com/jzarca01/react-humaaans/master/src/components/{rel}'
        vb, body = extract_jsx_svg(fetch(url))
        items[key] = {'vb': vb, 'pack': 'human', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    print('Fetching GitLab Pajamas Tech Spots (MIT)...')
    for key, rel, label in GITLAB_SPOTS:
        url = f'https://cdn.jsdelivr.net/npm/@gitlab/svgs@{GITLAB_VER}/dist/illustrations/{rel}'
        vb, body = extract_raw_svg(fetch(url))
        items[key] = {'vb': vb, 'pack': 'spot', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    js = (
        f'/* dk-art-pack — Curated offline vector illustration library for <dk-illust> ({len(items)} SVGs).\n'
        '   Lazy-loaded ONLY when <dk-illust> is present on a page.\n'
        '   Licenses:\n'
        '     - doodle:*  Open Doodles by Pablo Stanley (CC0 Public Domain)\n'
        '     - human:*   Humaaans by Pablo Stanley (CC0 Public Domain)\n'
        '     - spot:*    GitLab Pajamas Illustrations by GitLab Inc. (MIT License)\n'
        '   Regenerate with: python3 bin/build-art-pack.py\n'
        '*/\n'
        'window.DK_ART_PACK = ' + json.dumps(items, separators=(',', ':'), ensure_ascii=True) + ';\n'
    )
    OUT.write_text(js, encoding='utf-8')
    total_kb = len(js.encode('utf-8')) / 1024
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(items)} illustrations, {total_kb:.1f} KB raw')
    for k, sz in sorted(meta, key=lambda x: -x[1])[:8]:
        print(f'  largest: {k:24s} {sz/1024:.1f} KB')


if __name__ == '__main__':
    main()
