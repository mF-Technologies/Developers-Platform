import React, {useContext} from 'react';
import Translate, {translate} from '@docusaurus/Translate';
import BrowserOnly from '@docusaurus/BrowserOnly';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import StatusCodes from '@theme-original/StatusCodes';
import Heading from '@theme/Heading';
import CodeBlock from '@theme/CodeBlock';
import Markdown from '@theme/Markdown';
import Schema from '@theme/Schema';
import ResponseHeaders from '@theme/ResponseHeaders';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import {ApiReferenceContext} from '@site/src/components/ApiReferenceContext';
import {referenceSections} from '@site/src/components/ApiReferenceSections';
import responseExamples from '@site/src/generated/api-response-examples.json';
import type UpstreamStatusCodes from 'docusaurus-theme-openapi-docs/lib/theme/StatusCodes';
import type {ReferenceExample, ReferenceResponse} from './referenceResponse';

const examplesByDoc: Record<string, ReferenceResponse[]> = responseExamples;

function ExampleBlock({example}: {example: ReferenceExample}) {
  return <CodeBlock language={example.language} title={example.generated ? translate({
    id: 'theme.openapi.responseExamples.autoExample', message: 'Example (auto)',
  }) : undefined}>{example.text}</CodeBlock>;
}

function ExamplesForStatus({examples, description}: {examples: ReferenceExample[]; description: string}) {
  return <>
    <Markdown>{description}</Markdown>
    {examples.length === 1 ? <ExampleBlock example={examples[0]} /> : <Tabs className="api-reference-options">
      {examples.map((example, index) => {
        const label = example.label ?? example.contentType;
        return <TabItem key={index} label={label} value={String(index)}>
          <ExampleBlock example={example} />
        </TabItem>;
      })}
    </Tabs>}
  </>;
}

export default function ReferenceStatusCodes(props: React.ComponentProps<typeof UpstreamStatusCodes>) {
  const isReference = useContext(ApiReferenceContext);
  if (!isReference || props.id) return <StatusCodes {...props} />;
  if (!props.responses || !Object.keys(props.responses).length) return null;
  return <EndpointResponses responses={props.responses} />;
}

function EndpointResponses({responses}: {responses: NonNullable<React.ComponentProps<typeof UpstreamStatusCodes>['responses']>}) {
  const {metadata} = useDoc();
  const sections = referenceSections();
  const examples = examplesByDoc[metadata.id] ?? [];
  const contentTypes = [...new Set(Object.entries(responses)
    .filter(([code]) => /^2(?:\d{2}|XX)$/.test(code))
    .flatMap(([, response]) => Object.keys(response.content ?? {})))];
  const schemas = Object.entries(responses).filter(([, response]) =>
    Object.keys(response.headers ?? {}).length ||
    Object.values(response.content ?? {}).some(media => media.schema));

  return <div className="api-reference-responses">
    <Heading as="h2" id="responses">{sections.responses}</Heading>
    {contentTypes.length > 0 && <p id="response-headers" className="api-content-type">
      Content-Type: {contentTypes.join(', ')}
    </p>}
    {examples.length > 0 && <>
      <Heading as="h3" id="response-example">{sections['response-example']}</Heading>
      {examples.length === 1 ? <>
        <p className="api-example-status"><Translate id="api.reference.status">Status</Translate> <code>{examples[0].status}</code></p>
        <ExamplesForStatus examples={examples[0].examples} description={responses[examples[0].status].description} />
      </> : <Tabs className="api-reference-options">
        {examples.map(({status, examples}) => <TabItem key={status} label={status} value={status}>
          <ExamplesForStatus examples={examples} description={responses[status].description} />
        </TabItem>)}
      </Tabs>}
    </>}
    <Heading as="h3" id="response-status">{sections['response-status']}</Heading>
    <div className="doc-table-scroll api-response-status">
      <table>
        <thead>
          <tr>
            <th scope="col"><Translate id="api.reference.status">Status</Translate></th>
            <th scope="col"><Translate id="api.request.description">Description</Translate></th>
            <th scope="col"><Translate id="api.reference.contentType">Content type</Translate></th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(responses).map(([code, detail]) => (
            <tr key={code}>
              <th scope="row"><code>{code}</code></th>
              <td><Markdown>{detail.description}</Markdown></td>
              <td>{Object.keys(detail.content ?? {}).join(', ') || <Translate id="api.reference.noBody">None</Translate>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    {schemas.length > 0 && <details>
      <summary><Translate id="api.reference.responseSchemas">Response schemas</Translate></summary>
      <BrowserOnly>{() => <Tabs className="api-reference-options" lazy>
        {schemas.map(([status, response]) => <TabItem key={status} label={status} value={status}>
          <Markdown>{response.description}</Markdown>
          {response.headers && <ResponseHeaders responseHeaders={response.headers} />}
          {Object.entries(response.content ?? {}).map(([mime, {schema}]) => schema &&
            <React.Fragment key={mime}>
              <p className="api-content-type">Content-Type: {mime}</p>
              <ul><Schema schema={schema} schemaType="response" /></ul>
            </React.Fragment>)}
        </TabItem>)}
      </Tabs>}</BrowserOnly>
    </details>}
  </div>;
}
