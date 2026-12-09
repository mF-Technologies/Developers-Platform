import React, {useContext, useMemo} from 'react';
import Heading from '@theme/Heading';
import Markdown from '@theme/Markdown';
import RequestSchema from '@theme-original/RequestSchema';
import type UpstreamRequestSchema from 'docusaurus-theme-openapi-docs/lib/theme/RequestSchema';
import {requestBodyLayout, requestSchemaForSamples} from './requestSchema';
import RequestBodyTable from './RequestBodyTable';
import {ApiReferenceContext} from '@site/src/components/ApiReferenceContext';
import {referenceSections, requestSampleSlot} from '@site/src/components/ApiReferenceSections';

export default function SampleRequestSchema(props: React.ComponentProps<typeof UpstreamRequestSchema>) {
  const isReference = useContext(ApiReferenceContext);
  const body = useMemo(() => props.body && ({...props.body,
    content: props.body.content && Object.fromEntries(Object.entries(props.body.content)
      .map(([type, media]) => [type, {...media,
        schema: media.schema && requestSchemaForSamples(media.schema),
      }])),
  }), [props.body]);
  if (!isReference) return body ? <RequestSchema {...props} body={body} /> : null;
  const layout = requestBodyLayout(props.body);
  return <>
    {body && Object.keys(body.content ?? {}).length > 0 && <>
      <Heading as="h3" id="parameters">{referenceSections().parameters}</Heading>
      {layout ? <>
        {body.description && <Markdown>{body.description}</Markdown>}
        <RequestBodyTable layout={layout} />
      </> : <RequestSchema {...props} body={body} />}
    </>}
    <div id={requestSampleSlot} />
  </>;
}
