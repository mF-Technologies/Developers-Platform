import {sampleFromSchema} from 'docusaurus-plugin-openapi-docs/lib/openapi/createSchemaExample';
import {resolveSchemaWithSelections} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/Body/resolveSchemaWithSelections';
import type {ApiItem} from 'docusaurus-plugin-openapi-docs/src/types';

// Illustrative requests with only the fields needed for each operation.
function fxServerExample(path: string, priceMode: unknown) {
  const trade = {contractCode: 'EURUSD', amount: 1000, buyOrSell: true};
  const orderNo = '<ORDER_NO>';
  const positionOrderNo = '<POSITION_ORDER_NO>';
  const price = 1.08;
  const quote = {price, priceTag: `<CURRENT_QUOTE_TAG>;${price}`};

  switch (path) {
    case '/addOrder':
      return {clientOrderId: 123457, ...trade, price: 1.075, close: false, limitOrStop: true, goodTill: 2};
    case '/editOrder':
      return {orderNo, price: 1.074};
    case '/cancelOrder':
      return {orderNo, comment: 'Cancel working order'};
    case '/editDealOcoPair':
      return {orderNo: positionOrderNo, takeProfitPrice: 1.09, takeProfitGoodTill: 2};
    case '/addDeal': {
      const deal = {clientOrderId: 123456, ...trade};
      if (priceMode === 1) return {priceMode, ...deal};
      if (priceMode === 2) return {priceMode, ...deal, ...quote};
      break;
    }
    case '/liquidate': {
      const position = {orderNo: positionOrderNo, amount: 1000};
      if (priceMode === 1) return {priceMode, ...position};
      if (priceMode === 2) return {priceMode, ...position, ...quote};
      break;
    }
  }
  return undefined;
}

export function sampleDefaults(item: ApiItem, contentType: string | undefined,
  selections: Record<string, number>) {
  const media = contentType ? item.requestBody?.content?.[contentType] : undefined;
  const schema = resolveSchemaWithSelections(media?.schema, selections);
  const priceMode = schema?.properties?.priceMode?.const;
  const fallback = schema && contentType === 'application/json' && item.method === 'post' &&
    item.info.title === 'FxServer Trader API' ? fxServerExample(item.path, priceMode) : undefined;
  const authored = fallback && [
    media?.example,
    ...Object.values(media?.examples ?? {}).map(({value}) => value),
    schema?.example,
    ...schema?.examples ?? [],
    media?.schema?.example,
    ...media?.schema?.examples ?? [],
  ].find(value => value !== undefined && (priceMode === undefined || value?.priceMode === priceMode));
  const example = fallback
    ? authored === undefined ? fallback : authored
    : schema ? sampleFromSchema(schema, {type: 'request'}) : item.jsonRequestBodyExample;
  const form = contentType === 'multipart/form-data' && example &&
    typeof example === 'object' && !Array.isArray(example)
    ? Object.entries(example).map(([key, value]) => {
      const jsonPart = value !== null && typeof value === 'object';
      return {
        key,
        value: jsonPart ? JSON.stringify(value) : String(value),
        contentType: media?.encoding?.[key]?.contentType?.split(',')[0].trim()
          || (jsonPart ? 'application/json' : undefined),
      };
    })
    : undefined;
  return {
    server: item.servers?.[0],
    body: contentType && (contentType.includes('application/json') || contentType.endsWith('+json'))
      && example !== undefined ? JSON.stringify(example, null, 2) : undefined,
    form,
  };
}
