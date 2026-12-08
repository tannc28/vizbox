## Summary

<!-- Briefly describe what this PR changes and why. -->

## Type of Change

- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature or component (non-breaking change that adds functionality)
- [ ] Styling / theme / accessibility / print improvement
- [ ] CLI / MCP server / packaging update
- [ ] Documentation, recipes, or starters

## Visual Verification (if UI/CSS/SVG changed)

<!-- Attach before/after screenshots covering Light + Dark themes and mobile (390px) where applicable. -->

## Checklist

- [ ] Kit source is strictly English-only (`python3 bin/verify.py --kit`)
- [ ] New or modified tool CSS is wrapped inside `@layer dk.components` (zero bare element leaks in headless mode)
- [ ] JavaScript syntax checks pass (`for f in core.js page.js doc.js bin/cli.mjs bin/mcp-server.mjs tools/*/*.js; do node --check "$f"; done`)
- [ ] Unit & integration tests pass (`node --test tests/*.test.mjs`)
- [ ] Assistant docs synced (`python3 bin/build-llms.py --check`)
- [ ] Headless Chrome checks pass (`bash bin/gallery-check.sh` and `python3 bin/check.py --headless starters/headless-blog.html demos/custom-portfolio.html`)
- [ ] Any new vendored or third-party assets use OSI-permissive, CC0, or OFL licenses and are documented in `THIRD_PARTY_LICENSES.md`
