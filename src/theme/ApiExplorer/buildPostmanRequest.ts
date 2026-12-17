import buildPostmanRequest from '@theme-original/ApiExplorer/buildPostmanRequest';
import type UpstreamRequest from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/buildPostmanRequest';

export default function apiRequest(...[request, options]: Parameters<typeof UpstreamRequest>) {
  // Missing servers must not make a sample point at the documentation website.
  return buildPostmanRequest(request, {
    ...options,
    // The Postman path serializer expects strings, including numeric examples.
    pathParams: options.pathParams.map(parameter =>
      parameter.value != null && !Array.isArray(parameter.value)
        ? {...parameter, value: String(parameter.value)}
        : parameter),
    queryParams: options.queryParams.map(parameter =>
      parameter.required && parameter.value == null && !parameter.allowEmptyValue
        ? {...parameter, value: `{{${parameter.name}}}`}
        : parameter),
    server: options.server ?? {url: 'https://api.example.com'},
  });
}
