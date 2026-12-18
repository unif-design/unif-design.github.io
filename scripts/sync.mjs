// 从本地配套仓库读取受信任的 SVG 校验器，避免复制库的图形与命名规则。
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const lib = resolve(process.env.UNIF_ICONS_DIR || '../icons');
if (!existsSync(join(lib, 'core/catalog.mjs'))) {
  throw new Error('未找到配套 Icons 源码。将 icons 与 website 放在同级目录，或设置 UNIF_ICONS_DIR。');
}
const read = path => readFileSync(join(lib, path), 'utf8');
const pkg = JSON.parse(read('package.json'));
const har = JSON.parse(read('harmony/library/oh-package.json5'));
if (pkg.name !== '@unif/icons' || har.name !== '@unif/harmony-icons' || pkg.version !== har.version) {
  throw new Error('请检查 Icons 两份包清单的名称及版本');
}
const { readCatalog } = await import(pathToFileURL(join(lib, 'core/catalog.mjs')).href);
const icons = readCatalog(join(lib, 'core'));
const categories = JSON.parse(read('core/categories.json'));
const version = pkg.version;
const manifest = JSON.parse(read('core/manifest.json'));
const names = new Set(Object.values(manifest));
const catalog = categories.flatMap(({ title, icons }) => icons.map(key => {
  const name = manifest[key];
  const base = name.replace(/(Outlined|Filled)$/, '');
  const style = name.slice(base.length);
  const alternative = base + (style === 'Filled' ? 'Outlined' : 'Filled');
  return { key, name, category: title, style, alternative: names.has(alternative) ? alternative : null };
}));

const changes = read('CHANGELOG.md');
const notice = changes.includes(`## ${version}（未发布）`)
  ? `${version} 尚未发布，以下安装命令在正式发布后可用。` : '';
const usage = read('docs/usage.mdx')
  .replace('(../core/manifest.json)', '(/icons/manifest.json)')
  .replace('# 图标使用指南\n', notice ? `# 图标使用指南\n\n> ${notice}\n` : '$&');
const guides = [
  ['React Native', 'react-native', pkg.name, 'TSX 具名导入与 react-native-svg'],
  ['HarmonyOS', 'harmony', har.name, '原生 ArkUI、HAR 与动态枚举'],
  ['微信小程序', 'miniprogram', pkg.name, '构建 npm、JSON 注册与 WXML 调用'],
];
const hint = '图标名区分大小写。使用清单中实际存在的名称，不能只替换 Outlined 或 Filled 后缀。';
const summary = `Unif Icons ${version} · ${icons.length} 个图标。${notice}按目标宿主选择一份指南，使用前核对项目已安装的版本。`;
const index = `# Unif Design

> ${summary}

## 平台指南

${guides.map(([title, slug, pack, desc]) => `- [${title}](/icons/${slug}.md) — ${pack}，${desc}`).join('\n')}

## 图标与版本

${hint}

- [按分类查询完整名称](/index.md)
- [结构化清单](/icons/catalog.json) — name 是公开名称，alternative 为 null 表示没有另一种风格。
- [三端使用指南](/icons/usage.md)
- [变更记录](/icons/changelog.md)
- [完整文档](/llms-full.txt)
`;
const grouped = categories.map(group => ({
  title: group.title,
  names: group.icons.map(key => manifest[key]),
}));
const variants = new Map(catalog.map(item => [item.name, item.alternative]));
const gallery = {
  version, categories, grouped, summary, hint, notice, install: {},
  icons: icons.map(({ name, component, def }) => ({ name, component, def, alternative: variants.get(component) })),
};
const plainCatalog = ['# Unif 图标库', summary, hint,
  ...grouped.map(group => '## ' + group.title + '\n\n' + group.names.join('、'))].join('\n\n');

// Rspress 在生产构建时提供同名 Markdown 路由。开发服务直接使用同步后的纯文本。
const outputs = {
  // 保留按库名访问的入口，当前图标目录位于站点首页。
  'docs/public/icons/index.html': '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Unif 图标库</title><script>location.replace("/" + location.search + location.hash)</script><a href="/">打开图标库</a></html>\n',
  'docs/public/icons/manifest.json': read('core/manifest.json'),
  'docs/public/icons/catalog.json': JSON.stringify({ version, icons: catalog }, null, 2) + '\n',
  'docs/public/icons/LICENSE.txt': read('LICENSE'),
  'src/generated/dev/llms.txt': index,
  'src/generated/dev/llms-full.txt': [plainCatalog, usage, changes].join('\n\n'),
  'src/generated/dev/index.md': plainCatalog,
  'src/generated/dev/icons/usage.md': usage,
  'src/generated/dev/icons/changelog.md': changes,
};
let page = usage.replace('# 图标使用指南\n', '# 图标使用指南\n\n<GuideTools slug="usage" />\n')
  .replaceAll('```ets', '```ts')
  .replace('[名称清单](/icons/manifest.json)', '<a href="/icons/manifest.json" download>名称清单</a>');
for (const [title, slug, pack] of guides) {
  const body = usage.split('\n## ' + title + '\n')[1]?.split('\n## ')[0]?.trim().replace(/^### /gm, '## ');
  const install = body?.match(/^```sh\n((?:npm|ohpm) install [^\n]+)\n```/m)?.[1];
  if (!install) throw new Error('指南缺少平台章节或安装命令 ' + title);
  gallery.install[slug] = install;
  outputs['docs/public/icons/' + slug + '.md'] =
    `# Unif Icons · ${title}\n\n${pack}@${version}。${notice}${hint}\n[可用图标与风格](/icons/catalog.json)\n\n${body}\n`;
  page = page.replace('## ' + title + '\n', `## ${title}\n\n<GuideTools slug="${slug}" />\n`);
}
outputs['src/generated/catalog.json'] = JSON.stringify(gallery);
outputs['docs/icons/usage.mdx'] = `---
sectionMenu: platforms
sidebar: false
outline: false
footer: false
description: 按 React Native、HarmonyOS、微信小程序分别安装和接入 Unif Icons。
---

import { GuideTools } from '../../src/GuideTools';

${page}`;
outputs['docs/icons/changelog.md'] = '---\nsectionMenu: versions\nsidebar: false\noutline: false\nfooter: false\n---\n\n' + changes;
for (const [file, content] of Object.entries(outputs)) {
  mkdirSync(dirname(file), { recursive: true });
  if (!existsSync(file) || readFileSync(file, 'utf8') !== content) writeFileSync(file, content);
}
console.log(pkg.name, version, icons.length, '个图标，', categories.length, '个分类，三端指南与模型资料已同步');
