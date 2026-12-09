#!/usr/bin/env python3
"""Build tools/illustrate/art-pack.js from verified CC0 & MIT open-source SVG sources.

Sources & Licenses:
  - Open Doodles by Pablo Stanley (CC0-1.0 Public Domain) via lunahq/react-open-doodles (MIT)
  - Humaaans by Pablo Stanley (CC0-1.0 Public Domain) via jzarca01/react-humaaans (MIT)
  - GitLab Pajamas Illustrations by GitLab Inc. (MIT) via @gitlab/svgs@3.175.0
"""
import json
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'tools' / 'illustrate' / 'art-pack.js'

DOODLE_SHA = '5f36351f860e'
HUMAN_SHA = 'bab6c5337687'
GITLAB_VER = '3.175.0'

# 16 core Open Doodles bundled offline (remaining 16 load on-demand via jsDelivr in illust.js)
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
    ('doodle:float',           'FloatDoodle.tsx',           'Floating ideas'),
    ('doodle:levitate',        'LevitateDoodle.tsx',        'Levitating creative'),
    ('doodle:plant',           'PlantDoodle.tsx',           'Growing plant'),
    ('doodle:reading-side',    'ReadingSideDoodle.tsx',     'Deep study'),
]

# 16 core Humaaans bundled offline (remaining 16 load on-demand via jsDelivr in illust.js)
HUMAAANS = [
    ('human:standing-1',  'standing/standing-1/Standing1.js',   'Engineer standing'),
    ('human:standing-2',  'standing/standing-2/Standing2.js',   'Architect pointing'),
    ('human:standing-3',  'standing/standing-3/Standing3.js',   'Designer walking'),
    ('human:standing-5',  'standing/standing-5/Standing5.js',   'Product lead standing'),
    ('human:standing-7',  'standing/standing-7/Standing7.js',   'Reviewer thinking'),
    ('human:standing-9',  'standing/standing-9/Standing9.js',   'Team lead greeting'),
    ('human:standing-11', 'standing/standing-11/Standing11.js', 'Presenter gesturing'),
    ('human:standing-14', 'standing/standing-14/Standing14.js', 'Researcher with notebook'),
    ('human:standing-16', 'standing/standing-16/Standing16.js', 'Consultant discussing'),
    ('human:standing-19', 'standing/standing-19/Standing19.js', 'Developer waving'),
    ('human:standing-22', 'standing/standing-22/Standing22.js', 'Operator checking phone'),
    ('human:standing-24', 'standing/standing-24/Standing24.js', 'Builder stepping forward'),
    ('human:sitting-1',   'sitting/sitting-1/Sitting1.js',      'Sitting with laptop'),
    ('human:sitting-2',   'sitting/sitting-2/Sitting2.js',      'Sitting reviewing notes'),
    ('human:sitting-4',   'sitting/sitting-4/Sitting4.js',      'Sitting in discussion'),
    ('human:sitting-7',   'sitting/sitting-7/Sitting7.js',      'Sitting relaxed'),
]

# 26 core GitLab Pajamas engineering spots bundled offline (50+ more on-demand via gitlab:*)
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
    ('spot:key',       'empty-state/empty-key-md.svg',           'SSH & API keys'),
    ('spot:secrets',   'empty-state/empty-secrets-md.svg',       'Secrets vault'),
    ('spot:milestone', 'empty-state/empty-milestone-md.svg',     'Release milestone'),
    ('spot:issues',    'empty-state/empty-issues-md.svg',        'Issue tracker'),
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
    '{ink}': '"var(--vz-ill-ink)"',
    '{accent}': '"var(--vz-ill-accent)"',
    '{skinColor}': '"var(--vz-ill-skin)"',
    '{darken(skinColor)}': '"var(--vz-ill-skin-dark)"',
    '{lighten(skinColor)}': '"var(--vz-ill-skin-light)"',
    '{hairColor}': '"var(--vz-ill-hair)"',
    '{darken(hairColor)}': '"var(--vz-ill-hair)"',
    '{coatColor}': '"var(--vz-ill-accent)"',
    '{darken(coatColor)}': '"var(--vz-ill-accent-dark)"',
    '{shirtColor}': '"var(--vz-ill-shirt)"',
    '{darken(shirtColor)}': '"var(--vz-ill-shirt-dark)"',
    '{pantColor}': '"var(--vz-ill-pant)"',
    '{darken(pantColor)}': '"var(--vz-ill-pant-dark)"',
    '{shoeColor}': '"var(--vz-ill-shoe)"',
    '{darken(shoeColor)}': '"var(--vz-ill-shoe-dark)"',
    '{objectColor}': '"var(--vz-ill-obj)"',
    '{darken(objectColor)}': '"var(--vz-ill-obj-dark)"',
    '{hatColor}': '"var(--vz-ill-accent)"',
    '{darken(hatColor)}': '"var(--vz-ill-accent-dark)"',
    '{wheelchairColor}': '"var(--vz-ill-obj)"',
    '{darken(wheelchairColor)}': '"var(--vz-ill-obj-dark)"',
    '{backgroundColor}': '"var(--vz-ill-bg)"',
}

