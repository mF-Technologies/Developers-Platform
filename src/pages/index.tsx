import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import {ArrowRight, Bot, BookOpen, ChartCandlestick, CodeXml, FileCode2, ListOrdered, Wallet} from 'lucide-react';
import styles from './index.module.css';

const homeCopy = {
  en: {
    title: 'mF Technologies Developer Platform',
    intro: 'Stream live prices, check your positions and place orders with the Trader API or your AI assistant.',
    start: 'Make your first API request', connect: 'Connect your AI tool',
    explore: 'Explore the platform', resources: 'Developer resources',
    market: ['Market data', 'Stream quotes and retrieve historical bars.'],
    trading: ['Trading', 'Place a demo trade and check its outcome.'],
    account: ['Account', 'Check your balance, equity and available margin.'],
    mcp: ['MCP', 'Explore the tools available to your AI client.'],
    sdk: 'Python price SDK', examples: 'Code examples', reference: 'API reference',
  },
  'zh-Hant': {
    title: 'mF Technologies 開發者平台',
    intro: '透過 Trader API 或 AI 助手取得即時報價、查詢持倉及下單。',
    start: '發出首次 API 請求', connect: '連接 AI 工具',
    explore: '探索平台', resources: '開發者資源',
    market: ['市場數據', '串流即時報價及查詢歷史 K 線。'],
    trading: ['交易', '在模擬帳戶下單並確認交易結果。'],
    account: ['帳戶', '查詢結餘、淨值及可用保證金。'],
    mcp: ['MCP', '瀏覽 AI 用戶端可使用的工具。'],
    sdk: 'Python 報價 SDK', examples: '程式碼範例', reference: 'API 參考',
  },
  'zh-Hans': {
    title: 'mF Technologies 开发者平台',
    intro: '通过 Trader API 或 AI 助手获取实时报价、查询持仓及下单。',
    start: '发出首次 API 请求', connect: '连接 AI 工具',
    explore: '探索平台', resources: '开发者资源',
    market: ['市场数据', '获取实时报价流及历史 K 线。'],
    trading: ['交易', '在模拟账户下单并确认交易结果。'],
    account: ['账户', '查询余额、净值及可用保证金。'],
    mcp: ['MCP', '浏览 AI 客户端可用的工具。'],
    sdk: 'Python 报价 SDK', examples: '代码示例', reference: 'API 参考',
  },
};

export default function Home() {
  const {i18n: {currentLocale}} = useDocusaurusContext();
  const copy = homeCopy[currentLocale === 'zh-Hant' || currentLocale === 'zh-Hans' ? currentLocale : 'en'];
  const topics = [
    {text: copy.market, Icon: ChartCandlestick, to: '/docs/guides#market-data'},
    {text: copy.trading, Icon: ListOrdered, to: '/docs/getting-started/first-trade'},
    {text: copy.account, Icon: Wallet, to: '/docs/api/fxserver/get-account-balance'},
    {text: copy.mcp, Icon: Bot, to: '/docs/mcp/tools'},
  ];
  const resources = [
    {label: copy.sdk, Icon: FileCode2, to: '/docs/getting-started/get-prices'},
    {label: copy.examples, Icon: CodeXml, to: '/docs/examples'},
    {label: copy.reference, Icon: BookOpen, to: '/docs/api-reference'},
  ];

  return (
    <Layout title={copy.title} description={copy.intro}>
      <main className={styles.home}>
        <header className={styles.hero}>
          <div className={styles.wrap}>
            <h1>mFT Trader <span>API</span></h1>
            <p>{copy.intro}</p>
            <div className={styles.actions}>
              <Link to="/docs/getting-started/first-request">{copy.start}<ArrowRight size={18} /></Link>
              <Link to="/docs/getting-started/connect-your-ai"><Bot size={19} />{copy.connect}</Link>
            </div>
          </div>
        </header>
        <section className={styles.wrap}>
          <h2>{copy.explore}</h2>
          <div className={styles.topics}>
            {topics.map(({text: [title, body], Icon, to}) => (
              <Link to={to} key={to}>
                <Icon size={28} strokeWidth={1.7} />
                <h3>{title}<ArrowRight size={17} /></h3>
                <p>{body}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.wrap}>
          <h2>{copy.resources}</h2>
          <div className={styles.resources}>
            {resources.map(({label, Icon, to}) => (
              <Link to={to} key={to}><Icon size={20} />{label}<ArrowRight size={17} /></Link>
            ))}
          </div>
        </section>
      </main>
    </Layout>
  );
}
