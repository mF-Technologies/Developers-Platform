import Ajv2020 from '@redocly/ajv/dist/2020.js';
import {sampleResponseFromSchema} from 'docusaurus-plugin-openapi-docs/lib/openapi/createResponseExample';
import type {MediaTypeObject, ResponsesObject, SchemaObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';

export interface ReferenceExample {
  contentType: string;
  label?: string;
  language: string;
  text: string;
  generated: boolean;
}

export interface ReferenceResponse {
  status: string;
  examples: ReferenceExample[];
}

const validator = new Ajv2020({strict: false, validateFormats: false});

export function isJsonContentType(mime: string) {
  return /(?:\/|\+)json(?:\s*;|$)/i.test(mime);
}

export function matchesExampleSchema(schema: SchemaObject, value: unknown) {
  return validator.validate(schema, value);
}

function explicitExamples(media: MediaTypeObject): {value: unknown; label?: string}[] {
  if (media.example !== undefined) return [{value: media.example, label: undefined}];
  const named = Object.entries(media.examples ?? {}).flatMap(([label, example]) =>
    example.value === undefined ? [] : [{label: example.summary ?? label, value: example.value}]);
  if (named.length) return named;
  const schema = media.schema;
  const values: unknown[] = schema?.examples?.length ? schema.examples :
    schema?.example === undefined ? [] : [schema.example];
  return values.map(value => ({value, label: undefined}));
}

// The upstream sampler checks const values for truthiness. Preserve false, 0 and null.
function preserveConstants(schema: SchemaObject): SchemaObject {
  return {
    ...schema,
    ...(schema.const !== undefined && {example: schema.const}),
    ...(schema.properties && {properties: Object.fromEntries(Object.entries(schema.properties)
      .map(([name, property]) => [name, preserveConstants(property)]))}),
    ...(schema.items && {items: preserveConstants(schema.items)}),
    ...(schema.oneOf && {oneOf: schema.oneOf.map(preserveConstants)}),
    ...(schema.anyOf && {anyOf: schema.anyOf.map(preserveConstants)}),
    ...(schema.allOf && {allOf: schema.allOf.map(preserveConstants)}),
  };
}

function responseExamples(contentType: string, media: MediaTypeObject): ReferenceExample[] {
  const json = isJsonContentType(contentType);
  const schema = media.schema;
  const authored = explicitExamples(media).flatMap(({value, label}) => {
    if (!json && typeof value !== 'string') return [];
    if (json && schema && !matchesExampleSchema(schema, value)) return [];
    const text = json ? JSON.stringify(value, null, 2) : value;
    if (typeof text !== 'string') return [];
    return [{contentType, label, language: json ? 'json' : 'text', text, generated: false}];
  });
  if (authored.length || !json || !schema) return authored;

  // Only expand standalone branches. Composed schemas can share constraints at the root.
  const discriminator = schema.discriminator?.propertyName;
  const variants = discriminator && schema.oneOf && !schema.properties && !schema.allOf && !schema.anyOf;
  return (variants ? schema.oneOf! : [schema]).flatMap(branch => {
    const sample = sampleResponseFromSchema(preserveConstants(branch));
    if (sample === undefined || !matchesExampleSchema(schema, sample) ||
        (branch !== schema && !matchesExampleSchema(branch, sample))) return [];
    const tag = discriminator && branch.properties?.[discriminator]?.const;
    const label = branch === schema ? undefined :
      tag === undefined ? branch.title :
      typeof tag === 'string' ? tag : `${discriminator} = ${String(tag)}`;
    return [{
      contentType, label, language: 'json', text: JSON.stringify(sample, null, 2),
      generated: explicitExamples({schema: branch}).length === 0,
    }];
  });
}

export function referenceResponses(responses: ResponsesObject): ReferenceResponse[] {
  return Object.entries(responses).flatMap(([status, response]) => {
    if (!/^2(?:\d{2}|XX)$/.test(status)) return [];
    const examples = Object.entries(response.content ?? {})
      .flatMap(([contentType, media]) => responseExamples(contentType, media));
    return examples.length ? [{status, examples}] : [];
  });
}
