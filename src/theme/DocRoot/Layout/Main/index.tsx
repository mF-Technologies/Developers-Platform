import React from 'react';
import {useThemeConfig} from '@docusaurus/theme-common';
import Main from '@theme-original/DocRoot/Layout/Main';
import FooterCopyright from '@theme/Footer/Copyright';

export default function DocsMain({children, ...props}: React.ComponentProps<typeof Main>) {
  const {footer} = useThemeConfig();
  return (
    <Main {...props}>
      {children}
      {footer?.copyright && (
        <footer className="docs-copyright">
          <FooterCopyright copyright={footer.copyright} />
        </footer>
      )}
    </Main>
  );
}