NUM_RE = re.compile(r'[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?')


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={'User-Agent': 'vizbox-art-pack'})
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read().decode('utf-8', 'replace')


def _fmt_num(v: float, prec: int) -> str:
    r = round(v, prec)
    if r == 0:
        return '0'
    if prec == 0:
        return str(int(r))
    s = f'{r:.{prec}f}'.rstrip('0').rstrip('.')
    if s.startswith('0.'):
        s = s[1:]
    elif s.startswith('-0.'):
        s = '-' + s[2:]
    return s


def optimize_path_d(d: str, prec: int = 1) -> str:
    """Lossless-drift SVG path precision compressor (exact W3C path + arc flag grammar).

    Tracks exact floating-point cursor vs rounded cursor so relative commands
    compensate rounding residuals and never accumulate drift across long paths.
    """
    n = len(d)
    pos = 0
    out: list[str] = []
    cmd = ''
    cx = cy = sx = sy = 0.0
    rcx = rcy = rsx = rsy = 0.0

    def skip_ws():
        nonlocal pos
        while pos < n and d[pos] in ' \t\r\n,':
            pos += 1

    def read_num() -> float:
        nonlocal pos
        skip_ws()
        m = NUM_RE.match(d, pos)
        if not m:
            raise ValueError(f'bad num at {pos}')
        pos = m.end()
        return float(m.group(0))

    def read_flag() -> str:
        nonlocal pos
        skip_ws()
        if pos >= n or d[pos] not in '01':
            raise ValueError(f'bad flag at {pos}')
        ch = d[pos]
        pos += 1
        return ch

    def push_str(s: str):
        if out:
            prev = out[-1]
            tail = prev.split(' ')[-1].split('-')[-1]
            if not (prev[-1].isalpha() or s[0] == '-' or (s[0] == '.' and '.' in tail)):
                out.append(' ')
        out.append(s)

    def push_nums(nums):
        for v in nums:
            push_str(_fmt_num(v, prec))

    try:
        while True:
            skip_ws()
            if pos >= n:
                break
            if d[pos].isalpha():
                cmd = d[pos]
                pos += 1
                out.append(cmd)
                if cmd in ('Z', 'z'):
                    cx, cy, rcx, rcy = sx, sy, rsx, rsy
                    continue
            else:
                if cmd == 'M':
                    cmd = 'L'
                elif cmd == 'm':
                    cmd = 'l'
            c = cmd
            if c in ('M', 'L', 'T'):
                x, y = read_num(), read_num()
                cx, cy = x, y
                rx, ry = round(x, prec), round(y, prec)
                rcx, rcy = rx, ry
                if c == 'M':
                    sx, sy, rsx, rsy = cx, cy, rcx, rcy
                push_nums((rx, ry))
            elif c in ('m', 'l', 't'):
                dx, dy = read_num(), read_num()
                cx += dx
                cy += dy
                rdx = round(cx - rcx, prec)
                rdy = round(cy - rcy, prec)
                rcx += rdx
                rcy += rdy
                if c == 'm':
                    sx, sy, rsx, rsy = cx, cy, rcx, rcy
                push_nums((rdx, rdy))
            elif c == 'H':
                x = read_num()
                cx = x
                rcx = round(x, prec)
                push_nums((rcx,))
            elif c == 'h':
                dx = read_num()
                cx += dx
                rdx = round(cx - rcx, prec)
                rcx += rdx
                push_nums((rdx,))
            elif c == 'V':
                y = read_num()
                cy = y
                rcy = round(y, prec)
                push_nums((rcy,))
            elif c == 'v':
                dy = read_num()
                cy += dy
                rdy = round(cy - rcy, prec)
                rcy += rdy
                push_nums((rdy,))
            elif c == 'C':
                x1, y1, x2, y2, x, y = (read_num() for _ in range(6))
                cx, cy = x, y
                rx, ry = round(x, prec), round(y, prec)
                rcx, rcy = rx, ry
                push_nums((x1, y1, x2, y2, rx, ry))
            elif c == 'c':
                dx1, dy1, dx2, dy2, dx, dy = (read_num() for _ in range(6))
                rdx1, rdy1 = round((cx + dx1) - rcx, prec), round((cy + dy1) - rcy, prec)
                rdx2, rdy2 = round((cx + dx2) - rcx, prec), round((cy + dy2) - rcy, prec)
                cx += dx
                cy += dy
                rdx, rdy = round(cx - rcx, prec), round(cy - rcy, prec)
                rcx += rdx
                rcy += rdy
                push_nums((rdx1, rdy1, rdx2, rdy2, rdx, rdy))
            elif c in ('S', 'Q'):
                x1, y1, x, y = (read_num() for _ in range(4))
                cx, cy = x, y
                rcx, rcy = round(x, prec), round(y, prec)
                push_nums((x1, y1, rcx, rcy))
            elif c in ('s', 'q'):
                dx1, dy1, dx, dy = (read_num() for _ in range(4))
                rdx1, rdy1 = round((cx + dx1) - rcx, prec), round((cy + dy1) - rcy, prec)
                cx += dx
                cy += dy
                rdx, rdy = round(cx - rcx, prec), round(cy - rcy, prec)
                rcx += rdx
                rcy += rdy
                push_nums((rdx1, rdy1, rdx, rdy))
            elif c in ('A', 'a'):
                rx_a, ry_a, rot = read_num(), read_num(), read_num()
                f1, f2 = read_flag(), read_flag()
                x, y = read_num(), read_num()
                push_nums((rx_a, ry_a, rot))
                push_str(f1)
                out.append(f2)
                if c == 'A':
                    cx, cy = x, y
                    rcx, rcy = round(x, prec), round(y, prec)
                    sx_str = _fmt_num(rcx, prec)
                    out.append(sx_str if sx_str[0] == '-' else ' ' + sx_str)
                    push_str(_fmt_num(rcy, prec))
                else:
                    cx += x
                    cy += y
                    rdx, rdy = round(cx - rcx, prec), round(cy - rcy, prec)
                    rcx += rdx
                    rcy += rdy
                    sx_str = _fmt_num(rdx, prec)
                    out.append(sx_str if sx_str[0] == '-' else ' ' + sx_str)
                    push_str(_fmt_num(rdy, prec))
            else:
                return d
    except Exception:
        return d
    return ''.join(out)


