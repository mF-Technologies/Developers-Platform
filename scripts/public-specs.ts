import {readFileSync} from 'node:fs';
import {resolve, basename} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {bundleFromString, loadConfig} from '@redocly/openapi-core';
import {parse, stringify} from 'yaml';
import {apiServices, apiRoots, specPath} from '../api-services';
import {LocalApiResolver} from './local-api-resolver';

export const locales = Object.keys(apiRoots) as (keyof typeof apiRoots)[];
const prefixes = {webproxy: 'wp', fxserver: 'fapi', chart: 'capi'};

// Only prose can differ. In particular, preserve keys inside properties and examples.
function contract(node: unknown, parent = ''): unknown {
  if (Array.isArray(node)) return node.map(item => contract(item));
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(Object.entries(node).flatMap(([key, value]) => {
    if (typeof value === 'string' && (key === 'description' || key === 'summary') && parent !== 'properties') return [];
    return [[key, ['example', 'examples', 'enum', 'default', 'const'].includes(key) ? value : contract(value, key)]];
  }));
}

export function checkTranslation(english: unknown, translated: unknown, name: string) {
  if (!isDeepStrictEqual(contract(english), contract(translated))) {
    throw new Error(`${name}: localized API contract differs from English`);
  }
}

// Normalize translated tags for the English allowlist, then restore them for downloads.
export async function publicSpecs(root: string, upstream?: string) {
  const config = await loadConfig({configPath: resolve(root, 'redocly.yaml')});
  const output = new Map<string, string>();
  for (const service of apiServices) {
    let english;
    for (const locale of locales) {
      const dest = specPath(service, locale);
      const file = upstream ? resolve(upstream, locale, basename(dest)) : resolve(root, dest);
      const spec = parse(readFileSync(file, 'utf8'));
      const tags: string[] = spec.tags.map((tag: {name: string}) => tag.name);
      const canonical: string[] = locale === 'en' ? tags : english.tags.map((tag: {name: string}) => tag.name);
      if (new Set(tags).size !== tags.length || tags.length !== canonical.length) {
        throw new Error(`${dest}: invalid API categories`);
      }
      function relabel(doc: typeof spec, from: string[], to: string[]) {
        for (const tag of doc.tags) tag.name = to[from.indexOf(tag.name)];
        for (const item of Object.values<any>(doc.paths)) {
          for (const op of Object.values<any>(item)) {
            if (!op.tags) continue;
            op.tags = op.tags.map((tag: string) => {
              const label = to[from.indexOf(tag)];
              if (!label) throw new Error(`${dest}: unexpected API tag ${tag}`);
              return label;
            });
          }
        }
      }
      relabel(spec, tags, canonical);
      const result = await bundleFromString({
        source: JSON.stringify(spec), absoluteRef: file, config,
        externalRefResolver: new LocalApiResolver(upstream ?? resolve(root, 'openapi')),
      });
      const errors = result.problems.filter(p => p.severity === 'error');
      if (errors.length) throw new Error(`${dest}: ${errors.map(p => p.message).join('; ')}`);
      const published = result.bundle.parsed as typeof spec;
      if (!published.openapi || !Object.keys(published.paths).length ||
          !isDeepStrictEqual(Object.keys(published.paths), Object.keys(spec.paths))) {
        throw new Error(`${dest}: expected only public API paths`);
      }
      for (const [path, item] of Object.entries<any>(published.paths)) {
        for (const [method, op] of Object.entries<any>(item)) {
          if (!/^(get|put|post|delete|options|head|patch|trace)$/.test(method)) continue;
          if (!op.operationId || !op.summary?.trim() || (service.id === 'chart' && method !== 'get')) {
            throw new Error(`${dest}: invalid public operation ${method} ${path}`);
          }
        }
      }
      if (locale === 'en') english = published;
      else checkTranslation(english, published, dest);
      relabel(published, canonical, tags);
      published.servers = [{url: 'https://algomfv22.mfplatform.net/' + prefixes[service.id],
        description: spec.servers[0].description}];
      output.set(dest, stringify(published, {lineWidth: 0}));
    }
  }
  return output;
}
