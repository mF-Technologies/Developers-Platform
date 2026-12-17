# mF Technologies Developer Platform

Developer onboarding and interactive OpenAPI reference for the Trader platform. The site is built with Docusaurus 3.10, TypeScript, Bun, and Docusaurus OpenAPI Docs.

## Requirements

- Bun 1.3 or newer
- Node.js 20 or newer for Docusaurus

## Local development

```bash
bun install
bun start
```

The development server is available at `http://localhost:3000` by default.

## Content sources

Use the [English and Chinese terminology guide](TERMINOLOGY.md) when writing API descriptions, guides and UI labels.

The repository includes public OpenAPI snapshots in English (`openapi/`),
Traditional Chinese (`openapi/zh-Hant/`) and Simplified Chinese (`openapi/zh-Hans/`).
Normal builds and CI use these files directly.

To refresh all nine snapshots from a trusted public export, set `PUBLIC_OPENAPI_DIR`
to its extracted `public/openapi` directory containing `en`, `zh-Hant` and `zh-Hans`.
Run `bun run sync:content` here. The script validates all nine standalone YAML
files before copying them unchanged.

Without `PUBLIC_OPENAPI_DIR`, the script runs `yarn gen:public` in the upstream
document checkout and reads `public-api/generated/static/openapi/`. This option
requires Node.js 22 or newer, Yarn or Corepack and the upstream document dependencies.
Set `PLATFORM_NEXT_DOCUMENT_DIR` if the checkout is outside `../platform-next/document`.
Review the changes and run `bun run test:i18n` before committing the snapshots.

Maintain endpoint text, schema descriptions and translations upstream.
Keep related links in `scripts/api-guidance.ts` and user guides in `docs/`.
Sync and build check localized contracts against English and reject unexpected
servers at the document, path or operation level. They also reject specs that
would change under the public rules in `redocly.yaml`.
Downloads preserve the upstream YAML, including vendor extensions.
Run `bun run generate:api` after refreshing specs while the dev server is running.
The plugin hooks in `api-services.ts` and `scripts/api-page.mustache` render
the localized pages. Generated pages and navigation data are ignored by Git.
The original FxServer page URLs remain stable. Downloads use the selected
language and preserve the upstream operation IDs.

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
