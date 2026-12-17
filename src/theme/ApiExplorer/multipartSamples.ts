import type {ApiItem} from 'docusaurus-plugin-openapi-docs/src/types';
import type {sampleDefaults} from './sampleDefaults';

function shellQuote(value: string) {
  return "'" + value.replaceAll("'", "'\\''") + "'";
}

export function multipartSamples(item: ApiItem, parts: NonNullable<ReturnType<typeof sampleDefaults>['form']>) {
  const server = item.servers?.[0]?.url ?? 'https://api.example.com';
  const url = server.replace(/\/$/, '') + item.path;
  const method = item.method.toUpperCase();
  const headers = {
    ...(item.security?.some(requirement => Object.keys(requirement).some(key =>
      item.securitySchemes?.[key]?.type === 'http' && item.securitySchemes?.[key]?.scheme === 'bearer',
    )) && {Authorization: 'Bearer <TOKEN>'}),
    Accept: 'application/json',
  };
  const quote = JSON.stringify;

  // Form encoders supply the request boundary; object parts carry their own media type.
  const curl = [
    `curl -X ${method} ${shellQuote(url)}`,
    ...Object.entries(headers).map(([key, value]) => `  -H ${shellQuote(`${key}: ${value}`)}`),
    ...parts.map(({key, value, contentType}) => {
      const type = contentType ? `;type=${contentType}` : '';
      return `  --form ${shellQuote(`${key}=${quote(value)}${type}`)}`;
    }),
  ].join(' \\' + '\n');
  const python = [
    'import requests', '',
    'files = {',
    ...parts.map(({key, value, contentType}) =>
      `    ${quote(key)}: (None, ${quote(value)}${contentType ? `, ${quote(contentType)}` : ''}),`),
    '}', '',
    `response = requests.request(${quote(method)}, ${quote(url)},`,
    `                            headers=${quote(headers)}, files=files)`,
    'print(response.text)',
  ].join('\n');
  const javascript = [
    'const form = new FormData();',
    ...parts.map(({key, value, contentType}) => {
      const part = contentType ? `new Blob([${quote(value)}], {type: ${quote(contentType)}})` : quote(value);
      return `form.append(${quote(key)}, ${part});`;
    }),
    '',
    `const response = await fetch(${quote(url)}, {`,
    `  method: ${quote(method)},`,
    `  headers: ${quote(headers)},`,
    '  body: form,',
    '});',
    'console.log(await response.text());',
  ].join('\n');

  return {curl, python, javascript};
}
