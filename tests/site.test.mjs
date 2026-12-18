import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../rspress.config.mjs';
const read = file => readFileSync(file, 'utf8');
const fromIcons = file => read(resolve(process.env.UNIF_ICONS_DIR || '../icons', file));
const home = read('doc_build/index.html');
const manifest = JSON.parse(fromIcons('core/manifest.json'));

test('首页渲染全部图标，版本、分类和清单跟随 Icons 仓库', () => {
  assert(read('doc_build/icons/index.html').includes('href="/"'));
  const data = JSON.parse(read('src/generated/catalog.json'));
  assert.equal(data.version, JSON.parse(fromIcons('package.json')).version);
  assert.deepEqual(data.categories, JSON.parse(fromIcons('core/categories.json')));
  assert.deepEqual(JSON.parse(read('doc_build/icons/manifest.json')), manifest);
  assert.deepEqual(data.icons.map(i => i.component).sort(), Object.values(manifest).sort());
  for (const name of Object.values(manifest)) assert(home.includes('aria-label="' + name + '"'), name);
  for (const {title} of data.categories) assert(home.includes(title));
});

test('站点指南包含三端示例和有效的微信注册入口，变更记录与源一致', () => {
  const guide = read('doc_build/icons/usage.html');
  for (const name of ['@unif/icons/icon/index', '@unif/harmony-icons', 'react-native-svg', 'id="微信小程序"']) {
    assert(guide.includes(name), name);
  }
  assert(read('docs/icons/changelog.md').endsWith(fromIcons('CHANGELOG.md')));
  assert(read('doc_build/icons/changelog.html').includes(JSON.parse(fromIcons('package.json')).version));
});

test('导航右侧只有一个图标搜索框，三端和版本菜单指向对应标题', () => {
  const guide = read('doc_build/icons/usage.html');
  const changes = read('doc_build/icons/changelog.html');
  for (const page of [home, guide, changes]) {
    assert.doesNotMatch(page, /class="rp-search-button|class="rp-doc-layout__sidebar[ "]+|class="rp-doc-footer/);
    assert.equal((page.match(/aria-label="搜索图标"/g) || []).length, 1);
    const navbar = page.match(/<div class="rp-nav__right">[\s\S]*?<\/header>/)?.[0];
    assert(navbar?.includes('aria-label="搜索图标"'));
  }
  for (const page of [guide, changes]) {
    const left = page.match(/<nav class="doc-menu doc-menu-left".*?<\/nav>/)?.[0];
    const sections = [...page.matchAll(/<h2 [^>]*id="([^"]+)"/g)].map(m => m[1]);
    assert(sections.length > 0);
    assert.deepEqual([...left.matchAll(/href="#([^"]+)"/g)].map(m => decodeURI(m[1])), sections);
  }
  assert(!changes.includes('doc-menu-right'));
  const steps = guide.match(/<nav class="doc-menu doc-menu-right".*?<\/nav>/)?.[0];
  assert(steps.includes('React Native') && !steps.includes('HarmonyOS'));
  for (const id of ['react-native', 'harmonyos', '微信小程序']) assert(guide.includes('id="' + id + '"'));
});

test('开发和预览服务为纯文本与 Markdown 声明 UTF-8，保留其他资源的类型', () => {
  let handle;
  config.builderConfig.server.setup({server: {middlewares: {use: fn => { handle = fn; }}}});
  for (const url of ['/llms.txt', '/llms-full.txt?refresh=1', '/icons/usage.md', '/icons/usage', '/icons/manifest.json']) {
    const headers = {};
    let next = false;
    handle({url}, {setHeader: (key, value) => { headers[key] = value; }}, () => { next = true; });
    const expected = url.endsWith('.md') ? 'text/markdown' : url.includes('.txt') ? 'text/plain' : null;
    assert.equal(headers['Content-Type'], expected ? expected + '; charset=utf-8' : undefined);
    assert(next);
  }
});

test('模型索引的所有目标可读取，首页按分类列出名称，全文排除交互控件', () => {
  const index = read('doc_build/llms.txt');
  const full = read('doc_build/llms-full.txt');
  const catalog = read('doc_build/index.md');
  const version = JSON.parse(fromIcons('package.json')).version;
  assert(index.includes(version));
  const paths = [...index.matchAll(/\]\((\/[^)]+)\)/g)].map(m => m[1]);
  for (const path of ['/icons/catalog.json', '/llms-full.txt', '/icons/react-native.md',
    '/icons/harmony.md', '/icons/miniprogram.md', '/index.md', '/icons/usage.md', '/icons/changelog.md']) {
    assert(paths.includes(path), path);
  }
  for (const path of paths) {
    const doc = read('doc_build' + path);
    assert(doc.length > 100 && !doc.startsWith('<!doctype'), path);
  }
  const listed = catalog.match(/\b[A-Z][A-Za-z0-9]+(?:Outlined|Filled)\b/g);
  assert.deepEqual(listed.sort(), Object.values(manifest).sort());
  assert.doesNotMatch(full, /复制给 AI|复制代码|复制本端指南|全部风格|CameraHomeSearch|<GuideTools|\/Users\/|版本列表|接入步骤/);
  for (const field of ['usingComponents', 'iconSize', 'strokeWidth']) assert(full.includes(field));
  assert.equal(read('src/generated/dev/llms.txt'), index);
});

