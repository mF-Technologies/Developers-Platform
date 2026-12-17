import {existsSync, mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {processOpenapiFiles, readOpenapiFiles} from 'docusaurus-plugin-openapi-docs/lib/openapi';
import {spawnSync} from 'node:child_process';
import {parse, stringify} from 'yaml';
import {locales, publicSpecs} from './public-specs';
import {apiServices, apiRoots, openApiConfig, specPath} from '../api-services';
import {legacyAliases, type ApiOperation} from './api-navigation';
import {referenceResponses, type ReferenceResponse} from '../src/theme/StatusCodes/referenceResponse';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Preserve the original summary-based FxServer URLs in the renderer.
// Downloads and bookmark aliases retain the upstream operationIds.
const fxPageIds: Record<string, string> = {
  addOrder: 'add-a-new-order',
  editOrder: 'edit-an-existing-order',
  cancelOrder: 'cancel-an-order',
  addDeal: 'add-a-deal',
  editDealOcoPair: 'edit-oco-pair-for-a-deal',
  liquidate: 'liquidate-a-position',
  accountBalance: 'get-account-balance',
  positionDetail: 'get-position-detail',
  updateEventStream: 'get-position-order-update-event-stream-sse',
  chartCode: 'get-chart-instrument-code-to-name-mapping',
};
const specs = await publicSpecs(root);
const generated = resolve(root, 'src/generated');
rmSync(resolve(root, 'static/openapi'), {recursive: true, force: true});
for (const [path, contents] of specs) {
  mkdirSync(dirname(resolve(root, 'static', path)), {recursive: true});
  writeFileSync(resolve(root, 'static', path), contents);
}
// Resolve cross-service links using the plugin's operation IDs before rendering any pages.
const navigation: Record<string, unknown> = {};
const tagLabels: Record<string, Record<string, string>> = {};
const expectedPages: string[] = [];
const responseExamples: Record<string, ReferenceResponse[]> = {};
const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace']);
const fxserverOrderOperations = new Set(['post /addOrder', 'post /editOrder', 'post /cancelOrder']);
for (const service of apiServices) {
  const translations = Object.fromEntries(locales.map(locale => {
    const path = specPath(service, locale);
    const spec = parse(specs.get(path)!);
    const render = structuredClone(spec);
    if (service.id === 'fxserver') {
      for (const item of Object.values<any>(render.paths)) {
        for (const [method, op] of Object.entries<any>(item)) {
          if (methods.has(method) && Object.hasOwn(fxPageIds, op.operationId)) {
            op.operationId = fxPageIds[op.operationId];
          }
        }
      }
    }
    mkdirSync(dirname(resolve(generated, path)), {recursive: true});
    writeFileSync(resolve(generated, path), stringify(render, {lineWidth: 0}));
    return [locale, spec];
  }));
  const spec = translations.en;
  for (const [index, tag] of spec.tags.entries()) {
    tagLabels[tag.name] = Object.fromEntries(locales.map(locale =>
      [locale, translations[locale].tags[index].name]));
  }
  const options = openApiConfig[service.id];
  const files = await readOpenapiFiles(resolve(root, options.specPath));
  const [pages] = await processOpenapiFiles(files, options, options.sidebarOptions);
  const operations: (ApiOperation & {titles: Record<string, string>})[] = [];
  for (const page of pages) {
    if (page.type === 'api' || page.type === 'info') {
      expectedPages.push(`${service.id}/${page.id}.${page.type}.mdx`);
    }
    if (page.type !== 'api') continue;
    const {id, title, api} = page;
    const examples = referenceResponses(api.responses ?? {});
    if (examples.length) responseExamples[`api/${service.id}/${id}`] = examples;
    operations.push({id, method: api.method, path: api.path,
      title, tags: api.tags ?? [], operationId: spec.paths[api.path][api.method].operationId,
      titles: Object.fromEntries(locales.map(locale =>
        [locale, translations[locale].paths[api.path][api.method].summary]))});
  }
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
    items: entries.map(op => ({type: 'doc', id: `api/${service.id}/${op.id}`,
      key: `${service.id}.${label}.${op.id}`, className: `${op.method} api-method`})),
  }));
  const securitySchemes = spec.components?.securitySchemes ?? {};
  const aliases = legacyAliases(operations);
  if (Object.keys(securitySchemes).length) aliases['section/Authentication'] = '#authentication';
  navigation[service.specId] = {...service, version: String(spec.info.version), securitySchemes,
    descriptions: Object.fromEntries(locales.map(locale => [locale, translations[locale].info.description])),
    downloads: Object.fromEntries(locales.map(locale => [locale, specPath(service, locale)])),
    operations, groups, aliases};
}

writeFileSync(resolve(generated, 'api-categories.json'), JSON.stringify(tagLabels, null, 2) + '\n');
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