def optimize_svg_body(body: str, prec: int = 1) -> str:
    body = re.sub(r'(\s)d="([^"]+)"', lambda m: f'{m.group(1)}d="{optimize_path_d(m.group(2), prec)}"', body)
    # Trim verbose Sketch decimals like translate(34.000000, 14.000000) or 84.439497
    body = re.sub(r'transform="([^"]+)"', lambda m: 'transform="' + re.sub(
        r'-?\d+\.\d+',
        lambda nm: _fmt_num(float(nm.group(0)), 2),
        m.group(1),
    ) + '"', body)
    body = re.sub(r'\s+/>', '/>', body)
    body = re.sub(r'\s+>', '>', body)
    return body


def extract_jsx_svg(src: str, prec: int = 1) -> tuple[str, str]:
    m = re.search(r'<svg\b([^>]*)>([\s\S]*?)</svg>', src)
    if not m:
        raise ValueError('No <svg> found')
    open_attrs, body = m.group(1), m.group(2)

    vb_m = re.search(r'viewBox=(?:"([^"]+)"|\{`([^`]+)`\}|\{\'([^\']+)\'\})', open_attrs)
    if not vb_m:
        raise ValueError(f'No viewBox in {open_attrs}')
    vb = vb_m.group(1) or vb_m.group(2) or vb_m.group(3)

    body = re.sub(r'\{`([^`]*)`\}', lambda mm: '"' + mm.group(1).replace('${uniqueId}', '__ID__') + '"', body)

    for k, v in COLOR_MAP.items():
        body = body.replace(k, v)
    body = re.sub(
        r'\{darken\(([a-zA-Z]+)(?:,\s*[^)]+)?\)\}',
        lambda mm: COLOR_MAP.get(f'{{darken({mm.group(1)})}}', '"var(--vz-ill-accent-dark)"'),
        body,
    )
    body = re.sub(
        r'\{lighten\(([a-zA-Z]+)(?:,\s*[^)]+)?\)\}',
        lambda mm: COLOR_MAP.get(f'{{lighten({mm.group(1)})}}', '"var(--vz-ill-skin-light)"'),
        body,
    )
    body = re.sub(r'\{[a-zA-Z]+Color\}', '"var(--vz-ill-obj)"', body)
    for k, v in JSX_ATTR_MAP.items():
        body = body.replace(k, v)

    body = re.sub(r'\{/\*[\s\S]*?\*/\}', '', body)
    body = re.sub(r'\s+id="(?!path-|mask-|clip|grad|linear|radial|filter|__ID__)[^"]*"', '', body)
    body = re.sub(r'\s+className=\{[^}]+\}', '', body)
    body = re.sub(r'\s+className="[^"]*"', '', body)

    stray = re.findall(r'\{[^}]+\}', body)
    if stray:
        raise ValueError(f'Unconverted JSX expressions: {stray[:5]}')

    ids = set(re.findall(r'\bid="([^"]+)"', body))
    for oid in ids:
        if '__ID__' not in oid:
            nid = f'{oid}-__ID__'
            body = body.replace(f'id="{oid}"', f'id="{nid}"')
            body = body.replace(f'url(#{oid})', f'url(#{nid})')
            body = body.replace(f'href="#{oid}"', f'href="#{nid}"')

    body = re.sub(r'\s+', ' ', body).strip()
    body = re.sub(r'>\s+<', '><', body)
    body = optimize_svg_body(body, prec=prec)
    return vb, body


