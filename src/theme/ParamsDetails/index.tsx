import React, {useContext} from 'react';
import Translate from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import ParamsDetails from '@theme-original/ParamsDetails';
import ApiParameterTable from '@site/src/components/ApiParameterTable';
import {ApiReferenceContext} from '@site/src/components/ApiReferenceContext';
import {referenceSections} from '@site/src/components/ApiReferenceSections';
import type {ParameterObject, SchemaObject} from 'docusaurus-plugin-openapi-docs/src/openapi/types';

const parameterGroups = ['path', 'query', 'header', 'cookie'] as const;
const simpleTypes = new Set(['string', 'number', 'integer', 'boolean']);
const simpleKeys = new Set(['type', 'format', 'description', 'enum', 'example', 'default']);

function isSimpleParameter(parameter: ParameterObject): parameter is ParameterObject & {schema: SchemaObject} {
  const {schema} = parameter;
  return !!schema?.type && simpleTypes.has(schema.type) &&
    Object.keys(schema).every(key => simpleKeys.has(key)) &&
    !parameter.content && !parameter.examples && !parameter.deprecated &&
    !parameter['x-enumDescriptions'];
}

function valueText(value: unknown) {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

export default function ReferenceParamsDetails({parameters}: {parameters?: ParameterObject[]}) {
  const isReference = useContext(ApiReferenceContext);
  if (!parameters?.length) return null;
  if (!isReference) return <ParamsDetails parameters={parameters} />;

  const sections = referenceSections();
  return <>
    {parameterGroups.map(group => {
      const params = parameters.filter(parameter => parameter.in === group);
      if (!params.length) return null;
      if (!params.every(isSimpleParameter)) return <ParamsDetails key={group} parameters={params} />;
      const id = `${group}-parameters` as const;
      const label = sections[id];
      return <React.Fragment key={id}>
        <Heading as="h3" id={id} className="api-parameter-heading">{label}</Heading>
        <ApiParameterTable label={label} rows={params.map(parameter => {
          const {name, required, description, schema} = parameter;
          const example = parameter.example === undefined ? schema.example : parameter.example;
          return {
            name,
            type: schema.type,
            required,
            description: description ?? schema.description,
            details: <>
              {schema.format && <p><code>{schema.format}</code></p>}
              {!!schema.enum?.length && <p>
                <Translate id="theme.openapi.schemaItem.possibleValues">Possible values:</Translate>{' '}
                {schema.enum.map((value, index) => <React.Fragment key={index}>
                  {index > 0 && ', '}<code>{valueText(value)}</code>
                </React.Fragment>)}
              </p>}
              {schema.default !== undefined && <p>
                <Translate id="theme.openapi.schemaItem.defaultValue">Default value:</Translate>{' '}
                <code>{valueText(schema.default)}</code>
              </p>}
              {example !== undefined && <p>
                <Translate id="theme.openapi.schemaItem.example">Example</Translate>{': '}
                <code>{valueText(example)}</code>
              </p>}
            </>,
          };
        })} />
      </React.Fragment>;
    })}
  </>;
}
