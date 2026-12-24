/// <reference types="bun-types/test" />

import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe, expect, test} from 'bun:test';
import type {ThemeConfig} from '@docusaurus/preset-classic';
import {parse} from 'yaml';
import sidebars from '../sidebars';
import config from '../docusaurus.config';
import {apiServices} from '../api-services';
import categories from '../src/generated/api-categories.json';
import navigation from '../src/generated/api-navigation.json';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const docsRoot = resolve(repositoryRoot, 'docs');
const locales = ['zh-Hant', 'zh-Hans'] as const;

function contentFiles(root: string, base = root): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(root, {withFileTypes: true})) {
    const entryPath = resolve(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...contentFiles(entryPath, base));
    } else if (/\.mdx?$/.test(entry.name)) {
      files.push(relative(base, entryPath).replaceAll('\\', '/'));
    }
  }

  return files.sort();
}

function relatedTargets(page: string) {
  return [...page.matchAll(/^- \[[^\]]+\]\((\.\.\/[^)]+)\)$/gm)].map(m => m[1]);
}

function fencedCodeBlocks(contents: string): string[] {
  const normalized = contents.replaceAll('\r\n', '\n');
  return [...normalized.matchAll(/```[^\n]*\n[\s\S]*?```/g)].map(
    ([block]) => block,
  );
}

const sourceDocs = contentFiles(docsRoot);
const requiredLocaleFiles = [
  'code.json',
  'docusaurus-plugin-content-docs/current.json',
  'docusaurus-theme-classic/footer.json',
  'docusaurus-theme-classic/navbar.json',
];
const apiWrappers = [
  'fx-server/openapi-trader.mdx',
  'web-proxy/openapi.mdx',
  'realtime-chart-server/openapi.mdx',
];

function translationKeys(locale: (typeof locales)[number], file: string): string[] {
  const contents = readFileSync(
    resolve(repositoryRoot, `i18n/${locale}/${file}`),
    'utf8',
  );
  return Object.keys(JSON.parse(contents) as Record<string, unknown>).sort();
}

