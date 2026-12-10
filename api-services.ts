import {createApiPageMD} from 'docusaurus-plugin-openapi-docs/lib/markdown';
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

export const openApiConfig = Object.fromEntries(apiServices.map(service => [service.id, {
  specPath: `static/${service.spec}`,
  outputDir: `docs/api/${service.id}`,
  hideSendButton: true,
  externalJsonProps: false,
  markdownGenerators: {
    createApiPageMD: (page: Parameters<typeof createApiPageMD>[0]) => {
      // The plugin serializes page.api after rendering the MDX.
      if (service.id === 'chart') addChartPathParameters(page.api);
      return createApiPageMD({
        ...page,
        api: {
          ...page.api,
          description: page.api.description?.trim() === page.title.trim() ? undefined : page.api.description,
        },
      });
    },
  },
  sidebarOptions: {groupPathsBy: 'tag'},
}]));
