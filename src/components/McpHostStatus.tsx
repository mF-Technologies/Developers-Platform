import React from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import styles from './McpHostStatus.module.css';

const copy = {
  en: {
    client: 'AI client',
    read: 'Read-only workflow',
    trade: 'Trade approval',
    pending: 'Pending acceptance',
    readOnly: 'Read-only setup',
    notes: 'Verification applies to the current Local HTTP installer and the AI client used in the test.',
  },
  'zh-Hant': {
    client: 'AI 用戶端',
    read: '唯讀流程',
    trade: '交易確認',
    pending: '待驗收',
    readOnly: '唯讀設定',
    notes: '驗證結果適用於目前的本機 HTTP 安裝程式及測試所用的 AI 用戶端。',
  },
  'zh-Hans': {
    client: 'AI 客户端',
    read: '只读流程',
    trade: '交易确认',
    pending: '待验收',
    readOnly: '只读设置',
    notes: '验证结果适用于当前的本地 HTTP 安装程序及测试所用的 AI 客户端。',
  },
};

const hosts = [
  ['Codex Desktop', 'pending'],
  ['Codex CLI', 'pending'],
  ['Cursor', 'pending'],
  ['Claude Code', 'readOnly'],
] as const;

export default function McpHostStatus(): React.JSX.Element {
  const {i18n: {currentLocale}} = useDocusaurusContext();
  const locale = currentLocale === 'zh-Hant' || currentLocale === 'zh-Hans' ? currentLocale : 'en';
  const labels = copy[locale];

  return (
    <>
      <p>{labels.notes}</p>
      <table className={styles.table} aria-labelledby="mcp-host-status">
        <thead>
          <tr>
            <th scope="col">{labels.client}</th>
            <th scope="col">{labels.read}</th>
            <th scope="col">{labels.trade}</th>
          </tr>
        </thead>
        <tbody>
          {hosts.map(([name, trade]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{labels.pending}</td>
              <td>{labels[trade]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
