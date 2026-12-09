import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {useLocation} from '@docusaurus/router';
import Explorer from '@theme-original/ApiExplorer';
import Translate from '@docusaurus/Translate';
import Heading from '@theme/Heading';
import {useTypedDispatch, useTypedSelector} from 'docusaurus-theme-openapi-docs/lib/theme/ApiItem/hooks';
import {setStringRawBody} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/Body/slice';
import {setServer} from 'docusaurus-theme-openapi-docs/lib/theme/ApiExplorer/Server/slice';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import ApiCodeBlockString from './ApiCodeBlock/Content/String';
import {multipartSamples} from './multipartSamples';
import {sampleDefaults} from './sampleDefaults';
import {ApiReferenceContents, mobileContentsSlot, referenceSections, requestSampleSlot} from '@site/src/components/ApiReferenceSections';

const emptySelections = {};

export default function ApiExplorer(props: React.ComponentProps<typeof Explorer>) {
  const {metadata} = useDoc();
  const location = useLocation();
  const alignedLocation = useRef<typeof location | undefined>(undefined);
  const [layout, setLayout] = useState<{
    docId: string;
    sampleSlot: HTMLElement;
    contentsSlot: HTMLElement | null;
    headings: {id: string; level: number}[];
    sampleLevel: 2 | 3;
  }>();
  const dispatch = useTypedDispatch();
  const contentType = useTypedSelector(state => state.contentType.value);
  const selections = useTypedSelector(state => state.schemaSelection?.selections ?? emptySelections);
  const body = useTypedSelector(state => state.body);
  const server = useTypedSelector(state => state.server.value);
  const defaults = useMemo(() => sampleDefaults(props.item, contentType, selections),
    [props.item, contentType, selections]);
  const bodyReady = defaults.body === undefined ||
    (body.type === 'raw' && body.content?.type === 'string' && body.content.value === defaults.body);
  const serverReady = !defaults.server || server?.url === defaults.server.url;

  useEffect(() => {
    const sampleSlot = document.getElementById(requestSampleSlot);
    const article = sampleSlot?.closest('.openapi-left-panel__container');
    if (!sampleSlot || !article) return;
    const sampleLevel = article.querySelector('h2#request') ? 3 : 2;
    const headings = Array.from(
      article.querySelectorAll(`h2[id], h3[id], #${requestSampleSlot}`),
      node => node === sampleSlot
        ? {id: 'request-example', level: sampleLevel}
        : {id: node.id, level: Number(node.tagName[1])},
    );
    const contentsSlot = article.querySelector<HTMLElement>(`#${mobileContentsSlot}`);
    setLayout({docId: metadata.id, sampleSlot, contentsSlot, headings, sampleLevel});
  }, [metadata.id]);

  // Samples used to receive these defaults from the executable form's children.
  useEffect(() => {
    if (!bodyReady && defaults.body !== undefined) dispatch(setStringRawBody(defaults.body));
    if (!serverReady && defaults.server) dispatch(setServer(JSON.stringify(defaults.server)));
  }, [dispatch, defaults, bodyReady, serverReady]);

  useEffect(() => {
    if (!bodyReady || !serverReady || layout?.docId !== metadata.id ||
        alignedLocation.current === location) return;
    const id = location.hash.slice(1);
    if (id !== 'response-headers' && !layout.headings.some(heading => heading.id === id)) return;
    // Generated snippets fill in asynchronously, shifting response headings down.
    const align = () => {
      const heading = document.getElementById(id);
      const sampleReady = [...layout.sampleSlot.querySelectorAll('[role="tabpanel"] pre code')]
        .some(code => code.getClientRects().length > 0 && code.textContent?.trim());
      if (!heading || (id.startsWith('response') && !sampleReady)) return;
      heading.scrollIntoView();
      alignedLocation.current = location;
      observer.disconnect();
    };
    const observer = new ResizeObserver(align);
    observer.observe(layout.sampleSlot);
    return () => observer.disconnect();
  }, [bodyReady, serverReady, layout, location, metadata.id]);

  const multipart = defaults.form?.length ? multipartSamples(props.item, defaults.form) : undefined;
  const sample = !bodyReady || !serverReady ? null
    : multipart ? <div className="api-multipart-samples"><Tabs groupId="code-samples">
      <TabItem value="curl" label="curl"><ApiCodeBlockString language="bash">{multipart.curl}</ApiCodeBlockString></TabItem>
      <TabItem value="python" label="python"><ApiCodeBlockString language="python">{multipart.python}</ApiCodeBlockString></TabItem>
      <TabItem value="javascript" label="javascript"><ApiCodeBlockString language="javascript">{multipart.javascript}</ApiCodeBlockString></TabItem>
    </Tabs></div> : <Explorer {...props} />;
  if (layout?.docId === metadata.id) return <>
    <ApiReferenceContents headings={layout.headings} />
    {layout.contentsSlot && createPortal(
      <ApiReferenceContents headings={layout.headings} compact />, layout.contentsSlot,
    )}
    {createPortal(<>
      <Heading as={layout.sampleLevel === 2 ? 'h2' : 'h3'} id="request-example">
        {referenceSections()['request-example']}
      </Heading>
      {sample}
    </>, layout.sampleSlot)}
  </>;
  if (!sample) return null;
  return <>
    <h3 className="api-samples-title"><Translate id="api.requestSample">Request sample</Translate></h3>
    {sample}
  </>;
}
