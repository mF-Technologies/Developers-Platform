import React from 'react';
import {useActivePlugin} from '@docusaurus/plugin-content-docs/client';
import Footer from '@theme-original/Footer';

export default function SiteFooter() {
  return useActivePlugin() ? null : <Footer />;
}
