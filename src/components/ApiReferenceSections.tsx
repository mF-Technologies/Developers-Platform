import React from 'react';
import Translate, {translate} from '@docusaurus/Translate';
import TOC from '@theme/TOC';
import TOCItems from '@theme/TOCItems';

export const requestSampleSlot = 'api-request-sample';
export const mobileContentsSlot = 'api-mobile-contents-slot';

export function referenceSections() {
  return {
    request: translate({id: 'theme.openapi.request.title', message: 'Request'}),
    parameters: translate({id: 'api.reference.parameters', message: 'Parameters'}),
    'path-parameters': translate({id: 'api.reference.pathParameters', message: 'Path parameters'}),
    'query-parameters': translate({id: 'api.reference.queryParameters', message: 'Query parameters'}),
    'header-parameters': translate({id: 'api.reference.headerParameters', message: 'Header parameters'}),
    'cookie-parameters': translate({id: 'api.reference.cookieParameters', message: 'Cookie parameters'}),
    'request-example': translate({id: 'api.reference.requestExample', message: 'Request example'}),
    responses: translate({id: 'api.reference.response', message: 'Response'}),
    'response-example': translate({id: 'api.reference.responseExample', message: 'Response example'}),
    'response-status': translate({id: 'api.reference.responseStatus', message: 'Response status'}),
  };
}

export function ApiReferenceContents({headings, compact = false}: {
  headings: {id: string; level: number}[];
  compact?: boolean;
}) {
  const sections = referenceSections();
  const toc = headings.flatMap(({id, level}) => Object.hasOwn(sections, id)
    ? [{id, level, value: sections[id as keyof typeof sections]}] : []);
  const label = <Translate id="api.reference.onThisPage">On this page</Translate>;
  if (compact) return <details className="api-reference-contents-mobile">
    <summary>{label}</summary>
    <TOCItems toc={toc} minHeadingLevel={2} maxHeadingLevel={3} />
  </details>;
  return <aside className="api-reference-contents">
    <p>{label}</p>
    <TOC toc={toc} minHeadingLevel={2} maxHeadingLevel={3} />
  </aside>;
}
