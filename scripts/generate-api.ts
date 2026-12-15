import {mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
import {spawnSync} from 'node:child_process';
import {parse, stringify} from 'yaml';
import {bundle, loadConfig} from '@redocly/openapi-core';
import {apiServices} from '../api-services';
import {LocalApiResolver} from './local-api-resolver';
import {legacyAliases, type ApiOperation} from './api-navigation';
import {addGuidance} from './api-guidance';
import {referenceResponses, type ReferenceResponse} from '../src/theme/StatusCodes/referenceResponse';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const locales = ['zh-Hant', 'zh-Hans'] as const;
// Local search ranks page keywords ahead of matches in the guide text.
const orderKeywords: Record<string, string[]> = {
  'add-a-new-order': ['submit order', 'place order', 'pending order', '掛單', '挂单', '下單', '下单'],
  'add-a-deal': ['market order', 'market deal', '市價單', '市价单', '開倉', '开仓'],
  'edit-an-existing-order': ['modify order', 'replace order', '改單', '改单', '修改掛單', '修改挂单'],
  'liquidate-a-position': ['close position', '平倉', '平仓'],
};
const config = await loadConfig({configPath: resolve(root, 'redocly.yaml')});
const prodDemo = 'https://algomfv22.mfplatform.net';
const publicServerUrls: Record<(typeof apiServices)[number]['id'], string> = {
  fxserver: `${prodDemo}/fapi`,
  webproxy: `${prodDemo}/wp`,
  chart: `${prodDemo}/capi`,
};
// Bundle the specs once for the downloads and generated reference pages.
const publicSpecs = await Promise.all(apiServices.map(async service => {
  const externalRefResolver = new LocalApiResolver(resolve(root, 'openapi'));
  const result = await bundle({ref: resolve(root, service.spec), config, externalRefResolver});
  const errors = result.problems.filter(problem => problem.severity === 'error');
  if (errors.length) throw new Error(`${service.id}: public specification failed: ${errors.map(error => error.message).join('; ')}`);
  const spec = result.bundle.parsed;
  if (typeof spec !== 'object' || spec === null || !('openapi' in spec)) {
    throw new Error(`${service.id}: expected an OpenAPI document from the public bundle.`);
  }
  const publicSpec = {
    ...spec,
    servers: [{url: publicServerUrls[service.id], description: 'Prod Demo'}],
  };
  return {path: resolve(root, 'static', service.spec), contents: stringify(publicSpec, {lineWidth: 0})};
}));
rmSync(resolve(root, 'static/openapi'), {recursive: true, force: true});
mkdirSync(resolve(root, 'static/openapi'), {recursive: true});
for (const spec of publicSpecs) writeFileSync(spec.path, spec.contents);
const outputRoots = [resolve(root, 'docs/api'), ...locales.map(locale =>
  resolve(root, `i18n/${locale}/docusaurus-plugin-content-docs/current/api`))];
// Only dedicated generated trees are replaced; specs and curated docs stay intact.
for (const output of outputRoots) rmSync(output, {recursive: true, force: true});
const result = spawnSync(process.execPath, ['node_modules/@docusaurus/core/bin/docusaurus.mjs',
  'gen-api-docs', 'all'], {cwd: root, stdio: 'inherit'});
if (result.status !== 0) throw new Error('OpenAPI page generation failed.');

const navigation: Record<string, unknown> = {};
const published = new Map<string, ApiOperation>();
const responseExamples: Record<string, ReferenceResponse[]> = {};
const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace']);
const fxserverOrderOperations = new Set(['post /addOrder', 'post /editOrder', 'post /cancelOrder']);
for (const service of apiServices) {
  const directory = resolve(root, `docs/api/${service.id}`);
  const operations: ApiOperation[] = [];
  for (const file of readdirSync(directory).filter(file => file.endsWith('.mdx'))) {
    const contents = readFileSync(resolve(directory, file), 'utf8');
    const frontMatter = contents.split(/^---\s*$/m)[1];
    const front = parse(frontMatter);
    if (!file.endsWith('.api.mdx')) {
      front.api_overview = service.overview;
      front.unlisted = true;
    } else {
      front.info_path = `docs/${service.overview}`;
      if (service.id === 'fxserver' && Object.hasOwn(orderKeywords, front.id)) {
        front.keywords = [...(front.keywords ?? []), ...orderKeywords[front.id]];
      }
    }
    writeFileSync(resolve(directory, file), contents.replace(/^---\r?\n[\s\S]*?\r?\n---/,
      `---\n${stringify(front, {lineWidth: 0})}---`));
    if (!file.endsWith('.api.mdx')) continue;
    const api = JSON.parse(inflateSync(Buffer.from(front.api, 'base64')).toString('utf8'));
    const examples = referenceResponses(api.responses ?? {});
    if (examples.length) responseExamples[`api/${service.id}/${front.id}`] = examples;
    operations.push({id: front.id, method: api.method, path: api.path,
      title: front.title, tags: api.tags ?? [], operationId: api.operationId});
  }
  const spec = parse(readFileSync(resolve(root, 'static', service.spec), 'utf8'));
  const expected = Object.values(spec.paths).flatMap(item => Object.keys(item as object)
    .filter(method => methods.has(method))).length;
  if (operations.length !== expected || new Set(operations.map(op => op.id)).size !== expected) {
    throw new Error(`${service.id}: generated operations do not match the public specification.`);
  }
  const order = Object.entries(spec.paths).flatMap(([path, item]) => Object.keys(item as object)
    .filter(method => methods.has(method)).map(method => `${method} ${path}`));
  operations.sort((a, b) => order.indexOf(`${a.method} ${a.path}`) - order.indexOf(`${b.method} ${b.path}`));
  const sidebarGroups = new Map<string, ApiOperation[]>();
  for (const operation of operations) {
    const isFxserverOrder = service.id === 'fxserver'
      && fxserverOrderOperations.has(`${operation.method} ${operation.path}`);
    const label = isFxserverOrder ? 'Orders' : (operation.tags[0] ?? 'Endpoints');
    const entries = sidebarGroups.get(label);
    if (entries) entries.push(operation);
    else sidebarGroups.set(label, [operation]);
  }
  const groups = Array.from(sidebarGroups, ([label, entries]) => ({
    type: 'category', label, key: `${service.id}.${label}`, collapsed: true,
    items: entries.map(op => ({type: 'doc', id: `api/${service.id}/${op.id}`, label: op.title,
      key: `${service.id}.${label}.${op.id}`, className: `${op.method} api-method`})),
  }));
  const securitySchemes = spec.components?.securitySchemes ?? {};
  const aliases = legacyAliases(operations);
  if (Object.keys(securitySchemes).length) aliases['section/Authentication'] = '#authentication';
  navigation[service.specId] = {...service, version: String(spec.info.version), securitySchemes,
    operations, groups, aliases};
  for (const op of operations) published.set(`${service.id}/${op.id}`, op);
}

// Cross-service links need the complete public operation list.
for (const service of apiServices) {
  const directory = resolve(root, 'docs/api', service.id);
  for (const file of readdirSync(directory).filter(file => file.endsWith('.mdx'))) {
    const contents = readFileSync(resolve(directory, file), 'utf8');
    const id = `${service.id}/${file.replace(/\.api\.mdx$/, '')}`;
    for (const locale of ['en', ...locales] as const) {
      const destination = locale === 'en' ? directory
        : resolve(root, `i18n/${locale}/docusaurus-plugin-content-docs/current/api/${service.id}`);
      mkdirSync(destination, {recursive: true});
      writeFileSync(resolve(destination, file), addGuidance(contents, id, locale, published));
    }
  }
}
const generated = resolve(root, 'src/generated');
mkdirSync(generated, {recursive: true});
writeFileSync(resolve(generated, 'api-navigation.json'), JSON.stringify(navigation, null, 2) + '\n');
writeFileSync(resolve(generated, 'api-response-examples.json'), JSON.stringify(responseExamples, null, 2) + '\n');
console.info(`Generated ${Object.values(navigation).length} API services in three locales.`);
