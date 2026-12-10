export type ApiDefinition = {
  id: string;
  label: string;
  spec: string;
  intro: string;
  serverUrl: string;
};

const prodDemo = 'https://algomfv22.mfplatform.net';

export const publicOperationTags = new Set([
  'Authentication',
  'Configuration',
  'Account',
  'Trading',
  'Orders',
  'Positions',
  'Trade History',
  'Account Updates',
  'Chart Data',
]);

export const apis: ApiDefinition[] = [
  {id: 'fxserver-trader', label: 'FxServer Trader', spec: 'fxserver-trader.yaml', intro: 'fxserver-trader-api',
    serverUrl: `${prodDemo}/fapi`},
  {id: 'webproxy', label: 'WebProxy', spec: 'webproxy.yml', intro: 'web-proxy', serverUrl: `${prodDemo}/wp`},
  {id: 'realtime-chart-server', label: 'Realtime Chart Server', spec: 'realtime-chart-server.yml',
    intro: 'chart-server', serverUrl: `${prodDemo}/capi`},
];
