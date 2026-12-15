import React from 'react';
import {translate} from '@docusaurus/Translate';
import PageContents from './PageContents';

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
    'related-apis': translate({id: 'api.reference.relatedApis', message: 'Related APIs'}),
    'related-guides': translate({id: 'api.reference.relatedGuides', message: 'Related guides'}),
  };
}

export function ApiReferenceContents({headings, compact = false}: {
  headings: {id: string; level: number}[];
  compact?: boolean;
}) {
  const sections = referenceSections();
  const toc = headings.flatMap(({id, level}) => Object.hasOwn(sections, id)
    ? [{id, level, value: sections[id as keyof typeof sections]}] : []);
  return <PageContents toc={toc} minHeadingLevel={2} maxHeadingLevel={3} compact={compact} />;
}
