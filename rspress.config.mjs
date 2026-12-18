import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { defineConfig } from '@rspress/core';

export default defineConfig({
  root: 'docs',
  lang: 'zh',
  title: 'Unif Design',
  description: 'Unif 组件库文档 · 图标、平台接入与示例代码',
  icon: '/unif.svg',
  logo: '/unif.svg',
  logoText: 'Unif Design',
  globalStyles: resolve('src/site.css'),
  search: false,
  route: { useTransitions: false },
  llms: { llmsTxt: () => readFileSync('src/generated/dev/llms.txt', 'utf8') },
  builderConfig: {
    server: {
      setup({ server }) {
        // 直接在浏览器打开模型资料时，显式指定中文的解码方式。
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split('?')[0];
          if (path?.endsWith('.txt')) res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          if (path?.endsWith('.md')) res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
          next();
        });
      },
      publicDir: [
        { name: resolve('docs/public') },
        { name: resolve('src/generated/dev'), copyOnBuild: false },
      ],
    },
  },
  themeConfig: {
    nav: [
      { text: '图标库', link: '/', activeMatch: '^/$', position: 'left' },
      { text: '使用指南', link: '/icons/usage', position: 'left' },
      { text: '变更记录', link: '/icons/changelog', position: 'left' },
    ],
    darkMode: true,
    llmsUI: false,
  },
});
