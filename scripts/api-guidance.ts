import type {ApiOperation} from './api-navigation';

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
  summary: [string, string, string];
  related: string[];
  guides: (keyof typeof guides)[];
};

// Use generated doc IDs so links can be resolved against the filtered navigation.
const help: Record<string, Help> = {
  'fxserver/add-a-new-order': {
    summary: [
      'Place a limit or stop order at a specified price. Set `amount` in contract units. The order waits for its price condition to be met.',
      '以指定價格掛限價單或止損掛單，等候價格符合條件。請以合約單位填寫 `amount`。',
      '以指定价格挂限价单或止损挂单，等待价格符合条件。请以合约单位填写 `amount`。',
    ],
    related: ['fxserver/add-a-deal', 'fxserver/edit-an-existing-order', 'fxserver/cancel-an-order', 'webproxy/trader-get-order-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['contract', 'rest'],
  },
  'fxserver/edit-an-existing-order': {
    summary: [
      'Check that the order is still working before changing its price or amount. Use the order number to identify it.',
      '修改價格或數量前，先確認掛單仍然有效，並用訂單編號指定掛單。',
      '修改价格或数量前，先确认挂单仍然有效，并用订单编号指定挂单。',
    ],
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail', 'fxserver/cancel-an-order'],
    guides: ['contract', 'rest'],
  },
  'fxserver/cancel-an-order': {
    summary: [
      'Cancel a working order. Check its latest status if it may have executed while the cancellation was in progress.',
      '取消待執行的掛單。若掛單可能在取消期間成交，請核對最新狀態。',
      '取消待执行的挂单。若挂单可能在取消期间成交，请核对最新状态。',
    ],
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['rest'],
  },
  'fxserver/add-a-deal': {
    summary: [
      'Submit a trade using market or quoted pricing. A `202` response means processing is still underway. Check account updates before taking further action.',
      '以市價或指定報價提交交易。`202` 表示仍在處理，請先核對帳戶更新再繼續。',
      '以市价或指定报价提交交易。`202` 表示仍在处理，请先核对账户更新再继续。',
    ],
    related: ['fxserver/add-a-new-order', 'webproxy/trader-get-position-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['trade', 'contract'],
  },
  'fxserver/edit-oco-pair-for-a-deal': {
    summary: [
      'Update the linked take-profit and stop-loss instructions for an existing position. Check the position reference first.',
      '先核對持倉編號，再修改該持倉互相關聯的止盈及止損指示。',
      '先核对持仓编号，再修改该持仓相互关联的止盈及止损指示。',
    ],
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-position-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['rest', 'price'],
  },
  'fxserver/liquidate-a-position': {
    summary: [
      'Close an existing position. Check the position reference and remaining amount before submitting.',
      '平倉前先核對持倉編號及剩餘數量。',
      '平仓前先核对持仓编号及剩余数量。',
    ],
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-liquidation-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['contract', 'rest'],
  },
  'fxserver/get-account-balance': {
    summary: [
      'Check your balance, equity and available margin before deciding how much to trade.',
      '查詢帳戶結餘、淨值及可用保證金，以評估交易數量。',
      '查询账户余额、净值及可用保证金，以评估交易数量。',
    ],
    related: ['webproxy/trader-get-position-today', 'webproxy/get-account-information'],
    guides: ['first'],
  },
  'fxserver/get-position-detail': {
    summary: [
      'Look up one position by reference. A new position may take a moment to appear after a trade.',
      '按編號查詢單一持倉。交易完成後，新持倉可能稍後才會顯示。',
      '按编号查询单个持仓。交易完成后，新持仓可能稍后才会显示。',
    ],
    related: ['webproxy/trader-get-position-today', 'fxserver/edit-oco-pair-for-a-deal', 'fxserver/liquidate-a-position'],
    guides: ['trade'],
  },
  'fxserver/get-position-order-update-event-stream-sse': {
    summary: [
      'Open this SSE stream before submitting a trade to receive position and order changes. Parse each event’s `data` as JSON.',
      '提交交易前開啟 SSE 串流，接收持倉及訂單變動。將每個事件的 `data` 解析為 JSON。',
      '提交交易前开启 SSE 事件流，接收持仓及订单变动。将每个事件的 `data` 解析为 JSON。',
    ],
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-position-today', 'webproxy/trader-get-liquidation-today'],
    guides: ['trade', 'rest'],
  },
  'fxserver/get-chart-instrument-code-to-name-mapping': {
    summary: [
      'Use the returned chart code as `instrument` when requesting bars or statistics.',
      '查詢 K 線或統計資料時，將取得的圖表代碼填入 `instrument`。',
      '查询 K 线或统计数据时，将获取的图表代码填入 `instrument`。',
    ],
    related: ['chart/get-chart-bars-by-end-time-and-bar-number', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'webproxy/get-account-information': {
    summary: [
      'Review account details alongside the balance and statements for that account.',
      '查閱帳戶資料，配合結餘及結單核對帳戶。',
      '查阅账户资料，配合余额及结单核对账户。',
    ],
    related: ['fxserver/get-account-balance', 'webproxy/get-statement-summary'],
    guides: ['first'],
  },
  'webproxy/get-contract-setting': {
    summary: [
      'Find the `market` code and contract size for each instrument before converting lots to `amount`.',
      '先查詢各合約的 `market` 代碼和合約大小，再將手數換算為 `amount`。',
      '先查询各合约的 `market` 代码和合约大小，再将手数换算为 `amount`。',
    ],
    related: ['webproxy/trader-get-contract-setting', 'webproxy/get-contract-setting-trading-hour', 'fxserver/add-a-new-order'],
    guides: ['first', 'contract'],
  },
  'webproxy/get-executed-order': {
    summary: [
      'Review filled orders for a reporting period. For orders still working today, use the daily order list.',
      '查看報告期間已成交的訂單。查詢今日待執行的掛單請使用今日訂單列表。',
      '查看报告期间已成交的订单。查询今日待执行的挂单请使用今日订单列表。',
    ],
    related: ['webproxy/trader-get-order-today', 'webproxy/trader-get-order-detail'],
    guides: ['rest'],
  },
  'webproxy/get-liquidation': {
    summary: [
      'Review closed trades for the reporting period when reconciling your statement.',
      '核對結單時，查看報告期間的平倉紀錄。',
      '核对结单时，查看报告期间的平仓记录。',
    ],
    related: ['webproxy/trader-get-liquidation-today', 'webproxy/trader-get-liquidation-detail'],
    guides: ['rest'],
  },
  'webproxy/get-open-position': {
    summary: [
      'Review the open positions section of an account report. For a single position, use its reference to request details.',
      '查看帳戶報告的未平倉部分。查詢單一持倉詳情時請使用持倉編號。',
      '查看账户报告的未平仓部分。查询单个持仓详情时请使用持仓编号。',
    ],
    related: ['webproxy/trader-get-position-today', 'fxserver/get-position-detail'],
    guides: ['contract'],
  },
  'webproxy/get-cash-movement': {
    summary: [
      'Review cash movements when investigating a change in account balance.',
      '帳戶結餘有變時，查閱資金往來紀錄。',
      '账户余额有变化时，查阅资金往来记录。',
    ],
    related: ['webproxy/get-statement-summary', 'fxserver/get-account-balance'],
    guides: ['first'],
  },
  'webproxy/get-last-consecutive-trade': {
    summary: [
      'Check whether a consecutive trade record is available before reading its details.',
      '讀取最近一次連續交易的詳情前，先確認有相關紀錄。',
      '读取最近一次连续交易的详情前，先确认有相关记录。',
    ],
    related: ['webproxy/get-executed-order', 'webproxy/get-statement-summary'],
    guides: ['rest'],
  },
  'webproxy/get-statement-summary': {
    summary: [
      'Start with the statement totals, then check cash movements and individual trades for the same period.',
      '先查看結單總額，再核對同期的資金往來和個別交易。',
      '先查看结单总额，再核对同期的资金往来和单笔交易。',
    ],
    related: ['webproxy/get-cash-movement', 'webproxy/get-executed-order', 'webproxy/get-liquidation'],
    guides: ['first'],
  },
  'webproxy/get-contract-setting-trading-hour': {
    summary: [
      'Check a contract’s trading hours before scheduling orders for that instrument.',
      '安排下單時間前，先查詢該合約的交易時段。',
      '安排下单时间前，先查询该合约的交易时段。',
    ],
    related: ['webproxy/get-contract-setting', 'webproxy/trader-get-contract-setting'],
    guides: ['contract'],
  },
  'webproxy/exchange-token': {
    summary: [
      'Exchange an API key for a short-lived access token. Use the token as the bearer credential for authenticated requests.',
      '用 API Key 換取短期 Access Token，然後在需要身份驗證的請求中以 Bearer 格式傳送 Access Token。',
      '用 API Key 换取短期 Access Token，然后在需要身份验证的请求中以 Bearer 格式传入 Access Token。',
    ],
    related: ['webproxy/get-contract-setting', 'webproxy/get-trade-config'],
    guides: ['first', 'rest'],
  },
  'webproxy/get-trade-config': {
    summary: [
      'Retrieve the trading configuration for the authenticated account when setting up a client.',
      '設定用戶端時，取得已驗證帳戶的交易設定。',
      '设置客户端时，获取已验证账户的交易配置。',
    ],
    related: ['webproxy/exchange-token', 'webproxy/get-contract-setting'],
    guides: ['first', 'prices'],
  },
  'webproxy/trader-get-contract-setting': {
    summary: [
      'If you already know the contract code, pass it in `contract` to request settings for that instrument only.',
      '已知合約代碼時，將代碼填入 `contract`，即可單獨查詢該合約的設定。',
      '已知合约代码时，将代码填入 `contract`，即可单独查询该合约的设置。',
    ],
    related: ['webproxy/get-contract-setting', 'webproxy/get-contract-setting-trading-hour'],
    guides: ['contract'],
  },
  'webproxy/trader-get-position-today': {
    summary: [
      'Check which positions remain open after a trade. Look up closed trades in today’s liquidations.',
      '交易後確認尚未平倉的持倉。已平倉的交易可在今日平倉紀錄查閱。',
      '交易后确认尚未平仓的持仓。已平仓的交易可在今日平仓记录查阅。',
    ],
    related: ['fxserver/get-position-detail', 'webproxy/trader-get-liquidation-today', 'fxserver/get-position-order-update-event-stream-sse'],
    guides: ['trade'],
  },
  'webproxy/trader-get-order-today': {
    summary: [
      'Find the order number and check whether the order is still working before modifying or cancelling it.',
      '修改或取消掛單前，先找出訂單編號並確認掛單仍然有效。',
      '修改或取消挂单前，先找出订单编号并确认挂单仍然有效。',
    ],
    related: ['webproxy/trader-get-order-detail', 'fxserver/edit-an-existing-order', 'fxserver/cancel-an-order'],
    guides: ['rest'],
  },
  'webproxy/trader-get-order-detail': {
    summary: [
      'Use the reference and order type from today’s list to inspect a single order.',
      '使用今日訂單列表的編號及訂單類型，查詢單一訂單。',
      '使用今日订单列表的编号及订单类型，查询单个订单。',
    ],
    related: ['webproxy/trader-get-order-today', 'webproxy/get-executed-order'],
    guides: ['rest'],
  },
  'webproxy/trader-get-liquidation-today': {
    summary: [
      'After closing a position, find the reference for the closing trade here.',
      '平倉後，在此查找該筆平倉交易的編號。',
      '平仓后，在此查找该笔平仓交易的编号。',
    ],
    related: ['webproxy/trader-get-liquidation-detail', 'webproxy/trader-get-position-today'],
    guides: ['trade'],
  },
  'webproxy/trader-get-liquidation-detail': {
    summary: [
      'Use a reference from today’s liquidations to inspect one closing trade.',
      '使用今日平倉紀錄中的編號查詢單筆平倉交易。',
      '使用今日平仓记录中的编号查询单笔平仓交易。',
    ],
    related: ['webproxy/trader-get-liquidation-today', 'webproxy/get-liquidation'],
    guides: ['trade'],
  },
  'chart/get-instrument-live-statistics': {
    summary: [
      'Request live statistics for one instrument using its chart code.',
      '使用圖表代碼查詢單一商品的即時統計資料。',
      '使用图表代码查询单个商品的实时统计数据。',
    ],
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-instrument-open-price', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'chart/get-instrument-names': {
    summary: [
      'Look up the instrument code to use in chart requests when you have a platform contract ID.',
      '已知平台合約 ID 時，查找圖表請求所需的商品代碼。',
      '已知平台合约 ID 时，查找图表请求所需的商品代码。',
    ],
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-chart-bars-by-end-time-and-bar-number'],
    guides: ['chart'],
  },
  'chart/get-instrument-open-price': {
    summary: [
      'Retrieve an instrument’s opening price for comparison with the latest price.',
      '查詢商品開市價，與最新價格比較。',
      '查询商品开盘价，与最新价格比较。',
    ],
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-instrument-live-statistics'],
    guides: ['chart', 'price'],
  },
  'chart/get-chart-bars-by-end-time-and-bar-number': {
    summary: [
      'Load a series of historical bars ending at the selected time. Choose the interval with `periodType` and the count with `barNumber`.',
      '載入截至指定時間的歷史 K 線。用 `periodType` 選擇週期，`barNumber` 指定數量。',
      '加载截至指定时间的历史 K 线。用 `periodType` 选择周期，`barNumber` 指定数量。',
    ],
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-last-bar'],
    guides: ['chart'],
  },
  'chart/get-last-bar': {
    summary: [
      'Use this for the most recent bar at a chosen interval. Request historical bars to load a full series.',
      '查看指定週期的最新一根 K 線。如需完整序列，請查詢歷史 K 線。',
      '查看指定周期的最新一根 K 线。如需完整序列，请查询历史 K 线。',
    ],
    related: ['fxserver/get-chart-instrument-code-to-name-mapping', 'chart/get-chart-bars-by-end-time-and-bar-number'],
    guides: ['chart'],
  },
};

const languages = {
  en: [0, 'Related APIs', 'Related guides'],
  'zh-Hant': [1, '相關 API', '相關指南'],
  'zh-Hans': [2, '相关 API', '相关指南'],
} as const;

export function addGuidance(contents: string, id: string, locale: keyof typeof languages,
  published: ReadonlyMap<string, ApiOperation>) {
  const entry = help[id];
  if (!entry) return contents;
  const [index, apiHeading, guideHeading] = languages[locale];
  const marker = '</MethodEndpoint>';
  if (!contents.includes(marker)) throw new Error(`${id}: missing endpoint heading`);
  const page = contents.replace(marker, () => `${marker}\n\n${entry.summary[index]}`);
  const links = entry.related.flatMap(target => {
    const operation = published.get(target);
    if (!operation) return [];
    return [`- [${operation.title}](../${target}.api.mdx)`];
  });
  const reading = entry.guides.map(key => {
    const [file, ...titles] = guides[key];
    return `- [${titles[index]}](../../${file}.md)`;
  });
  return [
    page.trimEnd(),
    ...(links.length ? [`## ${apiHeading} {/*#related-apis*/}`, links.join('\n')] : []),
    `## ${guideHeading} {/*#related-guides*/}`, reading.join('\n'),
  ].join('\n\n') + '\n';
}
