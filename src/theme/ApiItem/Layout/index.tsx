import React, {useContext} from 'react';
import Layout from '@theme-original/ApiItem/Layout';
import {ApiReferenceContext} from '@site/src/components/ApiReferenceContext';
import {mobileContentsSlot} from '@site/src/components/ApiReferenceSections';

export default function ApiItemLayout({children}: React.ComponentProps<typeof Layout>) {
  const isReference = useContext(ApiReferenceContext);
  return <Layout>
    {isReference && <div id={mobileContentsSlot} />}
    {children}
  </Layout>;
}