def extract_raw_svg(src: str, prec: int = 2) -> tuple[str, str]:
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
    body = optimize_svg_body(body, prec=prec)
    return vb, body


def main():
    items = {}
    meta = []

    print(f'Fetching {len(DOODLES)} core Open Doodles (CC0-1.0)...')
    for key, fname, label in DOODLES:
        url = f'https://cdn.jsdelivr.net/gh/lunahq/react-open-doodles@{DOODLE_SHA}/src/components/{fname}'
        vb, body = extract_jsx_svg(fetch(url), prec=0)
        items[key] = {'vb': vb, 'pack': 'doodle', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    print(f'Fetching {len(HUMAAANS)} core Humaaans (CC0-1.0)...')
    for key, rel, label in HUMAAANS:
        url = f'https://cdn.jsdelivr.net/gh/jzarca01/react-humaaans@{HUMAN_SHA}/src/components/{rel}'
        vb, body = extract_jsx_svg(fetch(url), prec=1)
        items[key] = {'vb': vb, 'pack': 'human', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    print(f'Fetching {len(GITLAB_SPOTS)} core GitLab Pajamas Tech Spots (MIT)...')
    for key, rel, label in GITLAB_SPOTS:
        url = f'https://cdn.jsdelivr.net/npm/@gitlab/svgs@{GITLAB_VER}/dist/illustrations/{rel}'
        vb, body = extract_raw_svg(fetch(url), prec=2)
        items[key] = {'vb': vb, 'pack': 'spot', 'label': label, 'svg': body}
        meta.append((key, len(body)))

    js = (
        f'/* vz-art-pack — Curated offline vector illustration library for <vz-illust> ({len(items)} SVGs).\n'
        '   Lazy-loaded ONLY when <vz-illust> is present on a page.\n'
        '   Licenses:\n'
        '     - doodle:*  Open Doodles by Pablo Stanley (CC0-1.0 Public Domain)\n'
        '     - human:*   Humaaans by Pablo Stanley (CC0-1.0 Public Domain)\n'
        '     - spot:*    GitLab Pajamas Illustrations by GitLab Inc. (MIT)\n'
        '   Regenerate with: python3 bin/build-art-pack.py\n'
        '*/\n'
        'window.VZ_ART_PACK = ' + json.dumps(items, separators=(',', ':'), ensure_ascii=True) + ';\n'
    )
    OUT.write_text(js, encoding='utf-8')
    total_kb = len(js.encode('utf-8')) / 1024
    print(f'Wrote {OUT.relative_to(ROOT)}: {len(items)} illustrations, {total_kb:.1f} KB raw')
    by_pack = {}
    for k, sz in meta:
        p = k.split(':')[0]
        by_pack[p] = by_pack.get(p, 0) + sz
    for p, sz in sorted(by_pack.items()):
        print(f'  pack {p:8s}: {sz/1024:.1f} KB')
    for k, sz in sorted(meta, key=lambda x: -x[1])[:6]:
        print(f'  largest: {k:24s} {sz/1024:.1f} KB')


if __name__ == '__main__':
    main()
