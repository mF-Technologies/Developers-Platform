import React, {useContext} from 'react';
import type {Props} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/MethodEndpoint';
import {ApiReferenceContext} from '@site/src/components/ApiReferenceContext';
import {mobileContentsSlot} from '@site/src/components/ApiReferenceSections';

export default function ApiMethodEndpoint({method, path}: Props) {
  const isReference = useContext(ApiReferenceContext);
  return <>
    <div className={`api-operation ${method.toLowerCase()}`}>
      <pre className="openapi__method-endpoint">
        <span className="badge">{method.toUpperCase()}</span>
        <h2 className="openapi__method-endpoint-path">{path}</h2>
      </pre>
    </div>
    {isReference && <div id={mobileContentsSlot} />}
  </>;
}
