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
import {apiGuidance} from './api-guidance';
import navigation from '../src/generated/api-navigation.json';
import catalog from '../src/mcp-catalog.json';
import {toolDescriptions, toolLocales} from '../src/components/mcpToolDescriptions';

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

// Only the editorial summary, related headings and guide labels are localized.
// Preserve the original API prose, examples, metadata and link destinations.
function apiSummary(file: string, locale: 'en' | typeof locales[number]) {
  const id = file.slice('api/'.length, -'.api.mdx'.length);
  return apiGuidance(id, locale, new Map()).summary;
}

function canonicalApiPage(page: string, summary: string) {
  return page.replace(summary, '')
    .replace(/^## .+ (\{\/\*#related-(?:apis|guides)\*\/\})$/gm, '$1')
    .replace(/^- \[[^\]]+\](?=\(\.\.\/\.\.\/.*\.md\)$)/gm, '- []');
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
  test('every published MCP tool has a plain-language summary in all three locales', () => {
    expect(Object.keys(toolDescriptions).sort()).toEqual(catalog.tools.map(tool => tool.name).sort());
    for (const description of Object.values(toolDescriptions)) {
      expect(Object.keys(description).sort()).toEqual([...toolLocales].sort());
      expect(toolLocales.every(locale => description[locale].trim().length > 0)).toBe(true);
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
        const prose = file.endsWith('.api.mdx')
          ? apiSummary(file, locale)
          : content.replace(/```[\s\S]*?```|`[^`\n]*`/g, '');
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
        if (file.endsWith('.api.mdx')) {
          expect(canonicalApiPage(localized, apiSummary(file, locale)))
            .toBe(canonicalApiPage(source, apiSummary(file, 'en')));
        } else if (file.startsWith('api/')) expect(localized).toBe(source);
        else expect(localized).not.toBe(source);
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

    test(`${locale} API wrappers explain the canonical language`, () => {
      const localeRoot = resolve(
        repositoryRoot,
        `i18n/${locale}/docusaurus-plugin-content-docs/current`,
      );

      for (const wrapper of apiWrappers) {
        const contents = readFileSync(resolve(localeRoot, wrapper), 'utf8');
        expect(contents).toContain('ApiDocMdx');
        expect(contents).toContain('OpenAPI');
        expect(contents).toContain(locale === 'zh-Hant' ? '英文維護' : '英文维护');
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

  test('MCP quick start exposes the same four steps and host selectors in every language', () => {
    const expected = ['codex', 'cursor', 'claude-code'];
    const pages = [
      resolve(docsRoot, 'getting-started/connect-your-ai.mdx'),
      ...locales.map((locale) => resolve(repositoryRoot,
        `i18n/${locale}/docusaurus-plugin-content-docs/current/getting-started/connect-your-ai.mdx`)),
    ];

    for (const page of pages) {
      const contents = readFileSync(page, 'utf8');
      const steps = [...contents.matchAll(/^## (\d)\. /gm)].map((match) => match[1]);
      expect(steps).toEqual(['1', '2', '3', '4']);
      const sections = contents.split(/^## \d\. /m);
      expect(sections[1]).toContain('<details id="account-settings">');
      expect(sections[2]).toContain('<details id="verify-download">');
      expect(sections[3]).toContain('Codex CLI');
      expect(sections[3]).toContain('Codex Desktop');
      expect(sections[3]).toContain('`CLIENT`');
      expect(contents).toContain('<Link to="#configure-mcp-client">');
      expect(contents).toContain('{/*#configure-mcp-client*/}');
      expect(contents).toContain('id="mcp-host-status"');
      expect(contents).toContain('../mcp/authorization.mdx#mcp-host-status');
      expect(contents).toContain('id="mcp-setup-troubleshooting"');
      expect(contents).not.toContain('github.com/mF-Technologies/trader-api-mcp/blob/');
      const authorization = readFileSync(resolve(dirname(page), '../mcp/authorization.mdx'), 'utf8');
      expect(authorization).toContain('id="mcp-host-status"');
      expect(authorization).toContain('| Read | Read + Trade |');
      const overview = readFileSync(resolve(dirname(page), '../mcp/overview.mdx'), 'utf8');
      expect(overview.match(/<CodeBlock className="mcpPrompt"/g)).toHaveLength(3);
      expect(authorization).toContain('https://github.com/mF-Technologies/mft-trader-api-mcp/releases/latest');
      const commands = [...sections[2].matchAll(/```powershell\n([\s\S]*?)\n```/g)]
        .map((match) => match[1]);
      expect(commands).toEqual([
        'powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\\install.ps1',
      ]);
      expect(contents).toContain('```sh\nsh ./install.sh\n```');
      expect(contents).not.toMatch(/\bstdio\b/i);
      expect(contents).toContain('Streamable HTTP');
      expect(contents).toContain('https://github.com/mF-Technologies/mft-trader-api-mcp/releases/latest');
      expect(contents).toContain('`SHA256SUMS.txt`');
      expect(catalog.transport).toBe('streamable-http');
      expect(contents).toContain('~/.mft-trader-api/.env');
      expect(contents).toContain('trader-api-mcp-http doctor');
      expect(contents.match(/<Tabs groupId="mcp-install-os">/g)).toHaveLength(4);
      const hosts = sections[3].split(/<TabItem value="(?:codex|cursor|claude-code)"/).slice(1);
      for (const [index, command] of ['codex', 'cursor', 'claude'].entries()) {
        const args = command === 'cursor' ? ' .' : '';
        const [windows, linux] = hosts[index].split('<TabItem value="linux"');
        expect(windows).toContain(`Get-Command ${command}.exe,${command}.cmd -CommandType Application`);
        expect(windows).toContain('Select-Object -First 1');
        expect(windows).toContain('if (!$client)');
        expect(windows).toContain('trader-api-mcp-http launch -- $client.Source' + args + '\n');
        expect(linux).toContain('trader-api-mcp-http launch -- ' + command + args + '\n');
      }
      const restart = contents.split('\n').find(line => line.includes('trader-api-mcp-http doctor'));
      expect(restart).toContain('`--env-file`');
      expect(restart).toContain('`--port`');
      expect(contents).toContain('http://127.0.0.1:8765/mcp');
      expect(contents).not.toContain('uvx --no-config');
      expect(contents).not.toMatch(/https?:\/\/192\.168\./);
      expect(contents).not.toContain('docs/local-host-setup.md#install-and-configure');
      expect(contents).toContain('../mcp/trading.mdx');
      expect(contents.indexOf('<Tabs className="mcpHostTabs"')).toBeGreaterThan(
        contents.indexOf('## 3.'),
      );
      expect(contents.lastIndexOf('</Tabs>')).toBeLessThan(contents.indexOf('## 4.'));
      expect(contents).not.toMatch(/McpHostStatus|McpReviewDownload/);
      expect(contents).not.toMatch(/^### /m);
      const selectors = [...contents.matchAll(/<TabItem value="([^"]+)"/g)]
        .map((match) => match[1]);
      expect(selectors).toEqual(['windows', 'linux', ...expected.flatMap(host => [host, 'windows', 'linux'])]);
      const iconClasses = [...contents.matchAll(/attributes=\{\{className: '(mcpHost\w+)'\}\}/g)]
        .map((match) => match[1]);
      expect(iconClasses).toEqual([
        'mcpHostCodex', 'mcpHostCursor', 'mcpHostClaudeCode',
      ]);
      expect([...contents.matchAll(/<CodeBlock className="mcpPrompt" language="text">/g)])
        .toHaveLength(1);
    }
  });

  test('MCP Tools publishes the registered order preview and client order ID contracts', () => {
    const mcp = sidebars.mainSidebar.find(item => typeof item !== 'string' && item.label === 'MCP');
    expect(mcp).toBeDefined();
    expect(mcp).toMatchObject({
      link: {type: 'doc', id: 'mcp/overview'},
      items: ['getting-started/connect-your-ai', 'mcp/tools', 'mcp/trading', 'mcp/authorization'],
    });
    const navItem = (config.themeConfig as ThemeConfig).navbar!.items!.find(
      item => item.label === 'MCP',
    );
    expect(navItem?.to).toBe('/docs/mcp/overview');
    expect(new RegExp(String(navItem?.activeBaseRegex)).test('/docs/mcp/tools')).toBe(true);
    const submit = catalog.tools.find(tool => tool.name === 'submit_market_order');
    const pending = catalog.tools.find(tool => tool.name === 'submit_pending_order');
    const edit = catalog.tools.find(tool => tool.name === 'edit_pending_order');
    const status = catalog.tools.find(tool => tool.name === 'get_execution_status');
    expect(submit?.annotations.readOnlyHint).toBe(false);
    expect(submit?.inputSchema.$defs?.SubmitMarketOrder?.required).toEqual(['action', 'client_order_id']);
    expect(pending?.annotations.readOnlyHint).toBe(false);
    expect(pending?.inputSchema.$defs?.SubmitPendingOrder?.required).toEqual(['action', 'client_order_id']);
    expect(edit?.annotations.readOnlyHint).toBe(false);
    expect(edit?.inputSchema.$defs?.PreviewEditPendingOrder?.required).toEqual(['action', 'order_ref']);
    expect(edit?.inputSchema.$defs?.SubmitEditPendingOrder?.required).toEqual(['action', 'client_order_id']);
    expect(status?.annotations.readOnlyHint).toBe(true);
    expect(status?.inputSchema.properties).toHaveProperty('client_order_id');
    for (const [name, schema, fields] of [
      ['submit_order', 'PreviewSubmitOrder', ['action', 'contract', 'amount', 'side', 'order_type']],
      ['close_position', 'PreviewClosePosition', ['action', 'position_ref', 'amount']],
      ['set_position_protection', 'PreviewPositionProtection',
        ['action', 'position_ref', 'take_profit_price', 'stop_loss_price']],
      ['cancel_pending_order', 'SubmitCancelOrder', ['action', 'intent_id']],
    ] as const) {
      const tool = catalog.tools.find(item => item.name === name);
      const definitions = tool?.inputSchema.$defs as
        Record<string, {required?: readonly string[]}> | undefined;
      expect(tool?.annotations.readOnlyHint).toBe(false);
      expect(definitions?.[schema]?.required).toEqual([...fields]);
    }
    for (const root of ['docs', ...locales.map(
      locale => `i18n/${locale}/docusaurus-plugin-content-docs/current`,
    )]) {
      const toolsPage = readFileSync(resolve(repositoryRoot, root, 'mcp/tools.mdx'), 'utf8');
      const tradingPage = readFileSync(resolve(repositoryRoot, root, 'mcp/trading.mdx'), 'utf8');
      expect(toolsPage).toContain('id="edit-pending-order"');
      expect(toolsPage).toContain('./trading.mdx#edit-pending-order');
      expect(tradingPage).toContain('{/*#edit-pending-order*/}');
      expect(tradingPage).toContain('../api/fxserver/edit-an-existing-order.api.mdx');
      const requests = fencedCodeBlocks(tradingPage).map(
        block => JSON.parse(block.slice('```json\n'.length, -3)),
      );
      expect(requests.slice(0, 3)).toEqual([
        {request: {action: 'preview', order_type: 'MARKET', contract: 'USDJPY', side: 'BUY', amount: 1000}},
        {request: {action: 'submit', client_order_id: 123456789}},
        {client_order_id: 123456789},
      ]);
      expect(requests).toContainEqual({request: {action: 'preview', order_ref: '42', price: 149.6}});
    }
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
      const sidebarLabels = JSON.parse(readFileSync(resolve(
        repositoryRoot, `i18n/${locale}/docusaurus-plugin-content-docs/current.json`,
      ), 'utf8'));
      for (const service of Object.values(navigation)) {
        for (const {key} of service.groups) {
          expect(sidebarLabels[`sidebar.mainSidebar.category.${key}`]?.message, `${locale}: ${key}`).toBeTruthy();
        }
      }
    }
  });
});
