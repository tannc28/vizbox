/* vz-illust — Studio-grade vector illustration library (58 offline CC0/MIT SVGs + 2,200+ on-demand CDN scenes across 8 permissive open-source packs + custom SVG URLs).
   Attrs: name="doodle:coffee | human:standing-5 | spot:pipeline | flowbite:woman-working-servers | gitlab:empty-state/empty-ai-catalog-md | peep:standing-1 | vjy:coding | carbon:kubernetes"
          src="https://example.com/custom.svg" (render ANY custom SVG URL with sanitization, dark-mode adaptation, lightbox & SVG/2x PNG export)
          tone="accent|info|ok|warn|bad|idea|muted" height="210" align="center|left|right"
          caption="..." frame="card|none" (default frameless) adapt="auto|ink|none" flip exportable="true|false"
   Packs (326 curated cataloged + 2,200+ reachable on-demand, all CC0-1.0 / MIT / Apache-2.0):
     - doodle:*   32 Open Doodles editorial ink-and-accent scenes (16 offline + 16 CDN, CC0-1.0)
     - human:*    32 Humaaans flat editorial human figures (16 offline + 16 CDN, CC0-1.0)
     - spot:*     26 offline GitLab Pajamas technical spot illustrations (MIT)
     - flowbite:* 54 on-demand Flowbite 3D product scenes via jsDelivr (MIT, auto Light/Dark)
     - gitlab:*   50 curated (253 total) on-demand GitLab Pajamas SVGs via jsDelivr (MIT, CSS-var native)
     - peep:*     36 curated (153 total) on-demand Open Peeps characters via jsDelivr (CC0-1.0, dark-mode native)
     - vjy:*      48 curated (130 total) on-demand illlustrations.co colorful scenes via jsDelivr (MIT)
     - carbon:*   48 curated (1,584 total) on-demand IBM Carbon enterprise pictograms via jsDelivr (Apache-2.0, tone-aware)
   API: VZ.listIllusts(), VZ.listIllustPacks(), VZ.registerIllust(name, { vb, svg, pack, label }),
        VZ.registerIllustPack(prefix, { label, license, resolveUrl, items, transform, themeAware }). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';

  // Pinned, live-verified jsDelivr CDN bases (zero tarball bloat)
  const DOODLE_CDN   = 'https://cdn.jsdelivr.net/gh/lunahq/react-open-doodles@5f36351f860e/src/components';
  const HUMAN_CDN    = 'https://cdn.jsdelivr.net/gh/jzarca01/react-humaaans@bab6c5337687/src/components';
  const FLOWBITE_CDN = 'https://cdn.jsdelivr.net/gh/themesberg/flowbite-illustrations@8e5c17ff01b9/src/3d';
  const GITLAB_VER   = '3.175.0';
  const GITLAB_CDN   = `https://cdn.jsdelivr.net/npm/@gitlab/svgs@${GITLAB_VER}/dist/illustrations`;
  const PEEP_CDN     = 'https://cdn.jsdelivr.net/gh/Hantuhan/peepstudio@3bad422845c4/public/peeps/templates';
  const VJY_CDN      = 'https://cdn.jsdelivr.net/gh/realvjy/illlustrations@b6d6f3286995/content/illlustrations';
  const CARBON_VER   = '12.89.0';
  const CARBON_CDN   = `https://cdn.jsdelivr.net/npm/@carbon/pictograms@${CARBON_VER}/src/svg`;

  // ==========================================================================
  // Curated On-Demand CDN Catalogs (parsed by both browser runtime & MCP/CLI)
  // ==========================================================================

  // 16 additional Open Doodles on-demand (16 core bundled offline in art-pack.js -> 32 total, CC0-1.0)
  const DOODLE_CDN_CATALOG = [
    ['doodle:ballet',         'BalletDoodle.tsx',        'Ballet balance'],
    ['doodle:clumsy',         'ClumsyDoodle.tsx',        'Clumsy stumble'],
    ['doodle:dancing',        'DancingDoodle.tsx',       'Dancing celebration'],
    ['doodle:doggie',         'DoggieDoodle.tsx',        'Playful dog'],
    ['doodle:dog-jump',       'DogJumpDoodle.tsx',       'Dog leaping'],
    ['doodle:ice-cream',      'IceCreamDoodle.tsx',      'Ice cream treat'],
    ['doodle:laying',         'LayingDoodle.tsx',        'Relaxing & daydreaming'],
    ['doodle:loving',         'LovingDoodle.tsx',        'Care & gratitude'],
    ['doodle:moshing',        'MoshingDoodle.tsx',       'High energy rock'],
    ['doodle:petting',        'PettingDoodle.tsx',       'Petting companion'],
    ['doodle:roller-skating', 'RollerSkatingDoodle.tsx', 'Roller skating'],
    ['doodle:rolling',        'RollingDoodle.tsx',       'Rolling forward'],
    ['doodle:selfie',         'SelfieDoodle.tsx',        'Taking selfie'],
    ['doodle:sleek',          'SleekDoodle.tsx',         'Sleek style'],
    ['doodle:swinging',       'SwingingDoodle.tsx',      'Swinging freely'],
    ['doodle:zombieing',      'ZombieingDoodle.tsx',     'Late-night debugging'],
  ];

  // 16 additional Humaaans on-demand (16 core bundled offline in art-pack.js -> all 32 total, CC0-1.0)
  const HUMAN_CDN_CATALOG = [
    ['human:standing-4',  'standing/standing-4/Standing4.js',   'Engineer explaining'],
    ['human:standing-6',  'standing/standing-6/Standing6.js',   'Analyst observing'],
    ['human:standing-8',  'standing/standing-8/Standing8.js',   'Strategist pausing'],
    ['human:standing-10', 'standing/standing-10/Standing10.js', 'Collaborator walking'],
    ['human:standing-12', 'standing/standing-12/Standing12.js', 'Advisor gesturing'],
    ['human:standing-13', 'standing/standing-13/Standing13.js', 'Designer carrying notes'],
    ['human:standing-15', 'standing/standing-15/Standing15.js', 'Founder welcoming'],
    ['human:standing-17', 'standing/standing-17/Standing17.js', 'Mentor presenting'],
    ['human:standing-18', 'standing/standing-18/Standing18.js', 'Teammate smiling'],
    ['human:standing-20', 'standing/standing-20/Standing20.js', 'Specialist listening'],
    ['human:standing-21', 'standing/standing-21/Standing21.js', 'Engineer holding tablet'],
    ['human:standing-23', 'standing/standing-23/Standing23.js', 'Lead standing confident'],
    ['human:sitting-3',   'sitting/sitting-3/Sitting3.js',      'Sitting deep in thought'],
    ['human:sitting-5',   'sitting/sitting-5/Sitting5.js',      'Sitting with tablet'],
    ['human:sitting-6',   'sitting/sitting-6/Sitting6.js',      'Sitting in pairing session'],
    ['human:sitting-8',   'sitting/sitting-8/Sitting8.js',      'Sitting sketching ideas'],
  ];

  // Full 54 Flowbite 3D Illustrations (MIT, auto Light + Dark via -dark.svg)
  const FLOWBITE_LIGHT_ONLY = new Set(['woman-reading-paper-receipt']);
  const FLOWBITE_CATALOG = [
    ['flowbite:woman-working-servers',           'Server operations'],
    ['flowbite:group-brainstorming',             'Team brainstorming'],
    ['flowbite:woman-cyber-security',            'Cyber security'],
    ['flowbite:man-working-programs',            'Coding workstation'],
    ['flowbite:employees-working-charts',        'Team analytics'],
    ['flowbite:woman-rocket-flying',             'Product launch'],
    ['flowbite:authentication-form-fields',      'Auth & login'],
    ['flowbite:smartphone-charts',               'Mobile analytics'],
    ['flowbite:laptop-server-error',             'Incident outage'],
    ['flowbite:people-connecting',               'Network & API'],
    ['flowbite:password-lock-key',               'Zero-trust lock'],
    ['flowbite:woman-laptop-chart',              'Metrics review'],
    ['flowbite:man-adjusting-settings',          'System config'],
    ['flowbite:document-folders',                'Document archive'],
    ['flowbite:credit-card-payment-receipt',     'Checkout & billing'],
    ['flowbite:woman-map',                       'Location & geo'],
    ['flowbite:404-not-found-shopping',          '404 empty cart'],
    ['flowbite:404-not-found-smiley',            '404 not found'],
    ['flowbite:balloon-package-flying',          'Parcel delivery'],
    ['flowbite:couple-dancing-music',            'Celebration & music'],
    ['flowbite:employees-working-office',        'Office collaboration'],
    ['flowbite:gaming-controller-ghosts',        'Gaming & interactive'],
    ['flowbite:laptop-404-not-found-error',      'Laptop 404 error'],
    ['flowbite:man-car-service-repairing',       'Maintenance & repair'],
    ['flowbite:man-clock-shopping-charts',       'Time & growth metrics'],
    ['flowbite:man-credit-card',                 'Card checkout'],
    ['flowbite:man-drawing',                     'Creative design'],
    ['flowbite:man-pointing-smartphone',         'Mobile onboarding'],
    ['flowbite:man-question-marks',              'FAQ & troubleshooting'],
    ['flowbite:man-repairing',                   'System debugging'],
    ['flowbite:man-review-stars',                'Ratings & reviews'],
    ['flowbite:man-vr-headset',                  'VR & spatial computing'],
    ['flowbite:man-working-question-mark',       'Help & support'],
    ['flowbite:smartphone-application-features', 'Mobile app features'],
    ['flowbite:smartphone-crypto-charts',        'Live trading charts'],
    ['flowbite:store-discount-open',             'Storefront launch'],
    ['flowbite:wallet-money',                    'Billing & wallet'],
    ['flowbite:woman-cooking-kitchen',           'Kitchen & lifestyle'],
    ['flowbite:woman-earth-hugging',             'Sustainability & climate'],
    ['flowbite:woman-exchanging-money',          'Currency exchange'],
    ['flowbite:woman-fitness-gym',               'Health & wellness'],
    ['flowbite:woman-laptop-chatting',           'Customer support chat'],
    ['flowbite:woman-laptop-sitting',            'Remote developer'],
    ['flowbite:woman-laptop-standing',           'Standing desk review'],
    ['flowbite:woman-mindfulness-yoga',          'Focus & mindfulness'],
    ['flowbite:woman-reading-paper-receipt',     'Invoice & receipt'],
    ['flowbite:woman-real-estate-selling',       'Property & real estate'],
    ['flowbite:woman-scooter-transporting',      'Fast courier'],
    ['flowbite:woman-shopping-cart',             'E-commerce cart'],
    ['flowbite:woman-shopping-discount',         'Promotions & deals'],
    ['flowbite:woman-shopping-online',           'Online checkout'],
    ['flowbite:woman-shopping-window',           'Product discovery'],
    ['flowbite:woman-tutoring-classroom',        'Workshop & training'],
    ['flowbite:woman-vr-headset',                'Immersive XR demo'],
  ];

  // 50 curated GitLab Pajamas engineering/DevOps/AI/security/status/error SVGs (MIT, 253 total reachable)
  const GITLAB_CATALOG = [
    ['gitlab:empty-state/empty-access-md',            'Access control'],
    ['gitlab:empty-state/empty-access-token-md',      'Personal access tokens'],
    ['gitlab:empty-state/empty-activity-md',          'Activity stream'],
    ['gitlab:empty-state/empty-admin-apps-md',        'Admin OAuth apps'],
    ['gitlab:empty-state/empty-agent-sessions-md',    'AI agent sessions'],
    ['gitlab:empty-state/empty-ai-catalog-md',        'AI model catalog'],
    ['gitlab:empty-state/empty-artifacts-md',         'Build artifacts'],
    ['gitlab:empty-state/empty-catalog-md',           'Component catalog'],
    ['gitlab:empty-state/empty-chart-md',             'Telemetry chart'],
    ['gitlab:empty-state/empty-cloud-md',             'Cloud deployment'],
    ['gitlab:empty-state/empty-commit-md',            'Git commit history'],
    ['gitlab:empty-state/empty-dashboard-md',         'Operations dashboard'],
    ['gitlab:empty-state/empty-devops-md',            'DevOps lifecycle'],
    ['gitlab:empty-state/empty-environment-md',       'Deploy environments'],
    ['gitlab:empty-state/empty-epic-md',              'Roadmap epics'],
    ['gitlab:empty-state/empty-feature-flag-md',      'Feature flags'],
    ['gitlab:empty-state/empty-geo-md',               'Geo replication'],
    ['gitlab:empty-state/empty-groups-md',            'Team groups'],
    ['gitlab:empty-state/empty-issues-md',            'Issue tracker'],
    ['gitlab:empty-state/empty-job-failed-md',        'CI job failed'],
    ['gitlab:empty-state/empty-job-manual-md',        'Manual deploy gate'],
    ['gitlab:empty-state/empty-job-pending-md',       'CI job pending'],
    ['gitlab:empty-state/empty-job-scheduled-md',     'Scheduled CI job'],
    ['gitlab:empty-state/empty-job-skipped-md',       'CI job skipped'],
    ['gitlab:empty-state/empty-key-md',               'SSH deploy keys'],
    ['gitlab:empty-state/empty-labels-md',            'Triage labels'],
    ['gitlab:empty-state/empty-merge-requests-md',    'Merge requests'],
    ['gitlab:empty-state/empty-milestone-md',         'Release milestones'],
    ['gitlab:empty-state/empty-organizations-md',     'Organizations'],
    ['gitlab:empty-state/empty-package-md',           'Package registry'],
    ['gitlab:empty-state/empty-piechart-md',          'Quota breakdown'],
    ['gitlab:empty-state/empty-pipeline-md',          'CI/CD pipeline'],
    ['gitlab:empty-state/empty-private-md',           'Private repository'],
    ['gitlab:empty-state/empty-projects-md',          'Code projects'],
    ['gitlab:empty-state/empty-radar-md',             'Observability radar'],
    ['gitlab:empty-state/empty-scan-alert-md',        'Vulnerability scan'],
    ['gitlab:empty-state/empty-search-md',            'Global code search'],
    ['gitlab:empty-state/empty-secrets-md',           'Secrets manager'],
    ['gitlab:empty-state/empty-secure-md',            'Security posture'],
    ['gitlab:empty-state/empty-service-desk-md',      'Service desk'],
    ['gitlab:empty-state/empty-snippets-md',          'Code snippets'],
    ['gitlab:empty-state/empty-train-md',             'Merge train'],
    ['gitlab:empty-state/empty-variables-md',         'CI/CD variables'],
    ['gitlab:empty-state/empty-wiki-md',              'Project wiki'],
    ['gitlab:empty-state/empty-workspaces-md',        'Cloud workspaces'],
    ['gitlab:error/error-403-lg',                     '403 Forbidden'],
    ['gitlab:error/error-429-lg',                     '429 Rate limited'],
    ['gitlab:error/error-502-lg',                     '502 Bad Gateway'],
    ['gitlab:error/error-503-lg',                     '503 Service Unavailable'],
    ['gitlab:status/status-success-md',               'Check passed'],
  ];

  // 36 curated Open Peeps characters (CC0-1.0 by Pablo Stanley; all 153 reachable via bust-1..105 / standing-1..30 / sitting-1..18)
  const PEEP_CATALOG = [
    ['peep:bust-1',       'Portrait bust 1'],
    ['peep:bust-2',       'Portrait bust 2'],
    ['peep:bust-3',       'Portrait bust 3'],
    ['peep:bust-4',       'Portrait bust 4'],
    ['peep:bust-5',       'Portrait bust 5'],
    ['peep:bust-7',       'Portrait bust 7'],
    ['peep:bust-9',       'Portrait bust 9'],
    ['peep:bust-11',      'Portrait bust 11'],
    ['peep:bust-14',      'Portrait bust 14'],
    ['peep:bust-18',      'Portrait bust 18'],
    ['peep:bust-22',      'Portrait bust 22'],
    ['peep:bust-27',      'Portrait bust 27'],
    ['peep:bust-33',      'Portrait bust 33'],
    ['peep:bust-40',      'Portrait bust 40'],
    ['peep:bust-48',      'Portrait bust 48'],
    ['peep:bust-55',      'Portrait bust 55'],
    ['peep:standing-1',   'Standing character 1'],
    ['peep:standing-2',   'Standing character 2'],
    ['peep:standing-3',   'Standing character 3'],
    ['peep:standing-5',   'Standing character 5'],
    ['peep:standing-7',   'Standing character 7'],
    ['peep:standing-10',  'Standing character 10'],
    ['peep:standing-12',  'Standing character 12'],
    ['peep:standing-15',  'Standing character 15'],
    ['peep:standing-18',  'Standing character 18'],
    ['peep:standing-21',  'Standing character 21'],
    ['peep:standing-25',  'Standing character 25'],
    ['peep:standing-28',  'Standing character 28'],
    ['peep:sitting-1',    'Sitting character 1'],
    ['peep:sitting-2',    'Sitting character 2'],
    ['peep:sitting-4',    'Sitting character 4'],
    ['peep:sitting-6',    'Sitting character 6'],
    ['peep:sitting-8',    'Sitting character 8'],
    ['peep:sitting-11',   'Sitting character 11'],
    ['peep:sitting-14',   'Sitting character 14'],
    ['peep:sitting-17',   'Sitting character 17'],
  ];

  // 48 curated illlustrations.co colorful scenes by Vijay Verma (MIT, 130 total reachable)
  const VJY_CATALOG = [
    ['vjy:coding',          '111/111-coding.svg',                     'Developer coding'],
    ['vjy:workstation',     '113/113-workstation.svg',                'Engineer workstation'],
    ['vjy:app-development', 'day-95/day95-app-development.svg',       'App development'],
    ['vjy:ui-ux',           'day-94/day94-ui-ux.svg',                 'UI & UX design'],
    ['vjy:programming',     'day-93/day93-programing.svg',            'Programming stack'],
    ['vjy:freelancing',     'day-92/day92-freelancing.svg',           'Independent builder'],
    ['vjy:work-from-home',  '121/121-work-from-home-1.svg',           'Remote workspace'],
    ['vjy:working',         '119/119-working.svg',                    'Focused deep work'],
    ['vjy:installing',      '112/112-installing.svg',                 'Package installation'],
    ['vjy:forget-password', '108/108-forget-password.svg',            'Password recovery'],
    ['vjy:map-location',    '109/109-map-location.svg',               'Map & geo pin'],
    ['vjy:rocket',          'day-20/day20-rocket.svg',                'Launch rocket'],
    ['vjy:robot',           'day-27/day27-my-robot.svg',              'AI assistant robot'],
    ['vjy:macbook',         '118/118-macbook.svg',                    'Laptop computer'],
    ['vjy:imac',            'day-42/day42-imac.svg',                  'Studio desktop display'],
    ['vjy:desktop',         'day-41/day41-desktop.svg',               'Desktop workstation'],
    ['vjy:pc',              'day-39/day39-pc.svg',                    'Personal computer'],
    ['vjy:macintosh',       'day-38/day38-macintosh.svg',             'Classic Macintosh'],
    ['vjy:powerbook',       'day-40/day40-powerbook-100.svg',         'Retro PowerBook'],
    ['vjy:ram',             'day-43/day43-ram.svg',                   'Memory RAM module'],
    ['vjy:hdd',             'day-44/day44-hdd.svg',                   'Hard drive storage'],
    ['vjy:gpu',             'day-45/day45-gpu-ati.svg',               'GPU compute card'],
    ['vjy:vault',           'day-5/day5-vault.svg',                   'Locked security vault'],
    ['vjy:open-vault',      'day-6/day6-open-vault.svg',              'Unlocked vault'],
    ['vjy:experiment-lab',  'day-46/day46-experiment-lab.svg',        'Experiment lab'],
    ['vjy:chemistry-lab',   'day-47/day47-chemistry-lab.svg',         'Chemistry & R&D'],
    ['vjy:medical-lab',     'day-48/day48-medical-lab.svg',           'Research lab'],
    ['vjy:power-of-pen',    '120/120-power-of-pen.svg',               'Editorial craft'],
    ['vjy:designer-wacom',  'day-70/day70-designer-fav-tool-wacom.svg','Graphics tablet'],
    ['vjy:designer-tools',  'day-71/day71-designer-tool-essential.svg','Design essentials'],
    ['vjy:color-tool',      'day-15/day15-color-tool.svg',            'Color palette swatch'],
    ['vjy:toolbox',         'day-9/day9-toolbox.svg',                 'Engineering toolbox'],
    ['vjy:notebook',        'day-69/day69-dotted-notebook.svg',       'Dotted notebook'],
    ['vjy:blackboard',      'day-11/day11-blackboard.svg',            'Chalkboard lesson'],
    ['vjy:canvas-stand',    'day-10/day10-canvas-stand.svg',          'Studio easel'],
    ['vjy:printer',         'day-8/day8-printer.svg',                 'Document printer'],
    ['vjy:calculator',      'day-37/day37-calculator.svg',            'Calculator & math'],
    ['vjy:abacus',          'day-36/day36-abacus.svg',                'Classic abacus'],
    ['vjy:vintage-camera',  'day-7/day7-vintage-camera.svg',          'Vintage camera'],
    ['vjy:polaroid',        'day-4/day4-polariod.svg',                'Instant snapshot'],
    ['vjy:gaming-console',  'day-2/day2-gaming-console.svg',          'Game controller'],
    ['vjy:gameboy',         '116/116-gameboy.svg',                    'Handheld console'],
    ['vjy:apple-watch',     'day-19/day19-apple-watch.svg',           'Wearable watch'],
    ['vjy:floppy',          'day-18/day18-floppy.svg',                'Retro floppy disk'],
    ['vjy:retro-cassette',  'day-16/day16-retro-cassette.svg',        'Audio cassette'],
    ['vjy:walkie-talkie',   'day-17/day17-walkie-talkie.svg',         'Two-way radio'],
    ['vjy:cafe',            'day-30/day30-cafe.svg',                  'Corner cafe'],
    ['vjy:building',        'day-54/day54-building.svg',              'Architecture building'],
  ];

  // 48 curated IBM Carbon Pictograms (Apache-2.0, 1,584 total reachable via carbon:<slug>)
  const CARBON_CATALOG = [
    ['carbon:ai',                        'Artificial intelligence'],
    ['carbon:ai--explainability',        'AI explainability'],
    ['carbon:ai--ready',                 'AI readiness'],
    ['carbon:ai--trust',                 'Trustworthy AI'],
    ['carbon:machine--learning--01',     'Machine learning'],
    ['carbon:robotics',                  'Robotics & automation'],
    ['carbon:analytics',                 'Data analytics'],
    ['carbon:big-data',                  'Big data'],
    ['carbon:chart--bar',                'Bar chart'],
    ['carbon:chart--line',               'Line chart'],
    ['carbon:chart--multi-line',         'Multi-series trend'],
    ['carbon:chart--pie',                'Pie breakdown'],
    ['carbon:dashboard',                 'Executive dashboard'],
    ['carbon:api',                       'API interface'],
    ['carbon:api--lifecycle',            'API lifecycle'],
    ['carbon:analyze--code',             'Code analysis'],
    ['carbon:code--generation',          'Code generation'],
    ['carbon:code--syntax',              'Source code syntax'],
    ['carbon:build-and-deploy-pipeline', 'Build & deploy pipeline'],
    ['carbon:pipeline',                  'Data pipeline'],
    ['carbon:devops',                    'DevOps cycle'],
    ['carbon:devops--loop--01',          'Continuous delivery loop'],
    ['carbon:cloud--computing',          'Cloud computing'],
    ['carbon:cloud--ecosystem',          'Cloud ecosystem'],
    ['carbon:cloud--native--01',         'Cloud native'],
    ['carbon:cloud--services',           'Cloud services'],
    ['carbon:hybrid--cloud',             'Hybrid cloud'],
    ['carbon:edge--computing',           'Edge computing'],
    ['carbon:content-delivery-network',  'Global CDN'],
    ['carbon:global--network',           'Global network'],
    ['carbon:containers',                'Container workloads'],
    ['carbon:kubernetes',                'Kubernetes cluster'],
    ['carbon:microservices',             'Microservices mesh'],
    ['carbon:servers',                   'Server fleet'],
    ['carbon:server--rack',              'Server rack'],
    ['carbon:data--centers',             'Data center'],
    ['carbon:database',                  'Database store'],
    ['carbon:data--storage',             'Block storage'],
    ['carbon:data--backup',              'Backup & recovery'],
    ['carbon:data--processing',          'Stream processing'],
    ['carbon:cybersecurity',             'Cybersecurity'],
    ['carbon:application--security',     'Application security'],
    ['carbon:data--security',            'Data security'],
    ['carbon:encryption',                'Encryption'],
    ['carbon:firewall',                  'Network firewall'],
    ['carbon:security--shield',          'Security shield'],
    ['carbon:blockchain',                'Distributed ledger'],
    ['carbon:rocket',                    'Rapid launch'],
  ];

  // Lookup maps for fast slug -> CDN relative path resolution
  const DOODLE_FILE_MAP = new Map(DOODLE_CDN_CATALOG.map(([n, f]) => [n.slice('doodle:'.length), f]));
  const HUMAN_PATH_MAP  = new Map(HUMAN_CDN_CATALOG.map(([n, p]) => [n.slice('human:'.length), p]));
  const VJY_PATH_MAP    = new Map(VJY_CATALOG.map(([n, p]) => [n.slice('vjy:'.length), p]));

  const REMOTE_CACHE = new Map();
  const PACK_REGISTRY = new Map();
  let UID = 0;

  function isDarkTheme() {
    return typeof VZ.isDark === 'function' ? VZ.isDark() : false;
  }

  function parseIllustText(raw) {
    const out = {};
    const lines = String(raw || '').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    if (!lines.length) return out;
    if (lines.length === 1 && !lines[0].includes(': ')) {
      if (/^(?:https?:\/\/|\.{0,2}\/)/i.test(lines[0])) out.src = lines[0];
      else out.name = lines[0];
      return out;
    }
    for (const line of lines) {
      const m = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.+)$/);
      if (m) out[m[1].toLowerCase()] = m[2].trim();
      else if (!out.name && !out.src) {
        if (/^(?:https?:\/\/|\.{0,2}\/)/i.test(line)) out.src = line;
        else out.name = line;
      }
    }
    return out;
  }

  // Convert React JSX SVG component (Open Doodles / Humaaans) into live CSS-variable SVG markup
  const JSX_COLOR_MAP = {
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
  };
  const JSX_ATTR_MAP = [
    ['fillRule=', 'fill-rule='],
    ['clipRule=', 'clip-rule='],
    ['strokeWidth=', 'stroke-width='],
    ['strokeLinecap=', 'stroke-linecap='],
    ['strokeLinejoin=', 'stroke-linejoin='],
    ['strokeMiterlimit=', 'stroke-miterlimit='],
    ['strokeDasharray=', 'stroke-dasharray='],
    ['fillOpacity=', 'fill-opacity='],
    ['strokeOpacity=', 'stroke-opacity='],
    ['stopColor=', 'stop-color='],
    ['stopOpacity=', 'stop-opacity='],
    ['xlinkHref=', 'href='],
    ['xmlnsXlink=', 'xmlns:xlink='],
  ];

  function convertJsxComponentToSvg(src, uid) {
    const m = String(src || '').match(/<svg\b([^>]*)>([\s\S]*?)<\/svg>/);
    if (!m) return null;
    const openAttrs = m[1];
    let body = m[2];
    const vbM = openAttrs.match(/viewBox=(?:"([^"]+)"|\{`([^`]+)`\}|\{'([^']+)'\})/);
    const vb = (vbM && (vbM[1] || vbM[2] || vbM[3])) || '0 0 400 300';

    body = body.replace(/\{`([^`]*)`\}/g, (_, inner) => `"${inner.replace(/\$\{uniqueId\}/g, uid)}"`);
    for (const [k, v] of Object.entries(JSX_COLOR_MAP)) {
      if (body.includes(k)) body = body.split(k).join(v);
    }
    body = body.replace(/\{darken\(([a-zA-Z]+)(?:,\s*[^)]+)?\)\}/g, (_, c) => JSX_COLOR_MAP[`{darken(${c})}`] || '"var(--vz-ill-accent-dark)"');
    body = body.replace(/\{lighten\(([a-zA-Z]+)(?:,\s*[^)]+)?\)\}/g, (_, c) => JSX_COLOR_MAP[`{lighten(${c})}`] || '"var(--vz-ill-skin-light)"');
    body = body.replace(/\{[a-zA-Z]+Color\}/g, '"var(--vz-ill-obj)"');
    for (const [k, v] of JSX_ATTR_MAP) {
      if (body.includes(k)) body = body.split(k).join(v);
    }
    body = body
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/\s+className=\{[^}]+\}/g, '')
      .replace(/\s+className="[^"]*"/g, '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none">${body}</svg>`;
  }

  function isBlackVal(v) {
    const s = String(v || '').trim().toLowerCase();
    return s === '#000' || s === '#000000' || s === 'black' || s === 'rgb(0,0,0)' || s === 'rgb(0, 0, 0)';
  }
  function isWhiteVal(v) {
    const s = String(v || '').trim().toLowerCase();
    return s === '#fff' || s === '#ffffff' || s === 'white' || s === 'rgb(255,255,255)' || s === 'rgb(255, 255, 255)';
  }
  function isMonoInkSvg(svg) {
    if (svg.querySelector('linearGradient, radialGradient, image')) return false;
    let sawInk = false;
    const checkColor = val => {
      const s = String(val || '').trim().toLowerCase();
      if (!s || s === 'none' || s === 'transparent' || s === 'currentcolor' || s.startsWith('var(')) return true;
      if (isBlackVal(s) || isWhiteVal(s)) { sawInk = true; return true; }
      // Check grayscale hex (#111, #222222, #e5e5e5)
      const h3 = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);
      if (h3 && h3[1] === h3[2] && h3[2] === h3[3]) { sawInk = true; return true; }
      const h6 = s.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/);
      if (h6) {
        const r = parseInt(h6[1], 16), g = parseInt(h6[2], 16), b = parseInt(h6[3], 16);
        if (Math.max(r, g, b) - Math.min(r, g, b) <= 14) { sawInk = true; return true; }
      }
      return false;
    };
    for (const el of svg.querySelectorAll('*')) {
      if (!checkColor(el.getAttribute('fill')) || !checkColor(el.getAttribute('stroke'))) return false;
    }
    for (const st of svg.querySelectorAll('style')) {
      const cols = st.textContent.match(/#[0-9a-f]{3,6}\b|rgb\([^)]+\)/gi) || [];
      for (const c of cols) if (!checkColor(c)) return false;
    }
    return sawInk;
  }

  function applyInkRecolor(svg) {
    const mapColor = v => (isBlackVal(v) ? 'var(--vz-ill-ink)' : isWhiteVal(v) ? 'var(--vz-ill-bg)' : v);
    svg.querySelectorAll('*').forEach(el => {
      for (const attr of ['fill', 'stroke']) {
        const val = el.getAttribute(attr);
        if (val) {
          const next = mapColor(val);
          if (next !== val) el.setAttribute(attr, next);
        }
      }
      const st = el.getAttribute('style');
      if (st) {
        const next = st.replace(/(fill|stroke)\s*:\s*([^;]+)/gi, (m, prop, val) => `${prop}:${mapColor(val)}`);
        if (next !== st) el.setAttribute('style', next);
      }
    });
    svg.querySelectorAll('style').forEach(st => {
      st.textContent = st.textContent.replace(/(fill|stroke)\s*:\s*([^;}\n]+)/gi, (m, prop, val) => `${prop}:${mapColor(val)}`);
    });
  }

  function sanitizeSvgString(svgText, uid, opts = {}) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const svg = doc.querySelector('svg');
    if (!svg || doc.querySelector('parsererror')) return null;

    svg.querySelectorAll('script, foreignObject, iframe, object, embed').forEach(n => n.remove());
    svg.querySelectorAll('*').forEach(node => {
      for (const attr of Array.from(node.attributes)) {
        if (/^on/i.test(attr.name) || (/^(href|xlink:href)$/i.test(attr.name) && /^\s*javascript:/i.test(attr.value))) {
          node.removeAttribute(attr.name);
        }
      }
    });

    // Scope internal IDs to prevent gradient/mask/clip collisions across multiple illustrations
    const idMap = new Map();
    svg.querySelectorAll('[id]').forEach(n => {
      const oldId = n.getAttribute('id');
      if (!oldId) return;
      const newId = `${oldId}-${uid}`;
      idMap.set(oldId, newId);
      n.setAttribute('id', newId);
    });
    if (idMap.size) {
      svg.querySelectorAll('*').forEach(n => {
        for (const attr of Array.from(n.attributes)) {
          let val = attr.value;
          let changed = false;
          if (val.includes('url(#')) {
            val = val.replace(/url\(#([^)]+)\)/g, (m, id) => (idMap.has(id) ? (changed = true, `url(#${idMap.get(id)})`) : m));
          }
          if ((attr.name === 'href' || attr.name === 'xlink:href') && val.startsWith('#')) {
            const id = val.slice(1);
            if (idMap.has(id)) { val = '#' + idMap.get(id); changed = true; }
          }
          if (changed) n.setAttribute(attr.name, val);
        }
      });
      svg.querySelectorAll('style').forEach(st => {
        st.textContent = st.textContent.replace(/url\(#([^)]+)\)/g, (m, id) => (idMap.has(id) ? `url(#${idMap.get(id)})` : m));
      });
    }

    // Scope <style> class selectors (e.g. Adobe Illustrator .st0, .cls-1) so multiple SVGs never collide
    const classMap = new Map();
    svg.querySelectorAll('style').forEach(st => {
      let css = st.textContent || '';
      css = css.replace(/\.([a-zA-Z_][a-zA-Z0-9_-]*)(?=[\s,{:.#>+~[])/g, (m, cls) => {
        if (!classMap.has(cls)) classMap.set(cls, `${cls}-${uid}`);
        return `.${classMap.get(cls)}`;
      });
      st.textContent = css;
    });
    if (classMap.size) {
      svg.querySelectorAll('[class]').forEach(el => {
        const next = String(el.getAttribute('class') || '')
          .split(/\s+/)
          .filter(Boolean)
          .map(c => classMap.get(c) || c)
          .join(' ');
        if (next) el.setAttribute('class', next);
      });
    }

    // Theme-native ink adaptation (Open Peeps, adapt="ink", or auto-detected monochrome custom SVG)
    let colorScene = Boolean(opts.colorScene);
    if (opts.recolorInk) {
      applyInkRecolor(svg);
      colorScene = false;
    } else if (opts.autoAdapt) {
      if (isMonoInkSvg(svg)) {
        applyInkRecolor(svg);
        colorScene = false;
      } else {
        colorScene = true;
      }
    }

    const srcFill = svg.getAttribute('fill');
    const rootFill = opts.rootFill || (srcFill !== null ? srcFill : (opts.fallbackFill || 'none'));
    const vb = svg.getAttribute('viewBox') || `0 0 ${parseFloat(svg.getAttribute('width')) || 400} ${parseFloat(svg.getAttribute('height')) || 300}`;
    return { vb, inner: svg.innerHTML, rootFill, colorScene };
  }

  let PREFERRED_MIRROR = null;

  function mirrorEntriesFor(url) {
    const out = [];
    const gh = url.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/(.+)$/);
    if (gh) {
      const [, user, repo, ref, path] = gh;
      out.push(
        { id: 'cdn',    url },
        { id: 'fastly', url: `https://fastly.jsdelivr.net/gh/${user}/${repo}@${ref}/${path}` },
        { id: 'raw',    url: `https://raw.githubusercontent.com/${user}/${repo}/${ref}/${path}` },
        { id: 'gcore',  url: `https://gcore.jsdelivr.net/gh/${user}/${repo}@${ref}/${path}` },
      );
    } else {
      const npm = url.match(/^https:\/\/cdn\.jsdelivr\.net\/npm\/((?:@[^/]+\/)?[^/@]+)@([^/]+)\/(.+)$/);
      if (npm) {
        const [, pkg, ver, path] = npm;
        out.push(
          { id: 'cdn',    url },
          { id: 'fastly', url: `https://fastly.jsdelivr.net/npm/${pkg}@${ver}/${path}` },
          { id: 'unpkg',  url: `https://unpkg.com/${pkg}@${ver}/${path}` },
          { id: 'gcore',  url: `https://gcore.jsdelivr.net/npm/${pkg}@${ver}/${path}` },
        );
      } else {
        out.push({ id: 'direct', url });
      }
    }
    if (PREFERRED_MIRROR && out.length > 1) {
      const idx = out.findIndex(e => e.id === PREFERRED_MIRROR);
      if (idx > 0) out.unshift(out.splice(idx, 1)[0]);
    }
    return out;
  }

  async function fetchOnceWithTimeout(url, ms = 6000) {
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      const r = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!r.ok) {
        const err = new Error(`HTTP ${r.status}`);
        err.status = r.status;
        throw err;
      }
      return await r.text();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function fetchRemoteText(url) {
    if (REMOTE_CACHE.has(url)) return REMOTE_CACHE.get(url);
    const p = (async () => {
      const mirrors = mirrorEntriesFor(url);
      let lastErr = new Error('Failed to fetch');
      for (const m of mirrors) {
        try {
          const text = await fetchOnceWithTimeout(m.url);
          if (m.id !== 'direct') PREFERRED_MIRROR = m.id;
          return text;
        } catch (err) {
          lastErr = err;
          // 404 on a specific pinned slug won't exist on mirrors either; only failover on network/5xx/429/timeout
          if (err && err.status === 404 && m.id === 'cdn') {
            // Still try 1 alternate origin in case jsDelivr cache served a stale 404
            continue;
          }
        }
      }
      throw lastErr;
    })();
    REMOTE_CACHE.set(url, p);
    try {
      return await p;
    } catch (err) {
      REMOTE_CACHE.delete(url);
      throw err;
    }
  }

  function isSafeSrcUrl(url) {
    const s = String(url || '').trim();
    if (!s) return false;
    if (/^\s*(?:javascript|vbscript|data):/i.test(s)) return false;
    return /^(?:https?:\/\/|\/|\.\/|\.\.\/|[a-z0-9_.-]+\/|[a-z0-9_.-]+\.svg(?:[?#]|$))/i.test(s);
  }

  function normalizePackItems(prefix, rawItems) {
    const out = [];
    for (const entry of (rawItems || [])) {
      if (Array.isArray(entry)) {
        const rawName = String(entry[0] || '').trim();
        if (!rawName) continue;
        const name = rawName.includes(':') ? rawName : `${prefix}:${rawName}`;
        const label = String(entry.length >= 3 ? entry[2] : (entry[1] || name));
        out.push({ name, pack: prefix, label, offline: false });
      } else if (entry && typeof entry === 'object') {
        const rawName = String(entry.name || entry.slug || '').trim();
        if (!rawName) continue;
        const name = rawName.includes(':') ? rawName : `${prefix}:${rawName}`;
        out.push({ name, pack: prefix, label: String(entry.label || name), offline: Boolean(entry.offline) });
      }
    }
    return out;
  }

  // ==========================================================================
  // Public Registry & Discovery APIs (VZ.registerIllust / VZ.registerIllustPack)
  // ==========================================================================

  VZ.illusts = VZ.illusts || new Map();
  VZ.illustPacks = PACK_REGISTRY;

  VZ.registerIllust = (name, def) => {
    if (!name || !def) return;
    VZ.illusts.set(name, def);
  };

  VZ.registerIllustPack = (prefix, spec) => {
    const key = String(prefix || '').toLowerCase().replace(/:+$/, '').trim();
    if (!key || !spec || typeof spec.resolveUrl !== 'function') return;
    PACK_REGISTRY.set(key, {
      id: key,
      label: spec.label || key,
      license: spec.license || 'Custom',
      themeAware: Boolean(spec.themeAware),
      recolorInk: Boolean(spec.recolorInk),
      colorScene: Boolean(spec.colorScene),
      rootFill: spec.rootFill || null,
      fallbackFill: spec.fallbackFill || null,
      resolveUrl: spec.resolveUrl,
      transform: typeof spec.transform === 'function' ? spec.transform : null,
      items: normalizePackItems(key, spec.items),
    });
  };

  // Register all built-in CDN packs using the exact same public extension API
  VZ.registerIllustPack('doodle', {
    label: 'Open Doodles',
    license: 'CC0-1.0',
    items: DOODLE_CDN_CATALOG,
    resolveUrl: slug => {
      const clean = slug.replace(/[^a-z0-9-]/gi, '').toLowerCase();
      if (!clean) return null;
      const mapped = DOODLE_FILE_MAP.get(clean);
      const file = mapped || (clean.replace(/(^|-)([a-z0-9])/g, (_, __, ch) => ch.toUpperCase()) + 'Doodle.tsx');
      return `${DOODLE_CDN}/${file}`;
    },
    transform: (src, { uid }) => convertJsxComponentToSvg(src, uid),
  });

  VZ.registerIllustPack('human', {
    label: 'Humaaans',
    license: 'CC0-1.0',
    items: HUMAN_CDN_CATALOG,
    resolveUrl: slug => {
      const clean = slug.replace(/[^a-z0-9-]/gi, '').toLowerCase();
      if (!clean) return null;
      const mapped = HUMAN_PATH_MAP.get(clean);
      if (mapped) return `${HUMAN_CDN}/${mapped}`;
      const m = clean.match(/^(standing|sitting)-(\d+)$/);
      if (!m) return null;
      const pose = m[1], n = Number(m[2]);
      if ((pose === 'standing' && (n < 1 || n > 24)) || (pose === 'sitting' && (n < 1 || n > 8))) return null;
      const cap = pose[0].toUpperCase() + pose.slice(1);
      return `${HUMAN_CDN}/${pose}/${pose}-${n}/${cap}${n}.js`;
    },
    transform: (src, { uid }) => convertJsxComponentToSvg(src, uid),
  });

  VZ.registerIllustPack('flowbite', {
    label: 'Flowbite 3D',
    license: 'MIT',
    themeAware: true,
    items: FLOWBITE_CATALOG,
    resolveUrl: (slug, { isDark }) => {
      const clean = slug.replace(/\.svg$/i, '').replace(/[^a-z0-9-]/gi, '');
      if (!clean) return null;
      const useDark = isDark && !FLOWBITE_LIGHT_ONLY.has(clean);
      return useDark
        ? `${FLOWBITE_CDN}/dark/${clean}-dark.svg`
        : `${FLOWBITE_CDN}/light/${clean}.svg`;
    },
  });

  VZ.registerIllustPack('gitlab', {
    label: 'GitLab Pajamas',
    license: 'MIT',
    items: GITLAB_CATALOG,
    resolveUrl: slug => {
      const rel = slug.replace(/^\/+/, '').replace(/\.svg$/i, '');
      if (!/^[a-z0-9/_-]+$/i.test(rel)) return null;
      return `${GITLAB_CDN}/${rel}.svg`;
    },
  });

  VZ.registerIllustPack('peep', {
    label: 'Open Peeps',
    license: 'CC0-1.0',
    recolorInk: true,
    items: PEEP_CATALOG,
    resolveUrl: slug => {
      const clean = slug.replace(/\.svg$/i, '').toLowerCase();
      let m = clean.match(/^(?:bust-)?(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (n >= 1 && n <= 105) return `${PEEP_CDN}/bust/peep-${n}.svg`;
      }
      m = clean.match(/^standing-(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (n >= 1 && n <= 30) return `${PEEP_CDN}/standing/peep-standing-${n}.svg`;
      }
      m = clean.match(/^sitting-(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (n >= 1 && n <= 18) return `${PEEP_CDN}/sitting/peep-sitting-${n}.svg`;
      }
      return null;
    },
  });

  VZ.registerIllustPack('vjy', {
    label: 'illlustrations.co',
    license: 'MIT',
    colorScene: true,
    items: VJY_CATALOG,
    resolveUrl: slug => {
      const clean = slug.replace(/^\/+/, '').replace(/\.svg$/i, '');
      const mapped = VJY_PATH_MAP.get(clean.toLowerCase());
      if (mapped) return `${VJY_CDN}/${mapped}`;
      if (/^(?:day-\d+|\d+)\/[a-z0-9_-]+$/i.test(clean)) return `${VJY_CDN}/${clean}.svg`;
      return null;
    },
  });

  VZ.registerIllustPack('carbon', {
    label: 'IBM Carbon Pictograms',
    license: 'Apache-2.0',
    rootFill: 'var(--vz-ill-carbon)',
    items: CARBON_CATALOG,
    resolveUrl: slug => {
      const clean = slug.replace(/\.svg$/i, '');
      if (!/^[a-z0-9_-]+$/i.test(clean)) return null;
      return `${CARBON_CDN}/${clean}.svg`;
    },
  });

  const OFFLINE_META = {
    doodle: { label: 'Open Doodles', license: 'CC0-1.0' },
    human:  { label: 'Humaaans', license: 'CC0-1.0' },
    spot:   { label: 'GitLab Pajamas Spots', license: 'MIT' },
  };

  VZ.listIllusts = () => {
    const pack = window.VZ_ART_PACK || {};
    const out = [];
    const seen = new Set();

    for (const [name, item] of VZ.illusts.entries()) {
      seen.add(name);
      const p = item.pack || 'custom';
      out.push({ name, pack: p, label: item.label || name, offline: true, license: item.license || 'Custom' });
    }
    for (const [name, item] of Object.entries(pack)) {
      if (seen.has(name)) continue;
      seen.add(name);
      const meta = OFFLINE_META[item.pack] || { license: 'CC0-1.0' };
      out.push({ name, pack: item.pack, label: item.label || name, offline: true, license: meta.license });
    }
    for (const reg of PACK_REGISTRY.values()) {
      for (const item of reg.items) {
        if (seen.has(item.name)) continue;
        seen.add(item.name);
        out.push({ name: item.name, pack: reg.id, label: item.label, offline: false, license: reg.license });
      }
    }
    return out;
  };

  VZ.listIllustPacks = () => {
    const all = VZ.listIllusts();
    const map = new Map();
    for (const it of all) {
      let row = map.get(it.pack);
      if (!row) {
        const reg = PACK_REGISTRY.get(it.pack);
        const off = OFFLINE_META[it.pack];
        row = {
          id: it.pack,
          label: reg?.label || off?.label || it.pack,
          license: reg?.license || off?.license || it.license || 'Custom',
          count: 0,
          offlineCount: 0,
          cdnCount: 0,
        };
        map.set(it.pack, row);
      }
      row.count += 1;
      if (it.offline) row.offlineCount += 1;
      else row.cdnCount += 1;
    }
    return [...map.values()];
  };

  VZ.parseIllustDSL = parseIllustText;

  // ==========================================================================
  // <vz-illust> Custom Element
  // ==========================================================================

  class VzIllust extends HTMLElement {
    static get observedAttributes() {
      return ['name', 'src', 'tone', 'height', 'caption', 'align', 'frame', 'flip', 'adapt'];
    }

    connectedCallback() {
      if (this._ready) return;
      this._ready = true;
      this._uid = `i${++UID}`;
      this._raw = this.textContent.trim();
      const dsl = parseIllustText(this._raw);
      if (dsl.name && !this.getAttribute('name')) this.setAttribute('name', dsl.name);
      if (dsl.src && !this.getAttribute('src')) this.setAttribute('src', dsl.src);
      if (dsl.tone && !this.getAttribute('tone')) this.setAttribute('tone', dsl.tone);
      if (dsl.height && !this.getAttribute('height')) this.setAttribute('height', dsl.height);
      if (dsl.caption && !this.getAttribute('caption')) this.setAttribute('caption', dsl.caption);
      if (dsl.align && !this.getAttribute('align')) this.setAttribute('align', dsl.align);
      if (dsl.frame && !this.hasAttribute('frame')) this.setAttribute('frame', dsl.frame);
      if (dsl.adapt && !this.getAttribute('adapt')) this.setAttribute('adapt', dsl.adapt);
      if (dsl.flip === 'true' && !this.hasAttribute('flip')) this.setAttribute('flip', '');

      this._onTheme = () => {
        const name = (this.getAttribute('name') || '').trim();
        const colon = name.indexOf(':');
        if (colon > 0) {
          const reg = PACK_REGISTRY.get(name.slice(0, colon).toLowerCase());
          if (reg && reg.themeAware) this._render();
        }
      };
      document.addEventListener('vz:theme', this._onTheme);
      this._render();
    }

    disconnectedCallback() {
      if (this._onTheme) { document.removeEventListener('vz:theme', this._onTheme); this._onTheme = null; }
    }

    attributeChangedCallback() {
      if (this._ready) this._render();
    }

    toSVG() { return this.querySelector('svg'); }

    async _render() {
      const seq = (this._seq = (this._seq || 0) + 1);
      const rawSrc = (this.getAttribute('src') || '').trim();
      const rawName = (this.getAttribute('name') || '').trim();

      const h = this.getAttribute('height');
      if (h) this.style.setProperty('--vz-ill-h', /^\d+$/.test(h) ? `${h}px` : h);
      else this.style.removeProperty('--vz-ill-h');

      // 1. Custom SVG URL mode: <vz-illust src="https://...svg" [adapt="auto|ink|none"]>
      if (rawSrc) {
        if (!isSafeSrcUrl(rawSrc)) {
          VZ.fail(this, `vz-illust: unsafe or invalid src URL "${rawSrc}".`);
          return;
        }
        const label = this.getAttribute('caption') || rawSrc.split('/').pop().replace(/\.svg.*/i, '') || 'illustration';
        const adapt = (this.getAttribute('adapt') || 'auto').toLowerCase();
        this.innerHTML = `<div class="vzill-wrap"><div class="vzill-loading">Loading SVG...</div></div>`;
        try {
          const text = await fetchRemoteText(rawSrc);
          if (seq !== this._seq) return;
          const parsed = sanitizeSvgString(text, this._uid, {
            recolorInk: adapt === 'ink',
            autoAdapt: adapt === 'auto',
            fallbackFill: 'var(--vz-ill-ink)',
          });
          if (!parsed) throw new Error('invalid SVG payload');
          this._mountSvg(parsed.vb, parsed.inner, label, label, parsed);
        } catch (err) {
          if (seq !== this._seq) return;
          if (/\.svg(?:[?#]|$)/i.test(rawSrc)) {
            this._mountImgFallback(mirrorEntriesFor(rawSrc).map(m => m.url), label, rawSrc, err.message, seq);
          } else {
            this._mountOfflineFallback(label, err.message);
          }
        }
        return;
      }

      if (!rawName) {
        VZ.fail(this, 'vz-illust: missing name or src attribute (e.g. name="doodle:coffee", "flowbite:woman-working-servers", "peep:standing-1", "vjy:coding", "carbon:kubernetes", or src="https://...svg").');
        return;
      }

      // 2. Ensure bundled offline art-pack is loaded (fast local hit for 58 core SVGs)
      if (!window.VZ_ART_PACK) {
        try { await VZ.lib('artPack'); } catch {}
      }
      if (seq !== this._seq) return;

      // Normalize shorthand names: "coffee" -> "doodle:coffee" if found in art-pack
      const pack = window.VZ_ART_PACK || {};
      let key = rawName;
      if (!VZ.illusts.has(key) && !pack[key] && !key.includes(':')) {
        for (const pfx of ['doodle:', 'human:', 'spot:']) {
          if (pack[pfx + rawName]) { key = pfx + rawName; break; }
        }
      }

      const localDef = VZ.illusts.get(key) || pack[key];
      if (localDef) {
        const inner = String(localDef.svg || '').replace(/__ID__/g, this._uid);
        this._mountSvg(localDef.vb || '0 0 400 300', inner, localDef.label || key, key, { rootFill: 'none' });
        return;
      }

      // 3. On-demand CDN packs (built-in + user-registered via VZ.registerIllustPack)
      const colon = key.indexOf(':');
      if (colon <= 0) {
        VZ.fail(this, `vz-illust: unknown illustration "${rawName}". Try doodle:coffee, human:standing-5, spot:pipeline, flowbite:woman-working-servers, peep:standing-1, vjy:coding, or carbon:kubernetes.`);
        return;
      }

      const prefix = key.slice(0, colon).toLowerCase();
      const slug = key.slice(colon + 1).trim();
      const reg = PACK_REGISTRY.get(prefix);
      if (!reg) {
        VZ.fail(this, `vz-illust: unknown pack "${prefix}:". Built-in packs: doodle, human, spot, flowbite, gitlab, peep, vjy, carbon (or register one via VZ.registerIllustPack).`);
        return;
      }

      const dark = isDarkTheme();
      const remoteUrl = reg.resolveUrl(slug, { isDark: dark, name: key, prefix });
      if (!remoteUrl || !isSafeSrcUrl(remoteUrl)) {
        VZ.fail(this, `vz-illust: invalid "${prefix}:" illustration slug "${slug}".`);
        return;
      }

      this.innerHTML = `<div class="vzill-wrap"><div class="vzill-loading">Loading ${VZ.esc(key)}...</div></div>`;
      try {
        let text = await fetchRemoteText(remoteUrl);
        if (seq !== this._seq) return;
        if (reg.transform) {
          text = reg.transform(text, { slug, isDark: dark, uid: this._uid, name: key });
          if (!text) throw new Error('transform returned empty SVG');
        }
        const adapt = (this.getAttribute('adapt') || '').toLowerCase();
        const parsed = sanitizeSvgString(text, this._uid, {
          recolorInk: adapt === 'ink' || (adapt !== 'none' && reg.recolorInk),
          autoAdapt: adapt === 'auto',
          colorScene: reg.colorScene,
          rootFill: reg.rootFill,
          fallbackFill: reg.fallbackFill || 'none',
        });
        if (!parsed) throw new Error('invalid SVG payload');
        const catalogHit = reg.items.find(it => it.name === key);
        this._mountSvg(parsed.vb, parsed.inner, catalogHit?.label || key, key, parsed);
      } catch (err) {
        if (seq !== this._seq) return;
        const catalogHit = reg.items.find(it => it.name === key);
        if (!reg.transform && /\.svg(?:[?#]|$)/i.test(remoteUrl)) {
          this._mountImgFallback(mirrorEntriesFor(remoteUrl).map(m => m.url), catalogHit?.label || key, key, err.message, seq);
        } else {
          this._mountOfflineFallback(key, err.message);
        }
      }
    }

    _mountImgFallback(urls, label, key, reason, seq) {
      let idx = 0;
      const img = document.createElement('img');
      img.className = 'vzill-svg vzill-svg--color';
      img.alt = this.getAttribute('caption') || label;
      img.loading = 'lazy';
      img.decoding = 'async';
      const tryNext = () => {
        if (seq !== this._seq) return;
        if (idx >= urls.length) {
          this._mountOfflineFallback(key, reason);
          return;
        }
        img.src = urls[idx++];
      };
      img.onload = () => {
        if (seq !== this._seq) return;
        this.innerHTML = '';
        const wrap = document.createElement('div');
        wrap.className = 'vzill-wrap';
        const stage = document.createElement('div');
        stage.className = 'vzill-stage';
        stage.append(img);
        wrap.append(stage);
        const cap = this.getAttribute('caption');
        if (cap) {
          const c = document.createElement('div');
          c.className = 'vzill-cap';
          c.textContent = cap;
          wrap.append(c);
        }
        this.append(wrap);
      };
      img.onerror = tryNext;
      tryNext();
    }

    _mountOfflineFallback(label, reason) {
      this.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'vzill-wrap';
      const box = document.createElement('div');
      box.className = 'vzill-fallback';
      const short = String(label || '').replace(/^https?:\/\/[^/]+\//i, '').slice(0, 36);
      box.innerHTML = `<span>CDN unavailable</span><code>${VZ.esc(short)}</code>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vzill-retry';
      btn.textContent = 'Retry';
      btn.title = reason || 'Retry loading illustration';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        PREFERRED_MIRROR = null;
        REMOTE_CACHE.clear();
        this._render();
      });
      box.append(btn);
      wrap.append(box);
      this.append(wrap);
    }

    _mountSvg(vb, inner, label, key, opts = {}) {
      this.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'vzill-wrap';

      const stage = document.createElement('div');
      stage.className = 'vzill-stage';

      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', opts.colorScene ? 'vzill-svg vzill-svg--color' : 'vzill-svg');
      svg.setAttribute('viewBox', vb);
      svg.setAttribute('fill', opts.rootFill || 'none');
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', this.getAttribute('caption') || label);
      svg.innerHTML = inner;
      stage.append(svg);

      wrap.append(stage);

      if (this.getAttribute('exportable') !== 'false') {
        const slug = key.replace(/[^a-z0-9_-]+/gi, '-').replace(/^-|-$/g, '') || 'illustration';
        VZ.attachExportBar(wrap, () => svg, { filename: `${slug}.svg`, lightbox: true });
      }

      const cap = this.getAttribute('caption');
      if (cap) {
        const c = document.createElement('div');
        c.className = 'vzill-cap';
        c.textContent = cap;
        wrap.append(c);
      }

      this.append(wrap);
    }
  }

  // Shared resolution used by VZ.assets (ref "illust:<pack>:<id>"). Mirrors the element's own lookup order
  // (registered > offline art-pack > on-demand CDN pack) but returns data instead of mounting DOM.
  // Resolves { name, pack, label, license, vb, inner, rootFill, colorScene } or null when unknown / unreachable.
  VZ.resolveIllust = async (rawName) => {
    let key = String(rawName || '').trim();
    if (!key) return null;
    if (!window.VZ_ART_PACK) { try { await VZ.lib('artPack'); } catch {} }
    const pack = window.VZ_ART_PACK || {};
    if (!VZ.illusts.has(key) && !pack[key] && !key.includes(':')) {
      for (const pfx of ['doodle:', 'human:', 'spot:']) {
        if (pack[pfx + key]) { key = pfx + key; break; }
      }
    }
    const uid = `i${++UID}`;
    const local = VZ.illusts.get(key) || pack[key];
    if (local) {
      const pk = local.pack || key.slice(0, Math.max(key.indexOf(':'), 0)) || 'custom';
      return {
        name: key, pack: pk, label: local.label || key,
        license: local.license || (OFFLINE_META[pk] || {}).license || 'CC0-1.0',
        vb: local.vb || '0 0 400 300', inner: String(local.svg || '').replace(/__ID__/g, uid),
        rootFill: 'none', colorScene: false,
      };
    }
    const colon = key.indexOf(':');
    if (colon <= 0) return null;
    const prefix = key.slice(0, colon).toLowerCase();
    const slug = key.slice(colon + 1).trim();
    const reg = PACK_REGISTRY.get(prefix);
    if (!reg) return null;
    const dark = isDarkTheme();
    const remoteUrl = reg.resolveUrl(slug, { isDark: dark, name: key, prefix });
    if (!remoteUrl || !isSafeSrcUrl(remoteUrl)) return null;
    try {
      let text = await fetchRemoteText(remoteUrl);
      if (reg.transform) text = reg.transform(text, { slug, isDark: dark, uid, name: key });
      if (!text) return null;
      const parsed = sanitizeSvgString(text, uid, {
        recolorInk: reg.recolorInk, colorScene: reg.colorScene,
        rootFill: reg.rootFill, fallbackFill: reg.fallbackFill || 'none',
      });
      if (!parsed) return null;
      const hit = reg.items.find(it => it.name === key);
      return {
        name: key, pack: prefix, label: hit?.label || key, license: reg.license,
        vb: parsed.vb, inner: parsed.inner, rootFill: parsed.rootFill || 'none', colorScene: !!parsed.colorScene,
      };
    } catch {
      return null;
    }
  };

  VZ.define('vz-illust', VzIllust);
})();
