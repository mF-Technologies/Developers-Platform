const guides = {
  first: ['getting-started/first-request', 'First API request', '首次 API 請求', '首次 API 请求'],
  trade: ['getting-started/first-trade', 'First demo trade', '首次模擬交易', '首次模拟交易'],
  prices: ['getting-started/get-prices', 'Get live prices', '取得即時報價', '获取实时报价'],
  contract: ['business-logic/02-contract-overview', 'Contract size and trade amounts', '合約大小及交易數量', '合约大小及交易数量'],
  price: ['business-logic/03-price-concept', 'Price concepts', '價格概念', '价格概念'],
  rest: ['fx-server/general-rest-api-information', 'REST API essentials', 'REST API 基礎', 'REST API 基础'],
  chart: ['realtime-chart-server/overview', 'Chart codes and periods', '圖表代碼及週期', '图表代码及周期'],
} as const;

type Help = {
  related: string[];
  guides: (keyof typeof guides)[];
};

// Use generated doc IDs so links can be resolved against the filtered navigation.
const help: Record<string, Help> = {
  'fxserver/add-a-new-order': {
    related: ['fxserver/add-a-deal', 'fxserver/edit-an-existing-order', 'fxserver/cancel-an-order', 'webproxy/trader-get-order-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['contract', 'rest'],
  },
  'fxserver/edit-an-existing-order': {
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail', 'fxserver/cancel-an-order'],
    guides: ['contract', 'rest'],
  },
  'fxserver/cancel-an-order': {
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['rest'],
  },
  'fxserver/add-a-deal': {
    related: ['fxserver/add-a-new-order', 'webproxy/trader-get-position-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['trade', 'contract'],
  },
  'fxserver/edit-oco-pair-for-a-deal': {
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-position-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['rest', 'price'],
  },
  'fxserver/liquidate-a-position': {
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-liquidation-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['contract', 'rest'],
  },
  'fxserver/get-account-balance': {
    related: ['webproxy/trader-get-position-today', 'webproxy/get-account-information'],
    guides: ['first'],
  },
  'fxserver/get-position-detail': {
    related: ['webproxy/trader-get-position-today', 'fxserver/edit-oco-pair-for-a-deal', 'fxserver/liquidate-a-position'],
    guides: ['trade'],
  },
  'fxserver/get-position-order-update-event-stream-sse': {
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-position-today', 'webproxy/trader-get-liquidation-today'],
    guides: ['trade', 'rest'],
  },
  'fxserver/get-chart-instrument-code-to-name-mapping': {
    related: ['chart/get-chart-bars-by-end-time-and-bar-number', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'webproxy/get-account-information': {
    related: ['fxserver/get-account-balance', 'webproxy/get-statement-summary'],
    guides: ['first'],
  },
  'webproxy/get-contract-setting': {
    related: ['webproxy/trader-get-contract-setting', 'webproxy/get-contract-setting-trading-hour', 'fxserver/add-a-new-order'],
    guides: ['first', 'contract'],
  },
  'webproxy/get-executed-order': {
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail'],
    guides: ['rest'],
  },
  'webproxy/get-liquidation': {
    related: ['webproxy/trader-get-liquidation-today', 'webproxy/trader-get-liquidation-detail'],
    guides: ['rest'],
  },
  'webproxy/get-open-position': {
    related: ['webproxy/trader-get-position-today', 'fxserver/get-position-detail'],
    guides: ['contract'],
  },
  'webproxy/get-cash-movement': {
    related: ['webproxy/get-statement-summary', 'fxserver/get-account-balance'],
    guides: ['first'],
  },
  'webproxy/get-last-consecutive-trade': {
    related: ['webproxy/get-executed-order', 'webproxy/get-statement-summary'],
    guides: ['rest'],
  },
  'webproxy/get-statement-summary': {
    related: ['webproxy/get-cash-movement', 'webproxy/get-executed-order', 'webproxy/get-liquidation'],
    guides: ['first'],
  },
  'webproxy/get-contract-setting-trading-hour': {
    related: ['webproxy/get-contract-setting', 'webproxy/trader-get-contract-setting'],
    guides: ['contract'],
  },
  'webproxy/exchange-token': {
    related: ['webproxy/get-contract-setting', 'webproxy/get-trade-config'],
    guides: ['first', 'rest'],
  },
  'webproxy/get-trade-config': {
    related: ['webproxy/exchange-token', 'webproxy/get-contract-setting'],
    guides: ['first', 'prices'],
  },
  'webproxy/trader-get-contract-setting': {
    related: ['webproxy/get-contract-setting', 'webproxy/get-contract-setting-trading-hour'],
    guides: ['contract'],
  },
  'webproxy/trader-get-position-today': {
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-liquidation-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['trade'],
  },
  'webproxy/trader-get-order-today': {
    related: ['webproxy/trader-get-order-detail', 'fxserver/edit-an-existing-order', 'fxserver/cancel-an-order'],
    guides: ['rest'],
  },
  'webproxy/trader-get-order-detail': {
    related: ['webproxy/trader-get-order-today', 'webproxy/get-executed-order'],
    guides: ['rest'],
  },
  'webproxy/trader-get-liquidation-today': {
    related: ['webproxy/trader-get-liquidation-detail', 'webproxy/trader-get-position-today'],
    guides: ['trade'],
  },
  'webproxy/trader-get-liquidation-detail': {
    related: ['webproxy/trader-get-liquidation-today', 'webproxy/get-liquidation'],
    guides: ['trade'],
  },
  'chart/get-instrument-live-statistics': {
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-instrument-open-price', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'chart/get-instrument-names': {
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-chart-bars-by-end-time-and-bar-number'],
    guides: ['chart'],
  },
  'chart/get-instrument-open-price': {
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-instrument-live-statistics'],
    guides: ['chart', 'price'],
  },
  'chart/get-chart-bars-by-end-time-and-bar-number': {
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'chart/get-last-bar': {
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-chart-bars-by-end-time-and-bar-number'],
    guides: ['chart'],
  },
};

const languages = {
  en: [0, 'Related APIs', 'Related guides'],
  'zh-Hant': [1, '相關 API', '相關指南'],
  'zh-Hans': [2, '相关 API', '相关指南'],
} as const;

export function apiGuidance(id: string, locale: keyof typeof languages,
  published: ReadonlyMap<string, string>) {
  const entry = help[id];
  if (!entry) return '';
  const [index, apiHeading, guideHeading] = languages[locale];
  const links = entry.related.flatMap(target => {
    const title = published.get(target);
    if (!title) return [];
    return [`- [${title}](../${target}.api.mdx)`];
  });
  const reading = entry.guides.map(key => {
    const [file, ...titles] = guides[key];
    return `- [${titles[index]}](../../${file}.md)`;
  });
  return [
    ...(links.length ? [`## ${apiHeading} {/*#related-apis*/}`, links.join('\n')] : []),
    `## ${guideHeading} {/*#related-guides*/}`, reading.join('\n'),
  ].join('\n\n');
}
