import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

type Props = {label: string; fallback: string};

export default function McpReviewDownload({label, fallback}: Props) {
  const {siteConfig} = useDocusaurusContext();
  const url = siteConfig.customFields?.mcpReviewBundleUrl;

  return <p>{typeof url === 'string' && url ? <a href={url}>{label}</a> : fallback}</p>;
}
