import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';
import {existsSync, readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {apiServices} from './api-services';

const navigationFile = resolve(__dirname, 'src/generated/api-navigation.json');
const apiNavigation = existsSync(navigationFile)
  ? JSON.parse(readFileSync(navigationFile, 'utf8')) : {};

const locale = process.env.DOCUSAURUS_CURRENT_LOCALE ?? 'en';
const categoriesFile = resolve(__dirname, 'src/generated/api-categories.json');
const categoryLabels = existsSync(categoriesFile) ? JSON.parse(readFileSync(categoriesFile, 'utf8')) : {};

const sidebars = {
  mainSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Get started',
      collapsed: false,
      items: [
        'getting-started/first-request',
        'getting-started/get-prices',
        'getting-started/first-trade',
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: true,
      link: {type: 'doc', id: 'guides'},
      items: [
        'realtime-chart-server/overview',
        'getting-started/credential-safe-logging',
        'fx-server/general-rest-api-information',
        'fx-server/price-steaming',
      ],
    },
    {
      type: 'category',
      label: 'MCP',
      link: {type: 'doc', id: 'mcp/overview'},
      items: [
        'getting-started/connect-your-ai',
        'mcp/tools',
        'mcp/trading',
        'mcp/authorization',
      ],
    },
    {
      type: 'category',
      label: 'API reference',
      collapsed: true,
      link: {type: 'doc', id: 'api-reference'},
      items: [
        ...apiServices.map(service => ({
          type: 'category' as const,
          label: service.label,
          collapsed: true,
          link: {type: 'doc' as const, id: service.overview},
          items: (apiNavigation[service.specId]?.groups ?? []).map((group: {label: string}) => ({
            ...group, label: categoryLabels[group.label]?.[locale] ?? group.label,
          })),
        })),
      ],
    },
    {
      type: 'category',
      label: 'Concepts',
      items: [
        'business-logic/contract-overview',
        'business-logic/currency-overview',
        'business-logic/price-concept',
      ],
    },
    'examples',
  ],
} satisfies SidebarsConfig;

export default sidebars;
