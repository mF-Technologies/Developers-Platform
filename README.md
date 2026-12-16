# mF Technologies Developer Platform

Developer onboarding and interactive OpenAPI reference for the Trader platform. The site is built with Docusaurus 3.10, TypeScript, Bun, and Docusaurus OpenAPI Docs.

## Requirements

- Bun 1.3 or newer
- Node.js 20 or newer for Docusaurus
- Sibling `../platform-next/document` and `../realtimechartserver/document` checkouts when refreshing source content

## Local development

```bash
bun install
bun run sync:content
bun start
```

The development server is available at `http://localhost:3000` by default.

## Content sources

Use the [English and Chinese terminology guide](TERMINOLOGY.md) when writing API descriptions, guides and UI labels.

`bun run sync:content` refreshes OpenAPI specifications from the sibling service repositories:

- `openapi/fxserver-trader.yaml`
- `openapi/webproxy.yml`
- `openapi/realtime-chart-server.yml`

The guides in `docs/` are curated for this developer platform and are not overwritten by content sync. Set `PLATFORM_NEXT_DOCUMENT_DIR` or `REALTIME_CHART_SERVER_DOCUMENT_DIR` to use different source checkouts. The synced files are committed so GitLab CI does not need access to the sibling repositories.

`start`, `build`, `typecheck` and `test:i18n` bundle these committed specifications
using the public tag allowlist in `redocly.yaml` and remove unused components.
Reference pages, navigation and downloadable specs use the same filtered bundle.
Run `bun run generate:api` after changing a spec while the dev server is running.
The script indexes the filtered operations before Docusaurus renders each locale.
Edit endpoint definitions in the source spec and localized summaries and related
links in `scripts/api-guidance.ts`. The plugin generators in `api-services.ts`
and `scripts/api-page.mustache` produce the final MDX directly. Generated pages
and navigation data are ignored by Git. Endpoint descriptions stay in canonical
English. Navigation and API controls use the selected site language. Published
`/api/*` URLs and `/reference/*` bookmarks redirect to the matching docs, and the
service overviews still resolve Redoc operation and tag hashes.
Generated examples and downloads use the Prod Demo URLs set in `scripts/generate-api.ts`.
Keep referenced YAML files under `openapi/` and include them when syncing a split spec.
The documentation does not submit API requests.
Only code samples are mounted; the upstream executable request form is disabled.
Authentication definitions live on each service overview. Generated introduction
URLs and legacy Authentication bookmarks redirect there, retaining the shared sidebar.

Previous/Next navigation follows `mainSidebar` in `sidebars.ts`, including category
overview pages and API endpoints in their tag order. Keep pagination frontmatter
unset so changing the sidebar updates page navigation in all three locales.
Each endpoint appears once in the sidebar. FxServer order endpoints are grouped
under Orders, and other endpoints are grouped under their first tag.
External links are sidebar destinations, not pages in the reading sequence.

The MCP Tools page reads the checked-in `src/mcp-catalog.json` snapshot. From
the Trader API MCP checkout, run `python scripts/export_mcp_catalog.py --output <path-to-Developers-Platform>/src/mcp-catalog.json`
using the release candidate's installed environment. Review and update the
snapshot alongside the corresponding package documentation. The export lists
registered schemas without connecting to a trading account.

## Validation

```bash
bun run typecheck
bun run test:i18n
bun run build
```

## GitLab Pages

The pipeline in `.gitlab-ci.yml` publishes `build/` when a commit reaches the default branch. Docusaurus receives `CI_PAGES_URL`, so both custom-domain and project-path Pages deployments use the correct base URL.

## GitHub Pages

The workflow in `.github/workflows/github-pages.yml` validates pull requests and publishes `build/` after changes reach `main`. It uses the URL reported by GitHub Pages so Docusaurus generates correct links for both custom-domain and project-path deployments.

Before the first deployment, set **Settings > Pages > Build and deployment > Source** to **GitHub Actions** in the GitHub repository.
