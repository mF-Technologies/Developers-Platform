import {mkdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import $RefParser from '@apidevtools/json-schema-ref-parser';
import yaml from 'js-yaml';
import {apis, publicOperationTags} from '../openapi.config.ts';

const site = new URL('../', import.meta.url);
const output = new URL('generated/openapi/', site);
const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace'];

export async function prepareSpec(directory, {spec, serverUrl}) {
  const entry = new URL(spec, directory);
  const source = yaml.load(readFileSync(entry, 'utf8'));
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

  // Bundle after filtering so shared schemas never point into a removed operation.
  const root = realpathSync(fileURLToPath(directory)) + sep;
  source.servers = [{url: serverUrl, description: 'Prod Demo'}];
  return $RefParser.bundle(decodeURI(entry.href), source, {
    resolve: {
      http: false,
      file: {
        async read({url}) {
          const file = new URL(url);
          if (file.host) throw new Error('Only local OpenAPI references are supported');
          const target = realpathSync(fileURLToPath(file));
          if (!target.startsWith(root) || !/\.ya?ml$/i.test(target)) {
            throw new Error('Expected a YAML reference inside openapi/');
          }
          return readFileSync(target);
        },
      },
    },
  });
}

if (import.meta.main) {
  mkdirSync(new URL('generated/api/', site), {recursive: true});
  mkdirSync(output, {recursive: true});
  for (const api of apis) {
    const reference = await prepareSpec(new URL('openapi/', site), api);
    writeFileSync(new URL(api.spec, output), yaml.dump(reference, {lineWidth: -1}));
  }
}
