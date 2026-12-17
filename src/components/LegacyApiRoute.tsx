import React from 'react';
import {Redirect, useLocation} from '@docusaurus/router';
import useBaseUrl from '@docusaurus/useBaseUrl';

export default function LegacyApiRoute({destination}: {destination: string}) {
  const {search, hash} = useLocation();
  const path = useBaseUrl(destination);
  const target = `${path}${search}${hash}`;
  return (
    <>
      <Redirect to={target} />
      <a href={target}>{path}</a>
    </>
  );
}
