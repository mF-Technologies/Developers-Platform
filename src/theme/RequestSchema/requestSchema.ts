import type {MediaTypeObject, SchemaObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';

const fieldKeys = ['type', 'description', 'title', 'nullable', 'example', 'examples', 'default'];
const objectKeys = new Set([...fieldKeys, 'properties', 'required']);
const scalarKeys = new Set([...fieldKeys, 'format', 'minimum', 'maximum', 'exclusiveMinimum',
  'maxLength', 'enum', 'const']);
const arrayKeys = new Set([...fieldKeys, 'items']);
const arrayItemKeys = new Set(['type', 'enum']);
const unionKeys = new Set(['title', 'description', 'oneOf', 'discriminator']);
const scalarTypes = new Set(['string', 'number', 'integer', 'boolean']);

function hasOnlyKeys(schema: SchemaObject, keys: Set<string>) {
  return Object.keys(schema).every(key => keys.has(key));
}

function tableField(schema: SchemaObject): boolean {
  if (schema.type === 'object') return tableObject(schema);
  if (schema.type === 'array') {
    const item = schema.items;
    return hasOnlyKeys(schema, arrayKeys) && !!item &&
      (tableObject(item) || (!!item.type && scalarTypes.has(item.type) && hasOnlyKeys(item, arrayItemKeys)));
  }
  return !!schema.type && scalarTypes.has(schema.type) && hasOnlyKeys(schema, scalarKeys) &&
    (schema.exclusiveMinimum === undefined || typeof schema.exclusiveMinimum === 'number');
}

function tableObject(schema: SchemaObject): boolean {
  return schema.type === 'object' && hasOnlyKeys(schema, objectKeys) &&
    !!schema.properties && Object.keys(schema.properties).length > 0 &&
    Object.values(schema.properties).every(tableField);
}

export function requestBodyLayout(body?: {content?: Record<string, MediaTypeObject>}) {
  const entries = Object.entries(body?.content ?? {});
  if (entries.length !== 1) return undefined;
  const [contentType, media] = entries[0];
  if (!['application/json', 'multipart/form-data'].includes(contentType)) return undefined;
  const schema = media?.schema;
  if (!schema || media.example !== undefined || media.examples) return undefined;
  if (tableObject(schema)) return {contentType, schema};

  if (schema.discriminator?.propertyName !== 'priceMode' || !hasOnlyKeys(schema, unionKeys) ||
      schema.oneOf?.length !== 2 || !schema.oneOf.every(tableObject)) return undefined;
  const modes = schema.oneOf.map(branch => branch.properties?.priceMode?.const);
  if (modes[0] !== 1 || modes[1] !== 2) return undefined;
  return {contentType, schema, variants: schema.oneOf};
}

// Upstream discriminator tabs do not dispatch sample selections; ordinary
// oneOf/anyOf tabs do. Adapt only the rendered request schema, not the spec.
export function requestSchemaForSamples(schema: SchemaObject): SchemaObject {
  const result = {...schema};
  const propertyName = schema.discriminator?.propertyName;
  for (const key of ['oneOf', 'anyOf', 'allOf'] as const) {
    if (!schema[key]) continue;
    result[key] = schema[key].map(branch => {
      const adapted = requestSchemaForSamples(branch);
      if (propertyName && key !== 'allOf') {
        const property = branch.properties?.[propertyName];
        const value = property?.const ?? (property?.enum?.length === 1 ? property.enum[0] : undefined);
        if (value !== undefined) adapted.title = String(value);
      }
      return adapted;
    });
  }
  if (schema.oneOf || schema.anyOf) delete result.discriminator;
  if (schema.properties) {
    result.properties = Object.fromEntries(Object.entries(schema.properties)
      .map(([name, property]) => [name, requestSchemaForSamples(property)]));
  }
  if (schema.items) {
    result.items = requestSchemaForSamples(schema.items);
  }
  return result;
}
