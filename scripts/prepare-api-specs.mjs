import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import yaml from 'js-yaml';
import {apis, publicOperationTags} from '../openapi.config.ts';

const site = new URL('../', import.meta.url);
const output = new URL('generated/openapi/', site);
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];
mkdirSync(new URL('generated/api/', site), {recursive: true});
mkdirSync(output, {recursive: true});

for (const {spec, serverUrl} of apis) {
  const source = yaml.load(readFileSync(new URL(`openapi/${spec}`, site), 'utf8'));
  if (!source?.openapi || !source.paths) {
    throw new Error(`Expected an OpenAPI document in openapi/${spec}`);
  }

  const usedSecuritySchemes = new Set((source.security ?? []).flatMap(Object.keys));
  for (const [endpoint, pathItem] of Object.entries(source.paths)) {
    for (const method of methods) {
      const operation = pathItem[method];
      if (!operation) continue;
      if (!operation.tags?.some(tag => publicOperationTags.has(tag))) {
        delete pathItem[method];
        continue;
      }

      for (const requirement of operation.security ?? []) {
        for (const name of Object.keys(requirement)) usedSecuritySchemes.add(name);
      }
    }

    if (!methods.some(method => pathItem[method])) delete source.paths[endpoint];
  }

  const securitySchemes = source.components?.securitySchemes;
  if (securitySchemes) {
    for (const name of Object.keys(securitySchemes)) {
      if (!usedSecuritySchemes.has(name)) delete securitySchemes[name];
    }
  }

  const reference = {...source, servers: [{url: serverUrl, description: 'Prod Demo'}]};
  writeFileSync(new URL(spec, output), yaml.dump(reference, {lineWidth: -1}));
}
