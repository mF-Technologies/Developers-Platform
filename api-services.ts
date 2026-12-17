import {readFileSync} from 'node:fs';
import {apiGuidance} from './scripts/api-guidance';
import type {APIOptions} from 'docusaurus-plugin-openapi-docs/src/types';
import {createApiPageMD, createInfoPageMD} from 'docusaurus-plugin-openapi-docs/lib/markdown';
import type {ParameterObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';

// These examples follow the Chart Server guide and supplement the generated pages.
const chartPathParameters: Record<string, ParameterObject> = {
  instrument: {name: 'instrument', in: 'path', required: true,
    description: 'Chart instrument code returned by GET /chartCode, such as EURUSDUSD.',
    schema: {type: 'string', example: 'EURUSDUSD'}},
  periodType: {name: 'periodType', in: 'path', required: true,
    description: 'Numeric chart period. For example, 6 selects five-minute bars.',
    schema: {type: 'integer', example: 6}},
  barNumber: {name: 'barNumber', in: 'path', required: true,
    description: 'Number of bars to return. Request no more than 1,000 at a time.',
    schema: {type: 'integer', example: 200}},
};

function addChartPathParameters(api: Parameters<typeof createApiPageMD>[0]['api']) {
  const parameters: ParameterObject[] = api.parameters ?? [];
  const missing = Array.from(api.path.matchAll(/\{([^}]+)\}/g), ([, name]) => name)
    .filter(name => Object.hasOwn(chartPathParameters, name) &&
      !parameters.some(parameter => parameter.in === 'path' && parameter.name === name));
  if (missing.length) api.parameters = [...parameters, ...missing.map(name => chartPathParameters[name])];
}

export const apiServices = [
  {id: 'fxserver', label: 'FxServer Trader API', spec: 'openapi/fxserver-trader.yaml',
    overview: 'fx-server/openapi-trader', legacy: 'fxserver-trader', legacyIntro: 'fxserver-trader-api',
    specId: 'fxserver-trader-openapi'},
  {id: 'webproxy', label: 'WebProxy API', spec: 'openapi/webproxy.yml',
    overview: 'web-proxy/openapi', legacy: 'webproxy', legacyIntro: 'web-proxy',
    specId: 'webproxy-openapi'},
  {id: 'chart', label: 'Realtime Chart Server API', spec: 'openapi/realtime-chart-server.yml',
    overview: 'realtime-chart-server/openapi', legacy: 'realtime-chart-server', legacyIntro: 'chart-server',
    specId: 'realtime-chart-server-openapi'},
] as const;

// Local search ranks page keywords ahead of matches in the guide text.
const orderKeywords: Record<string, string[]> = {
  'add-a-new-order': ['submit order', 'place order', 'pending order', '掛單', '挂单', '下單', '下单'],
  'add-a-deal': ['market order', 'market deal', '市價單', '市价单', '開倉', '开仓'],
  'edit-an-existing-order': ['modify order', 'replace order', '改單', '改单', '修改掛單', '修改挂单'],
  'liquidate-a-position': ['close position', '平倉', '平仓'],
};


export const apiRoots = {
  en: 'docs/api',
  'zh-Hant': 'i18n/zh-Hant/docusaurus-plugin-content-docs/current/api',
  'zh-Hans': 'i18n/zh-Hans/docusaurus-plugin-content-docs/current/api',
} as const;

export type ApiLocale = keyof typeof apiRoots;

export function specPath(service: typeof apiServices[number], locale: ApiLocale) {
  return locale === 'en' ? service.spec : service.spec.replace('openapi/', `openapi/${locale}/`);
}

// The generation command builds this index before invoking Docusaurus.
function readPublicOperations(locale: ApiLocale) {
  const navigation = JSON.parse(readFileSync('src/generated/api-navigation.json', 'utf8'));
  const operations = new Map<string, string>();
  for (const service of apiServices) {
    for (const op of navigation[service.specId].operations) {
      operations.set(`${service.id}/${op.id}`, op.titles[locale]);
    }
  }
  return operations;
}

function serviceConfig(service: typeof apiServices[number], locale: keyof typeof apiRoots) {
  let published: ReturnType<typeof readPublicOperations> | undefined;
  return {
    specPath: `src/generated/${specPath(service, locale)}`,
    outputDir: `${apiRoots[locale]}/${service.id}`,
    template: 'scripts/api-page.mustache',
    hideSendButton: true,
    externalJsonProps: false,
    markdownGenerators: {
      createApiPageMD(page) {
        if (service.id === 'chart') addChartPathParameters(page.api);
        page.frontMatter.overview = service.overview;
        if (service.id === 'fxserver' && Object.hasOwn(orderKeywords, page.id)) {
          page.frontMatter.keywords = JSON.stringify(orderKeywords[page.id]);
        }
        published ??= readPublicOperations(locale);
        const related = apiGuidance(`${service.id}/${page.id}`, locale, published);
        const description = page.api.description?.trim() === page.title.trim() ? '' : page.api.description;
        const body = createApiPageMD({...page, api: {...page.api, description}});
        return [body.trimEnd(), related].filter(Boolean).join('\n\n');
      },
      createInfoPageMD(page) {
        page.frontMatter.overview = service.overview;
        return createInfoPageMD(page);
      },
    },
    sidebarOptions: {groupPathsBy: 'tag'},
  } satisfies APIOptions;
}

export const openApiConfig = Object.fromEntries(apiServices.flatMap(service =>
  (Object.keys(apiRoots) as (keyof typeof apiRoots)[]).map(locale => [
    locale === 'en' ? service.id : `${service.id}-${locale}`,
    serviceConfig(service, locale),
  ] as const),
));
