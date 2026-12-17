import React from 'react';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import PageContents from '@site/src/components/PageContents';

export default function DocContentsMobile() {
  const {toc, frontMatter} = useDoc();
  return <PageContents toc={toc} minHeadingLevel={frontMatter.toc_min_heading_level}
    maxHeadingLevel={frontMatter.toc_max_heading_level} compact />;
}
