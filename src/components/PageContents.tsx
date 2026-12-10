import React from 'react';
import Translate from '@docusaurus/Translate';
import TOC from '@theme/TOC';
import TOCItems from '@theme/TOCItems';

export default function PageContents({compact = false, ...props}: React.ComponentProps<typeof TOC> & {
  compact?: boolean;
}) {
  const label = <Translate id="api.reference.onThisPage">On this page</Translate>;
  if (!props.toc.length) return null;

  return compact ? (
    <details className="docs-contents-compact">
      <summary>{label}</summary>
      <TOCItems {...props} />
    </details>
  ) : (
    <aside className="docs-contents-rail">
      <p>{label}</p>
      <TOC {...props} />
    </aside>
  );
}
