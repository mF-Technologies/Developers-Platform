import React, {useEffect} from 'react';
import Translate, {translate} from '@docusaurus/Translate';
import Markdown from '@theme/Markdown';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import ApiParameterTable from '@site/src/components/ApiParameterTable';
import {useTypedDispatch} from 'docusaurus-theme-openapi-docs/lib/theme/ApiItem/hooks';
import {setSchemaSelection} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/SchemaSelection/slice';
import type {SchemaObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';
import type {requestBodyLayout} from './requestSchema';

function valueText(value: unknown) {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function typeLabel(schema: SchemaObject): string {
  return schema.type === 'array' && schema.items ? `${typeLabel(schema.items)}[]` : schema.type ?? '';
}

function FieldDetails({field}: {field: SchemaObject}) {
  const example = field.example === undefined ? field.examples?.[0] : field.example;
  const values = field.enum ?? field.items?.enum;
  return <>
    {field.nullable && <p><Translate id="theme.openapi.schemaItem.nullable">nullable</Translate></p>}
    {field.const !== undefined && <p>
      <Translate id="theme.openapi.schemaItem.constantValue">Constant value:</Translate>{' '}
      <code>{valueText(field.const)}</code>
    </p>}
    {!!values?.length && <p>
      <Translate id="theme.openapi.schemaItem.possibleValues">Possible values:</Translate>{' '}
      {values.map((value, index) => <React.Fragment key={index}>
        {index > 0 && ', '}<code>{valueText(value)}</code>
      </React.Fragment>)}
    </p>}
    {field.default !== undefined && <p>
      <Translate id="theme.openapi.schemaItem.defaultValue">Default value:</Translate>{' '}
      <code>{valueText(field.default)}</code>
    </p>}
    {example !== undefined && <p>
      <Translate id="theme.openapi.schemaItem.example">Example</Translate>{': '}
      <code>{valueText(example)}</code>
    </p>}
    {field.format && !['double', 'float', 'int32', 'int64'].includes(field.format) &&
      <p><code>{field.format}</code></p>}
    {field.maxLength !== undefined && <p>
      {translate({id: 'api.request.maxLength', message: 'Maximum length: {count}'}, {count: field.maxLength})}
    </p>}
    {typeof field.exclusiveMinimum === 'number' && <code>&gt; {field.exclusiveMinimum}</code>}
    {field.minimum !== undefined && <code>&ge; {field.minimum}</code>}
    {field.maximum !== undefined && <code>&le; {field.maximum}</code>}
  </>;
}

function ObjectFields({schema, label, path}: {schema: SchemaObject; label: string; path?: string}) {
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const fields = Object.entries(schema.properties ?? {}).sort(
    ([a], [b]) => Number(required.has(b)) - Number(required.has(a)),
  );
  return <>
    {path && <h4 className="api-field-group"><code>{path}</code></h4>}
    {!path && schema.description && <Markdown>{schema.description}</Markdown>}
    <ApiParameterTable label={path ?? label} rows={fields.map(([name, field]) => ({
      name,
      type: typeLabel(field),
      required: required.has(name),
      description: field.description,
      details: <FieldDetails field={field} />,
    }))} />
    {fields.map(([name, field]) => {
      const nested = field.type === 'array' ? field.items : field;
      if (nested?.type !== 'object') return null;
      const childPath = `${path ? `${path}.` : ''}${name}${field.type === 'array' ? '[]' : ''}`;
      return <ObjectFields key={name} schema={nested} label={label} path={childPath} />;
    })}
  </>;
}

function ModeFields({schema, label, index}: {schema: SchemaObject; label: string; index: number}) {
  const dispatch = useTypedDispatch();
  useEffect(() => {
    dispatch(setSchemaSelection({path: 'requestBody', index}));
  }, [dispatch, index]);
  return <ObjectFields schema={schema} label={label} />;
}

export default function RequestBodyTable({layout}: {layout: NonNullable<ReturnType<typeof requestBodyLayout>>}) {
  const {contentType, schema, variants} = layout;
  const bodyLabel = translate({id: 'theme.openapi.request.body.title', message: 'Body'});
  if (!variants) return <>
    <p className="api-content-type">Content-Type: {contentType}</p>
    <ObjectFields schema={schema} label={bodyLabel} />
  </>;

  const labels = [
    translate({id: 'api.request.marketMode', message: 'Market (1)'}),
    translate({id: 'api.request.quotedMode', message: 'Quoted (2)'}),
  ];
  return <>
    <p className="api-content-type">Content-Type: {contentType}</p>
    <Tabs className="api-reference-options" lazy>
      {variants.map((variant, index) => <TabItem key={index} value={String(index)} label={labels[index]}>
        <ModeFields schema={variant} label={labels[index]} index={index} />
      </TabItem>)}
    </Tabs>
  </>;
}
