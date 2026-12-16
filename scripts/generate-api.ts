import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {processOpenapiFiles, readOpenapiFiles} from 'docusaurus-plugin-openapi-docs/lib/openapi';
import {spawnSync} from 'node:child_process';
import {parse, stringify} from 'yaml';
import {bundle, loadConfig} from '@redocly/openapi-core';
import {apiServices, apiRoots, openApiConfig} from '../api-services';
import {LocalApiResolver} from './local-api-resolver';
import {legacyAliases, type ApiOperation} from './api-navigation';
import {referenceResponses, type ReferenceResponse} from '../src/theme/StatusCodes/referenceResponse';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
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
// Resolve cross-service links using the plugin's operation IDs before rendering any pages.
const navigation: Record<string, unknown> = {};
const expectedPages: string[] = [];
const responseExamples: Record<string, ReferenceResponse[]> = {};
const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace']);
const fxserverOrderOperations = new Set(['post /addOrder', 'post /editOrder', 'post /cancelOrder']);
for (const service of apiServices) {
  const options = openApiConfig[service.id];
  const files = await readOpenapiFiles(resolve(root, options.specPath));
  const [pages] = await processOpenapiFiles(files, options, options.sidebarOptions);
  const operations: ApiOperation[] = [];
  for (const page of pages) {
    if (page.type === 'api' || page.type === 'info') {
      expectedPages.push(`${service.id}/${page.id}.${page.type}.mdx`);
    }
    if (page.type !== 'api') continue;
    const {id, title, api} = page;
    const examples = referenceResponses(api.responses ?? {});
    if (examples.length) responseExamples[`api/${service.id}/${id}`] = examples;
    operations.push({id, method: api.method, path: api.path,
      title, tags: api.tags ?? [], operationId: api.operationId});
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
}

const generated = resolve(root, 'src/generated');
mkdirSync(generated, {recursive: true});
writeFileSync(resolve(generated, 'api-navigation.json'), JSON.stringify(navigation, null, 2) + '\n');
writeFileSync(resolve(generated, 'api-response-examples.json'), JSON.stringify(responseExamples, null, 2) + '\n');

// Only the plugin writes MDX. Discard stale pages before regenerating each locale.
for (const outputDir of Object.values(apiRoots)) {
  rmSync(resolve(root, outputDir), {recursive: true, force: true});
}
const result = spawnSync(process.execPath, ['node_modules/@docusaurus/core/bin/docusaurus.mjs',
  'gen-api-docs', 'all'], {cwd: root, stdio: 'inherit'});
if (result.status !== 0) throw new Error('OpenAPI page generation failed.');

for (const [locale, outputDir] of Object.entries(apiRoots)) {
  for (const page of expectedPages) {
    if (!existsSync(resolve(root, outputDir, page))) {
      throw new Error(`Missing generated page for ${locale}: ${page}`);
    }
  }
}
console.info(`Generated ${Object.values(navigation).length} API services in three locales.`);