test('清单只声明 SVG 实际提供的风格，双风格相互引用', () => {
  const { icons, version } = JSON.parse(read('doc_build/icons/catalog.json'));
  assert.equal(version, JSON.parse(fromIcons('package.json')).version);
  const names = Object.values(manifest);
  assert.deepEqual(icons.map(icon => icon.name).sort(), names.sort());
  for (const icon of icons) {
    assert.equal(icon.name, manifest[icon.key]);
    assert(icon.name.endsWith(icon.style));
    const target = icon.name.replace(/(Filled|Outlined)$/, icon.style === 'Filled' ? 'Outlined' : 'Filled');
    assert.equal(icon.alternative, names.includes(target) ? target : null);
  }
});

test('各端的单独教程与实际宿主示例、组件路径、包版本一致', () => {
  const rn = read('doc_build/icons/react-native.md');
  const hm = read('doc_build/icons/harmony.md');
  const wx = read('doc_build/icons/miniprogram.md');
  const pkg = JSON.parse(fromIcons('package.json'));
  assert(rn.includes(fromIcons('examples/react-native/IconsExample.tsx').trim()));
  assert(hm.includes(fromIcons('examples/harmony/IconsExample.ets').trim()));
  assert.equal(JSON.parse(fromIcons('harmony/library/oh-package.json5')).version, pkg.version);
  assert(hm.includes('@unif/harmony-icons@' + pkg.version));
  const { install, notice } = JSON.parse(read('src/generated/catalog.json'));
  assert.deepEqual(install, {
    'react-native': 'npm install @unif/icons react-native-svg',
    harmony: 'ohpm install @unif/harmony-icons',
    miniprogram: 'npm install @unif/icons',
  });
  for (const [platform, guide] of [['react-native', rn], ['harmony', hm], ['miniprogram', wx]]) {
    assert(guide.includes(install[platform] + '\n'));
  }
  for (const doc of [rn, hm, wx, read('doc_build/icons/usage.md'), read('doc_build/llms-full.txt'), read('src/generated/dev/llms-full.txt')]) {
    assert.doesNotMatch(doc, /\.tgz|vendor\/|file:.*\.har|npm pack|本地安装包|react-native-svg@15\.16\.0/);
    if (fromIcons('CHANGELOG.md').includes('## ' + pkg.version + '（未发布）')) {
      assert(notice.includes('尚未发布') && doc.includes(notice));
    }
  }
  const blocks = [...wx.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
  const page = JSON.parse(fromIcons('examples/miniprogram/miniprogram/pages/home/index.json'));
  assert.deepEqual(blocks.find(b => b.usingComponents), page);
  assert.match(wx, /<u-icon name="CameraOutlined"/);
  assert.doesNotMatch(wx, /from '@unif\/icons'|@unif\/harmony-icons/);
  assert.doesNotMatch(rn, /usingComponents|@unif\/harmony-icons/);
  assert.doesNotMatch(hm, /usingComponents|from '@unif\/icons'/);
});