describe('localized public documentation', () => {
  test('MCP public surface is hidden while the feature is paused', () => {
    const items = (config.themeConfig as ThemeConfig).navbar!.items!;
    expect(sidebars.mainSidebar.some(
      item => typeof item !== 'string' && item.label === 'MCP',
    )).toBe(false);
    expect(items.some(item => item.label === 'MCP')).toBe(false);
    const configSource = readFileSync(resolve(repositoryRoot, 'docusaurus.config.ts'), 'utf8');
    expect(configSource).toContain("exclude: ['mcp/**', 'getting-started/connect-your-ai.mdx']");
    for (const root of [docsRoot, ...locales.map(locale =>
      resolve(repositoryRoot, `i18n/${locale}/docusaurus-plugin-content-docs/current`))]) {
      for (const file of ['intro.md', 'guides.md', 'examples.md']) {
        expect(readFileSync(resolve(root, file), 'utf8')).not.toMatch(/connect-your-ai|\/mcp\//);
      }
    }
  });

  test('Docs opens the overview and highlights guides without marking MCP or API pages active', () => {
    const items = (config.themeConfig as ThemeConfig).navbar!.items!;
    const docs = items.find(item => item.label === 'Docs');
    expect(docs?.to).toBe('/docs/intro');
    expect(items.some(item => item.to === '/docs/examples')).toBe(false);
    expect(sidebars.mainSidebar).toContain('examples');
    expect(items.find(item => item.label === 'GitHub')).toMatchObject({
      href: 'https://github.com/mF-Technologies', className: 'navbar-github',
      title: 'GitHub', 'aria-label': 'GitHub',
    });
    expect(existsSync(resolve(repositoryRoot, 'static/img/mark-github.svg'))).toBe(true);

    const activeDocs = new RegExp(String(docs?.activeBaseRegex));
    for (const path of ['/docs/intro', '/docs/examples', '/docs/guides', '/docs/getting-started/first-request', '/docs/getting-started/first-trade',
      '/docs/getting-started/get-prices', '/docs/getting-started/credential-safe-logging', '/docs/business-logic/contract-overview']) {
      expect(activeDocs.test(path), path).toBe(true);
    }
    for (const path of ['/docs/mcp/overview', '/docs/getting-started/connect-your-ai',
      '/docs/api-reference', '/docs/api/fxserver/add-a-new-order']) {
      expect(activeDocs.test(path), path).toBe(false);
    }
    for (const locale of locales) {
      expect(translationKeys(locale, 'docusaurus-theme-classic/navbar.json')).toContain('item.label.Docs');
    }
  });

  test('navbar offers each API directly and keeps the owning service active on endpoints', () => {
    const items = (config.themeConfig as ThemeConfig).navbar!.items!;
    const reference = items.find(item => item.label === 'API reference');
    expect(reference?.type).toBe('dropdown');
    expect(reference?.to).toBeUndefined();
    expect(reference?.items?.[0].to).toBe('/docs/api-reference');
    for (const service of apiServices) {
      const link = reference?.items?.find(item => item.label === service.label);
      expect(link?.to).toBe(`/docs/${service.overview}`);
      expect(typeof link?.activeBaseRegex).toBe('string');
      const activeService = new RegExp(String(link?.activeBaseRegex));
      expect(activeService.test(`/docs/api/${service.id}/example`)).toBe(true);
      expect(activeService.test('/docs/intro')).toBe(false);
      for (const locale of locales) {
        expect(translationKeys(locale, 'docusaurus-theme-classic/navbar.json'))
          .toContain(`item.label.${service.label}`);
      }
    }
  });
  test('public guides omit session, key creation and chart maintenance endpoints', () => {
    const excluded = /\/api\/(?:session\b|tokens\/new\b|instrument\/[^/\s]+\/tick\b)/;
    for (const root of [docsRoot, ...locales.map(locale =>
      resolve(repositoryRoot, `i18n/${locale}/docusaurus-plugin-content-docs/current`))]) {
      for (const file of sourceDocs.filter(file => !file.startsWith('api/'))) {
        const path = resolve(root, file);
        expect(readFileSync(path, 'utf8'), path).not.toMatch(excluded);
      }
    }
  });
  test('curated pages inherit pagination from the current sidebar in every locale', () => {
    for (const root of [docsRoot, ...locales.map(locale =>
      resolve(repositoryRoot, `i18n/${locale}/docusaurus-plugin-content-docs/current`))]) {
      for (const file of sourceDocs.filter(file => !file.startsWith('api/'))) {
        const front = parse(readFileSync(resolve(root, file), 'utf8').split(/^---\s*$/m)[1]);
        expect(front.pagination_prev).toBeUndefined();
        expect(front.pagination_next).toBeUndefined();
      }
    }
  });
  test('configures English, Traditional Chinese, and Simplified Chinese', () => {
    const config = readFileSync(resolve(repositoryRoot, 'docusaurus.config.ts'), 'utf8');
    expect(config).toContain("locales: ['en', 'zh-Hant', 'zh-Hans']");
  });

  for (const locale of locales) {
    test(`${locale} uses consistent API credential and response terms`, () => {
      const root = resolve(repositoryRoot, 'i18n', locale);
      const labels = JSON.parse(readFileSync(resolve(root, 'code.json'), 'utf8'));
      const sidebar = readFileSync(resolve(root, 'docusaurus-plugin-content-docs/current.json'), 'utf8');
      const inconsistent = /權杖|令牌|API 金鑰|API 密钥|響應|身分驗證/;
      expect(sidebar).not.toMatch(inconsistent);
      expect(JSON.stringify(labels)).not.toMatch(inconsistent);
      expect(labels['api.reference.response'].message).toBe(locale === 'zh-Hant' ? '回應' : '响应');
      const docs = resolve(root, 'docusaurus-plugin-content-docs/current');
      for (const file of sourceDocs) {
        const content = readFileSync(resolve(docs, file), 'utf8');
        if (file.startsWith('api/')) continue;
        const prose = content.replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
        expect(prose, file).not.toMatch(inconsistent);
      }
    });

    test(`${locale} has a translation for every public page`, () => {
      const localeRoot = resolve(
        repositoryRoot,
        `i18n/${locale}/docusaurus-plugin-content-docs/current`,
      );
      expect(existsSync(localeRoot)).toBe(true);
      expect(contentFiles(localeRoot)).toEqual(sourceDocs);

      for (const file of sourceDocs) {
        const source = readFileSync(resolve(docsRoot, file), 'utf8');
        const localized = readFileSync(resolve(localeRoot, file), 'utf8');
        if (file.startsWith('api/')) {
          expect(relatedTargets(localized)).toEqual(relatedTargets(source));
        } else expect(localized).not.toBe(source);
        expect(fencedCodeBlocks(localized)).toEqual(fencedCodeBlocks(source));
      }
    });

    test(`${locale} has complete navigation translations`, () => {
      for (const file of requiredLocaleFiles) {
        expect(existsSync(resolve(repositoryRoot, `i18n/${locale}/${file}`))).toBe(
          true,
        );
      }
    });

    test(`${locale} API wrappers describe localized specifications`, () => {
      const localeRoot = resolve(
        repositoryRoot,
        `i18n/${locale}/docusaurus-plugin-content-docs/current`,
      );

      for (const wrapper of apiWrappers) {
        const contents = readFileSync(resolve(localeRoot, wrapper), 'utf8');
        expect(contents).toContain('ApiDocMdx');
        expect(contents).toContain('OpenAPI');
        expect(contents).not.toMatch(/英文維護|英文维护/);
      }
    });
  }

  test('localized navigation resources expose the same keys', () => {
    for (const file of requiredLocaleFiles) {
      const traditionalKeys = translationKeys('zh-Hant', file);
      expect(traditionalKeys.length).toBeGreaterThan(0);
      expect(translationKeys('zh-Hans', file)).toEqual(traditionalKeys);
    }
  });

  test('the first request only reads contracts and keeps the API key out of code', () => {
    const page = readFileSync(resolve(docsRoot, 'getting-started/first-request.md'), 'utf8');
    const tabs = [...page.matchAll(/<TabItem value="([^"]+)"[^>]*>([\s\S]*?)<\/TabItem>/g)];
    expect(tabs.map(match => match[1])).toEqual(['curl', 'python', 'powershell']);
    for (const [, , sample] of tabs) {
      expect(sample).toContain('/api/tokens/auth');
      expect(sample).toContain('/api/contractSetting');
    }
    expect(page).toContain('read -rsp');
    expect(page).toContain('getpass(');
    expect(page).toContain('-AsSecureString');
    expect(page).not.toMatch(/addDeal|addOrder/);
  });

  test('the demo trade guide opens the stream before submitting and displays HTTP status', () => {
    const guide = readFileSync(resolve(docsRoot, 'getting-started/first-trade.md'), 'utf8');
    const commands = fencedCodeBlocks(guide).join('\n');
    expect(commands).toContain('read -rsp');
    expect(commands).not.toMatch(/export (API_KEY|ACCESS_TOKEN)=/);
    expect(commands).toMatch(/updateEventStream[\s\S]*%\{http_code\}.*\/addDeal/);
    expect(guide).toContain('PositionUpdate');
  });

  test('one price example covers login and lookup without embedding keys', () => {
    const guide = readFileSync(resolve(docsRoot, 'getting-started/get-prices.md'), 'utf8');
    const samples = fencedCodeBlocks(guide).filter(block => block.startsWith('```python'));
    expect(samples).toHaveLength(1);
    expect(samples[0]).toMatch(/login\(\)[\s\S]*get_price_info\(contract_code\)/);
    expect(samples[0]).toContain('"trade_key": getpass(');
    expect(samples[0]).toContain('"valid_generated_token": getpass(');
  });

  test('homepage has copy for both Chinese locales', () => {
    const homepage = readFileSync(
      resolve(repositoryRoot, 'src/pages/index.tsx'),
      'utf8',
    );
    expect(homepage).toContain("'zh-Hant': {");
    expect(homepage).toContain("'zh-Hans': {");
  });

  test('MCP host icons are local, attributed and safe static SVGs', () => {
    const css = readFileSync(resolve(repositoryRoot, 'src/css/custom.css'), 'utf8');
    const notices = readFileSync(resolve(repositoryRoot, 'THIRD_PARTY_NOTICES.md'), 'utf8');
    expect(notices).toContain('Copyright (c) 2023 LobeHub');
    for (const icon of ['codex', 'claude', 'claudecode', 'cursor', 'openclaw', 'hermesagent']) {
      expect(css).toContain(`static/img/ai-tools/${icon}.svg`);
      const svg = readFileSync(resolve(repositoryRoot, `static/img/ai-tools/${icon}.svg`), 'utf8');
      expect(svg).toContain('<svg');
      expect(svg).not.toMatch(/<script|<foreignObject|\son\w+=|(?:href|src)=/i);
    }
  });

  test('navigation category overviews are not repeated as child pages', () => {
    const categories = sidebars.mainSidebar.filter(
      (item): item is Exclude<typeof item, string> => typeof item !== 'string',
    );
    for (const id of ['guides', 'api-reference']) {
      const category = categories.find((item) => 'link' in item && item.link?.id === id);
      expect(category).toBeDefined();
      expect(category && 'items' in category && category.items).not.toContain(id);
    }
  });

  test('search and API navigation labels have both Chinese translations', () => {
    for (const locale of locales) {
      const labels = JSON.parse(readFileSync(resolve(repositoryRoot, `i18n/${locale}/code.json`), 'utf8'));
      expect(labels['theme.SearchBar.label'].message).toBeTruthy();
      expect(labels['apiReference.overview'].message).toBeTruthy();
      expect(labels['apiReference.services'].message).toBeTruthy();
      for (const service of Object.values(navigation)) {
        for (const {label} of service.groups) {
          expect(categories[label as keyof typeof categories]?.[locale], label).toBeTruthy();
        }
      }
    }
  });
});
