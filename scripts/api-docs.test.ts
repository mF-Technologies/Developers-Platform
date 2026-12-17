import {describe, expect, test} from 'bun:test';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {bundle, loadConfig} from '@redocly/openapi-core';
import {LocalApiResolver} from './local-api-resolver';
import {basename, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inflateSync} from 'node:zlib';
import {parse} from 'yaml';
import {apiServices, specPath} from '../api-services';
import {checkTranslation, locales, publicSpecs} from './public-specs';
import {apiGuidance} from './api-guidance';
import {legacyAliases, legacyApiRedirects, resolveLegacyHash, type ApiOperation} from './api-navigation';
import navigation from '../src/generated/api-navigation.json';
import {groupSecuritySchemes} from '../src/theme/ApiDocMdx/authentication';
import {sampleDefaults} from '../src/theme/ApiExplorer/sampleDefaults';
import {multipartSamples} from '../src/theme/ApiExplorer/multipartSamples';
import {requestBodyLayout, requestSchemaForSamples} from '../src/theme/RequestSchema/requestSchema';
import {matchesExampleSchema, referenceResponses} from '../src/theme/StatusCodes/referenceResponse';
import type {SchemaObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';
import serverReducer, {setServer} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/Server/slice';

const root = fileURLToPath(new URL('..', import.meta.url));
const methods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head', 'trace'];
const visibility = parse(readFileSync(resolve(root, 'redocly.yaml'), 'utf8'));
const allowedTags = new Set<string>(visibility.decorators['tag-whitelist/only'].tags);
const expectedPublicServers = {
  fxserver: ['https://algomfv22.mfplatform.net/fapi'],
  webproxy: ['https://algomfv22.mfplatform.net/wp'],
  chart: ['https://algomfv22.mfplatform.net/capi'],
};

function operationKeys(spec: any, includeTags?: ReadonlySet<string>): string[] {
  return Object.entries(spec.paths).flatMap(([path, item]) => Object.entries(item as Record<string, any>)
    .filter(([method, operation]) => methods.includes(method) &&
      (!includeTags || operation.tags?.some((tag: string) => includeTags.has(tag))))
    .map(([method]) => `${method} ${path}`)).sort();
}

describe('native API generation and bookmark compatibility', () => {
  test('related links only include operations in the published navigation', () => {
    const id = 'fxserver/add-a-new-order';
    const page = apiGuidance(id, 'en', new Map());
    expect(page).not.toContain('#related-apis');
    expect(page).not.toContain('.api.mdx');
    expect(page).toContain('#related-guides');
  });

  test('all public operations have localized guidance and working cross-service navigation', () => {
    const published = new Set(Object.values(navigation).flatMap(service =>
      service.operations.map(op => `${service.id}/${op.id}`)));
    for (const locale of ['en', 'zh-Hant', 'zh-Hans'] as const) {
      const directory = locale === 'en' ? 'docs' : `i18n/${locale}/docusaurus-plugin-content-docs/current`;
      for (const id of published) {
        const page = readFileSync(resolve(root, directory, 'api', id + '.api.mdx'), 'utf8');
        const front = parse(page.split(/^---\s*$/m)[1]);
        const api = JSON.parse(inflateSync(Buffer.from(front.api, 'base64')).toString());
        const [service, slug] = id.split('/');
        const operation = Object.values(navigation).find(s => s.id === service)!.operations.find(op => op.id === slug)!;
        expect(front.title).toBe(operation.titles[locale]);
        expect(front.sidebar_label).toBe(front.title);
        expect(api.path).toBe(operation.path);
        expect(api.method).toBe(operation.method);
        if (locale !== 'en') expect(front.title).toMatch(/\p{Script=Han}/u);
        expect(page).toContain('#related-guides');
        expect(page).toContain('#related-apis');
        const links = [...page.matchAll(/\]\(\.\.\/([\w/-]+)\.api\.mdx\)/g)].map(match => match[1]);
        expect(links.length).toBeGreaterThan(0);
        for (const link of links) {
          expect(published.has(link)).toBe(true);
          expect(link).not.toBe(id);
        }
        if (id === 'fxserver/add-a-new-order') {
          expect(links).toContain('webproxy/trader-get-order-today');
          expect(links).toContain('fxserver/add-a-deal');
        }
      }
    }
  });

  test('a translation cannot change the contract or literal examples', () => {
    const spec = {description: 'text', properties: {description: {type: 'integer'}},
      example: {description: 'literal'}, responses: {200: {description: 'ok'}}};
    expect(() => checkTranslation(spec, {...spec, description: '文字'}, 'test')).not.toThrow();
    for (const difference of [{properties: {}}, {example: {description: 'other'}}, {responses: {}}]) {
      expect(() => checkTranslation(spec, {...spec, ...difference}, 'test')).toThrow('contract');
    }
  });

  for (const level of ['root', 'path', 'operation']) {
    test(`rejects a different public server at the ${level} level`, async () => {
      const directory = mkdtempSync(resolve(tmpdir(), 'api-servers-'));
      try {
        const {spec} = apiServices[0];
        const doc = parse(readFileSync(resolve(root, spec), 'utf8'));
        const item = doc.paths[Object.keys(doc.paths)[0]];
        const method = methods.find(key => item[key])!;
        const target = level === 'root' ? doc : level === 'path' ? item : item[method];
        target.servers = [{url: 'https://example.invalid'}];
        mkdirSync(resolve(directory, 'en'));
        writeFileSync(resolve(directory, 'en', basename(spec)), JSON.stringify(doc));
        await expect(publicSpecs(root, directory)).rejects.toThrow('expected public server');
      } finally {
        rmSync(directory, {recursive: true, force: true});
      }
    });
  }

  test('bundles nested YAML references within the public spec directory', async () => {
    const directory = mkdtempSync(resolve(tmpdir(), 'api refs-'));
    try {
      const ref = resolve(directory, 'api.yaml');
      writeFileSync(ref, `openapi: 3.0.0
info: {title: Example, version: "1"}
paths:
  /account:
    get:
      tags: [Account]
      responses:
        '200':
          description: Account
          content:
            application/json:
              schema: {$ref: './User.yaml'}
`);
      writeFileSync(resolve(directory, 'User.yaml'), "type: object\nproperties:\n  id: {$ref: './fields.yml#/Id'}");
      writeFileSync(resolve(directory, 'fields.yml'), 'Id: {type: integer}');
      const externalRefResolver = new LocalApiResolver(directory);
      const config = await loadConfig({configPath: resolve(root, 'redocly.yaml')});
      const result = await bundle({ref, config, externalRefResolver});
      expect(result.problems.filter(problem => problem.severity === 'error')).toEqual([]);
      const output = JSON.stringify(result.bundle.parsed);
      expect(output).toContain('"type":"integer"');
      expect(output).not.toContain('.yaml');
      expect(output).not.toContain('.yml');
      await expect(externalRefResolver.loadExternalRef('https://example.invalid/user.yml')).rejects.toThrow('local');
      await expect(externalRefResolver.loadExternalRef(resolve(root, 'redocly.yaml'))).rejects.toThrow('inside openapi/');
    } finally {
      rmSync(directory, {recursive: true, force: true});
    }
  });

  for (const service of apiServices) {
    test(`${service.id} download matches the public snapshot byte for byte`, () => {
      for (const locale of locales) {
        const file = specPath(service, locale);
        const download = readFileSync(resolve(root, 'static', file));
        expect(download.equals(readFileSync(resolve(root, file)))).toBe(true);
        const spec = parse(download.toString('utf8'));
        expect(spec.servers.map((server: {url: string}) => server.url)).toEqual(expectedPublicServers[service.id]);
        const serviceNav = navigation[service.specId];
        expect(serviceNav.downloads[locale]).toBe(file);
        expect(serviceNav.descriptions[locale]).toBe(spec.info.description);
        expect(operationKeys(spec)).toEqual(serviceNav.operations.map(op => op.method + ' ' + op.path).sort());
        for (const op of serviceNav.operations) {
          expect(spec.paths[op.path][op.method].summary).toBe(op.titles[locale]);
          expect(spec.paths[op.path][op.method].operationId).toBe(op.operationId);
        }
      }
    });
  }

  test('overview groups identical scheme metadata without dropping scheme names', () => {
    const schemes = {
      trader: {type: 'http', scheme: 'bearer', bearerFormat: 'JWT'},
      ApiKeyAuth: {bearerFormat: 'JWT', scheme: 'bearer', type: 'http'},
      key: {type: 'apiKey', in: 'header', name: 'X-API-Key'},
      other: {type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Different credential'},
    };
    expect(groupSecuritySchemes(schemes)).toEqual([
      {names: ['trader', 'ApiKeyAuth'], scheme: schemes.trader},
      {names: ['key'], scheme: schemes.key},
      {names: ['other'], scheme: schemes.other},
    ]);
    expect(groupSecuritySchemes({})).toEqual([]);
  });
  for (const service of apiServices) {
    test(`${service.id} keeps authentication on the shared overview`, () => {
      const generated = navigation[service.specId] as any;
      const spec = parse(readFileSync(resolve(root, 'static', service.spec), 'utf8'));
      expect(generated.securitySchemes).toEqual(spec.components?.securitySchemes ?? {});
      for (const directory of ['docs/api', ...['zh-Hant', 'zh-Hans'].map(locale =>
        `i18n/${locale}/docusaurus-plugin-content-docs/current/api`)]) {
        for (const file of readdirSync(resolve(root, directory, service.id)).filter(file => file.endsWith('.mdx'))) {
          const front = parse(readFileSync(resolve(root, directory, service.id, file), 'utf8').split(/^---\s*$/m)[1]);
          if (file.endsWith('.api.mdx')) {
            expect(front.info_path).toBe(`docs/${service.overview}`);
            expect(front.hide_send_button).toBe(true);
            if (service.id === 'fxserver' && front.id === 'add-a-new-order') {
              expect(front.keywords).toEqual(expect.arrayContaining(['submit order', '掛單', '挂单']));
            }
          } else {
            expect(front.api_overview).toBe(service.overview);
            expect(front.unlisted).toBe(true);
          }
        }
      }
      if (Object.keys(generated.securitySchemes).length) {
        expect(resolveLegacyHash(generated.aliases, '#section/Authentication')).toBe('#authentication');
      }
    });
    test(`${service.id} has one sidebar position per endpoint`, () => {
      const generated = navigation[service.specId];
      const orderPages = new Set([
        'api/fxserver/add-a-new-order',
        'api/fxserver/edit-an-existing-order',
        'api/fxserver/cancel-an-order',
      ]);
      const ids = generated.groups.flatMap(group => group.items.map(item => item.id));
      expect(new Set(ids).size).toBe(ids.length);
      expect([...ids].sort()).toEqual(generated.operations.map(op => `api/${service.id}/${op.id}`).sort());
      for (const group of generated.groups) {
        expect(group.items.length).toBeGreaterThan(0);
        for (const item of group.items) {
          const operation = generated.operations.find(op => `api/${service.id}/${op.id}` === item.id)!;
          expect(group.label).toBe(orderPages.has(item.id) ? 'Orders' : (operation.tags[0] ?? 'Endpoints'));
        }
      }
    });
    test(`${service.id} generated reference pages inherit sidebar pagination`, () => {
      for (const directory of ['docs/api', ...['zh-Hant', 'zh-Hans'].map(locale =>
        `i18n/${locale}/docusaurus-plugin-content-docs/current/api`)]) {
        for (const file of readdirSync(resolve(root, directory, service.id)).filter(file => file.endsWith('.mdx'))) {
          const front = parse(readFileSync(resolve(root, directory, service.id, file), 'utf8').split(/^---\s*$/m)[1]);
          expect(front.pagination_prev).toBeUndefined();
          expect(front.pagination_next).toBeUndefined();
        }
      }
    });
    test(`${service.id} publishes only eligible operations in pages, navigation and downloads`, () => {
      const source = parse(readFileSync(resolve(root, service.spec), 'utf8'));
      const expected = operationKeys(source, allowedTags);
      const generated = navigation[service.specId];
      expect(generated.operations.map(op => `${op.method} ${op.path}`).sort()).toEqual(expected);
      const download = parse(readFileSync(resolve(root, 'static', service.spec), 'utf8'));
      expect(operationKeys(download)).toEqual(expected);
      for (const directory of ['docs/api', ...['zh-Hant', 'zh-Hans'].map(locale =>
        `i18n/${locale}/docusaurus-plugin-content-docs/current/api`)]) {
        const pages = readdirSync(resolve(root, directory, service.id))
          .filter(file => file.endsWith('.api.mdx')).map(file => {
            const contents = readFileSync(resolve(root, directory, service.id, file), 'utf8');
            const front = parse(contents.split(/^---\s*$/m)[1]);
            const api = JSON.parse(inflateSync(Buffer.from(front.api, 'base64')).toString('utf8'));
            return `${api.method} ${api.path}`;
          }).sort();
        expect(pages).toEqual(expected);
      }
    });
    test(`${service.id} covers every public operation and old link`, () => {
      const spec = parse(readFileSync(resolve(root, service.spec), 'utf8'));
      const generated = navigation[service.specId];
      for (const [path, item] of Object.entries(spec.paths)) {
        for (const [method, operation] of Object.entries(item as Record<string, any>)) {
          if (!methods.includes(method)) continue;
          const target = generated.operations.find(op => op.path === path && op.method === method);
          const pointer = path.replaceAll('~', '~0').replaceAll('/', '~1');
          if (!operation.tags?.some((tag: string) => allowedTags.has(tag))) {
            expect(target).toBeUndefined();
            expect(resolveLegacyHash(generated.aliases, `#/paths/${pointer}/${method}`)).toBeUndefined();
            if (operation.operationId) {
              expect(resolveLegacyHash(generated.aliases, `#operation/${operation.operationId}`)).toBeUndefined();
            }
            continue;
          }
          expect(target).toBeDefined();
          expect(resolveLegacyHash(generated.aliases, `#/paths/${pointer}/${method}`)).toBe(target!.id);
          if (operation.operationId) {
            expect(resolveLegacyHash(generated.aliases, `#operation/${operation.operationId}`)).toBe(target!.id);
          }
          for (const tag of operation.tags ?? []) {
            expect(resolveLegacyHash(generated.aliases, `#tag/${encodeURIComponent(tag)}/paths/${pointer}/${method}`)).toBe(target!.id);
          }
        }
      }
    });
  }
  test('published API page URLs resolve to the matching canonical pages', () => {
    const redirects = legacyApiRedirects(apiServices, navigation);
    const destinations = new Map(redirects.map(({path, destination}) => [path, destination]));
    expect(destinations.size).toBe(redirects.length);
    for (const service of apiServices) {
      const overview = `/docs/${service.overview}`;
      expect(destinations.get(`reference/${service.legacy}`)).toBe(overview);
      expect(destinations.get(`api/${service.legacy}/${service.legacyIntro}`)).toBe(overview);
      for (const {id} of navigation[service.specId].operations) {
        expect(destinations.get(`api/${service.legacy}/${id}`)).toBe(`/docs/api/${service.id}/${id}`);
      }
    }
    expect(destinations.has('api/webproxy/get-province')).toBe(false);
    expect(destinations.has('api/webproxy/register-demo')).toBe(false);
    expect(destinations.has('api/webproxy/get-user-list-by-report-groups')).toBe(false);
    expect(destinations.has('api/webproxy/get-ae-tree')).toBe(false);
    expect(destinations.has('api/realtime-chart-server/put-instrument-tick')).toBe(false);
  });
  test('legacy links preserve JSON pointers, tag spelling and reject malformed hashes', () => {
    const operations: ApiOperation[] = [{id: 'quote', title: 'Quote', tags: ['Market Data'],
      path: '/a~b/{symbol}', method: 'get', operationId: 'getQuote'}];
    const aliases = legacyAliases(operations);
    expect(resolveLegacyHash(aliases, '#tag/Market-Data')).toBe('quote');
    expect(resolveLegacyHash(aliases, '#tag/Market%20Data/operation/getQuote')).toBe('quote');
    expect(resolveLegacyHash(aliases, '#/paths/~1a~0b~1{symbol}/get')).toBe('quote');
    expect(resolveLegacyHash(aliases, '#unknown')).toBeUndefined();
    expect(resolveLegacyHash(aliases, '#%ZZ')).toBeUndefined();
  });
  test('the API explorer does not render an executable request form', async () => {
    const request = resolve(root, 'src/theme/ApiExplorer/Request/index.tsx');
    expect(existsSync(request)).toBe(true);
    const {default: Request} = await import(request);
    expect(Request()).toBeNull();
  });
  test('read-only samples retain every operation server and JSON payload', () => {
    let bodyCount = 0;
    for (const service of apiServices) {
      for (const file of readdirSync(resolve(root, 'docs/api', service.id)).filter(file => file.endsWith('.api.mdx'))) {
        const front = parse(readFileSync(resolve(root, 'docs/api', service.id, file), 'utf8').split(/^---\s*$/m)[1]);
        const api = JSON.parse(inflateSync(Buffer.from(front.api, 'base64')).toString());
        const contentType = Object.keys(api.requestBody?.content ?? {})[0];
        const defaults = sampleDefaults(api, contentType, {});
        expect(api.servers?.map((server: {url: string}) => server.url) ?? [])
          .toEqual(expectedPublicServers[service.id] ?? []);
        expect(defaults.server).toEqual(api.servers?.[0]);
        let serverState: ReturnType<typeof serverReducer> = {options: api.servers ?? [], value: undefined};
        if (defaults.server) serverState = serverReducer(serverState, setServer(JSON.stringify(defaults.server)));
        expect(!defaults.server || serverState.value?.url === defaults.server.url).toBe(true);
        if (api.requestBody) {
          bodyCount++;
          const schema = api.requestBody.content[contentType!].schema;
          const payload = JSON.parse(defaults.body!);
          expect(Object.keys(payload).length).toBeGreaterThan(0);
          expect({path: api.path, valid: matchesExampleSchema(schema, payload)})
            .toEqual({path: api.path, valid: true});
          if (api.path === '/addOrder') {
            expect(payload).toMatchObject({contractCode: 'EURUSD', close: false, limitOrStop: true});
            expect(payload).not.toHaveProperty('refOrder');
            expect(payload).not.toHaveProperty('takeProfitPrice');
          }
          if (api.path === '/addDeal' || api.path === '/liquidate') {
            expect(payload.priceMode).toBe(1);
            expect(payload).not.toHaveProperty('price');
            expect(payload).not.toHaveProperty('priceTag');
            const quoted = JSON.parse(sampleDefaults(api, contentType, {requestBody: 1}).body!);
            expect(quoted.priceMode).toBe(2);
            expect(matchesExampleSchema(schema.oneOf[1], quoted)).toBe(true);
            expect(quoted.priceTag).toBe(`<CURRENT_QUOTE_TAG>;${quoted.price}`);
          }
          if (api.path === '/addDeal') {
            const originalSchema = structuredClone(schema);
            const rendered = requestSchemaForSamples(originalSchema);
            expect(rendered.discriminator).toBeUndefined();
            expect(rendered.oneOf?.map(branch => branch.title)).toEqual(['1', '2']);
            expect(originalSchema.discriminator).toBeDefined();
            expect(rendered.oneOf?.[1].required).toContain('price');
            expect(typeof payload.amount).toBe('number');
            expect(typeof payload.contractCode).toBe('string');
          }
        } else expect(defaults.body).toBeUndefined();
      }
    }
    expect(bodyCount).toBe(6);
  });
  test('the public FxServer event stream retains the working order details', () => {
    const spec = parse(readFileSync(resolve(root, 'static/openapi/fxserver-trader.yaml'), 'utf8'));
    const stream = spec.paths['/updateEventStream'].get.responses['200'].content['text/event-stream'];
    const {SseUpdateEvent, WorkingOrderUpdate, WorkingOrder} = spec.components.schemas;
    expect(stream.schema.$ref).toBe('#/components/schemas/SseUpdateEvent');
    expect(SseUpdateEvent.properties.data.anyOf).toContainEqual({$ref: '#/components/schemas/WorkingOrderUpdate'});
    expect(WorkingOrderUpdate.required).toEqual(expect.arrayContaining(['orderNos', 'orders']));
    expect(WorkingOrderUpdate.properties.orders.items.$ref).toBe('#/components/schemas/WorkingOrder');
    expect(WorkingOrder.properties.clientOrderId.type).toBe('integer');
  });
  test('generated chart pages carry the documented path parameters in their request examples', () => {
    const file = resolve(root, 'docs/api/chart/get-last-bar.api.mdx');
    const source = readFileSync(file, 'utf8');
    const front = parse(source.split(/^---\s*$/m)[1]);
    const api = JSON.parse(inflateSync(Buffer.from(front.api, 'base64')).toString('utf8'));
    expect(api.parameters).toMatchObject([
      {name: 'instrument', in: 'path', required: true, schema: {example: 'EURUSDUSD'}},
      {name: 'periodType', in: 'path', required: true, schema: {example: 6}},
    ]);
    expect(source).toContain('<ParamsDetails');
  });
  test('public WebProxy authentication omits the Superadmin scheme', () => {
    const spec = parse(readFileSync(resolve(root, 'static/openapi/webproxy.yml'), 'utf8'));
    expect(spec.components.securitySchemes).not.toHaveProperty('superadmin');
    expect(navigation['webproxy-openapi'].securitySchemes).not.toHaveProperty('superadmin');
  });
  test('reference keeps authored examples and generated examples with their own success statuses', () => {
    const cases = referenceResponses({
      '200': {description: 'Completed', content: {'application/json': {schema: {
        type: 'object', properties: {orderNo: {type: 'string', example: '10001'}},
      }}}},
      '202': {description: 'Accepted', content: {'application/json': {example: {type: 'DELAY'}}}},
    });
    expect(cases.map(({status, examples}) => [status, JSON.parse(examples[0].text), examples[0].generated]))
      .toEqual([['200', {orderNo: '10001'}, true], ['202', {type: 'DELAY'}, false]]);
  });
  test('reference omits bodyless, invalid, and non-success examples', () => {
    expect(referenceResponses({
      '200': {description: 'Completed'},
      '202': {description: 'Incomplete', content: {'application/json': {schema: {
        type: 'object', required: ['undeclared'], properties: {id: {type: 'string'}},
      }}}},
      '429': {description: 'Rate limited', content: {'text/plain': {example: 'Rate limited'}}},
    })).toEqual([]);
  });
  test('body table handles nested fields and uses the full renderer for unsupported definitions', () => {
    const body = (property: SchemaObject) => ({content: {'application/json': {schema: {
      type: 'object' as const, properties: {name: property},
    }}}});
    expect(requestBodyLayout(body({type: 'string', enum: ['active']}))?.schema.properties?.name?.enum).toEqual(['active']);
    expect(requestBodyLayout(body({type: 'object', properties: {key: {type: 'string'}}}))).toBeDefined();
    expect(requestBodyLayout(body({oneOf: [{type: 'number'}, {type: 'string'}]}))).toBeUndefined();
  });
  test('multipart samples serialize the request object as a JSON part', () => {
    const api: Parameters<typeof sampleDefaults>[0] = {
      method: 'post',
      path: '/example',
      info: {title: 'Example API', version: '1'},
      responses: {'200': {description: 'OK'}},
      jsonRequestBodyExample: '',
      requestBody: {content: {'multipart/form-data': {schema: {
        type: 'object', properties: {
          request: {type: 'object', properties: {name: {type: 'string', example: 'Example'}}},
        },
      }}}},
    };
    const defaults = sampleDefaults(api, 'multipart/form-data', {});
    expect(defaults.form).toEqual([{
      key: 'request', value: '{"name":"Example"}', contentType: 'application/json',
    }]);
    const samples = multipartSamples(api, defaults.form!);
    expect(samples.curl).toContain("--form 'request=");
    expect(samples.curl).toContain(';type=application/json');
    expect(samples.python).toContain('"request": (None, ');
    expect(samples.python).toContain('"application/json"),');
    expect(samples.javascript).toContain('form.append("request", new Blob(');
    expect(samples.javascript).toContain('{type: "application/json"}');
    for (const sample of Object.values(samples)) {
      expect(sample).toContain(api.path);
      expect(sample).not.toContain('Content-Type');
    }
  });
  test('request variants retain nested schema paths without changing source metadata', () => {
    const choice = {discriminator: {propertyName: 'mode'}, oneOf: [
      {type: 'object' as const, properties: {mode: {type: 'string' as const, const: 'market'}}},
      {type: 'object' as const, properties: {mode: {type: 'string' as const, enum: ['quoted']}}},
    ]};
    const source = {type: 'object' as const, properties: {orders: {type: 'array' as const, items: choice}}};
    const rendered = requestSchemaForSamples(source);
    const variants = (rendered.properties!.orders.items as SchemaObject).oneOf!;
    expect(variants.map(branch => branch.title)).toEqual(['market', 'quoted']);
    expect(rendered.properties!.orders.items).not.toHaveProperty('discriminator');
    expect(source.properties.orders.items.discriminator).toEqual({propertyName: 'mode'});
  });
});
