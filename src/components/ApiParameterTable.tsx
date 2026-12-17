import React, {type ReactNode} from 'react';
import Translate from '@docusaurus/Translate';
import Markdown from '@theme/Markdown';

export interface ApiParameterRow {
  name: string;
  type?: string;
  required?: boolean;
  description?: string;
  details?: ReactNode;
}

export default function ApiParameterTable({label, rows}: {label: string; rows: ApiParameterRow[]}) {
  return (
    <div className="doc-table-scroll api-parameters-table" tabIndex={0} role="region" aria-label={label}>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader"><Translate id="api.request.field">Name</Translate></th>
            <th scope="col" role="columnheader"><Translate id="api.request.type">Type</Translate></th>
            <th scope="col" role="columnheader"><Translate id="api.request.required">Required</Translate></th>
            <th scope="col" role="columnheader"><Translate id="api.request.description">Description</Translate></th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({name, type, required, description, details}) => (
            <tr key={name} role="row">
              <th scope="row" role="rowheader"><code>{name}</code></th>
              <td role="cell">{type}</td>
              <td role="cell">
                <span className="api-required-table">{required
                  ? <Translate id="api.request.yes">Yes</Translate>
                  : <Translate id="api.request.no">No</Translate>}</span>
                <span className="api-required-compact">{required
                  ? <Translate id="api.request.required">Required</Translate>
                  : <Translate id="api.request.optional">Optional</Translate>}</span>
              </td>
              <td role="cell" className="api-parameter-description">
                {description && <Markdown>{description}</Markdown>}
                {details}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
