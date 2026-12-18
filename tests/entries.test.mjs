import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCI, checkLinks, checkSkill, checkTasks, read } from './guide.mjs';

const skill = '.agents/skills/maintain-docs/SKILL.md';
const home = read('README.md');
const agents = read('AGENTS.md');
function routes(readme) {
  return {
    '接入新库或调整示例': { 入口: ['接入文档', skill] },
    '定位站点实现': { 入口: ['源码地图', readme + '#源码地图'] },
    '启动文档站': { 入口: ['本地启动', readme + '#本地启动'] },
    '只运行检查': { 入口: ['验证', readme + '#验证'] },
  };
}
const tasks = routes('README.md');

test('首页、根指引和仓内技能按任务直达正确入口', () => {
  checkLinks('AGENTS.md');
  checkLinks('README.md');
  checkTasks('AGENTS.md', agents, tasks);
  checkTasks('README.md', home, routes(''));
  checkSkill(skill, {
    '源码地图': '../../../README.md#源码地图',
    '同步脚本': '../../../scripts/sync.mjs',
    '站点配置': '../../../rspress.config.mjs',
    '验证': '../../../README.md#验证',
    '入口测试': '../../../tests/entries.test.mjs',
    '站点测试': '../../../tests/site.test.mjs',
  }, /接入|同步|预览/);
});

test('源码地图区分站点行为与维护入口的验证方式', () => {
  checkTasks('README.md', home, {
    '同步库资料': { 维护源: ['scripts/sync.mjs', 'src/ModelCatalog.tsx', 'src/GuideTools.tsx'], 验证: ['tests/site.test.mjs'] },
    '修改导航与搜索': {
      维护源: ['rspress.config.mjs', 'theme/index.tsx', 'src/IconSearch.tsx', 'src/DocLayout.tsx'],
      验证: ['tests/site.test.mjs'],
    },
    '修改图标预览': {
      维护源: ['src/Gallery.tsx', 'src/icons.ts', 'src/keywords.ts', 'src/site.css'],
      验证: ['tests/site.test.mjs'],
    },
    '调整维护入口与 CI': { 维护源: ['AGENTS.md', '.github/workflows/check.yml', 'tests/guide.mjs'], 验证: ['tests/entries.test.mjs'] },
  });
});

test('互换两个有效入口、将链接藏入示例或追加同名错链都会失败', () => {
  const develop = '[接入文档](' + skill + ')';
  const verify = '[验证](README.md#验证)';
  const check = (first, second, extra = '') => checkTasks('AGENTS.md',
    '| 入口 | 任务 |\n|---|---|\n| ' + first + ' | **接入新库或调整示例** |\n| ' + second + ' | 只运行检查 |\n\n' + extra,
    { '接入新库或调整示例': tasks['接入新库或调整示例'], '只运行检查': tasks['只运行检查'] });
  check('[接入文档][dev]', verify, '[dev]: <' + skill + '>');
  assert.throws(() => check(verify, develop), /接入新库或调整示例/);
  assert.throws(() => check('', verify, '```md\n' + develop + '\n```'), /接入新库或调整示例/);
  assert.throws(() => check('<!-- ' + develop + ' -->', verify), /接入新库或调整示例/);
  assert.throws(() => check(develop, verify, '[接入文档](README.md#验证)'), /入口重复/);
  assert.throws(() => checkLinks('README.md', home.replace('src/IconSearch.tsx', 'src/Missing.tsx')), /Missing.tsx/);
  assert.throws(() => checkLinks(skill, read(skill).replace('scripts/sync.mjs', 'scripts/absent.mjs')), /absent.mjs/);
});

test('本地与 CI 从 website 运行完整站点构建、类型检查和测试', () => {
  const workflow = read('.github/workflows/check.yml');
  const pkg = JSON.parse(read('package.json'));
  const verify = (yaml, doc = home) => checkCI(doc, yaml, pkg, 'website', ['npm ci', 'npm test']);
  const steps = verify(workflow);
  assert(steps.some(s => s.with?.repository === 'unif-design/icons' && s.with.path === 'icons'));
  assert.match(pkg.scripts.test, /^npm run build && tsc --noEmit && node --test /);
  assert.throws(() => verify(workflow.replace(/npm (run )?test\b/, 'npm test -- --test-only')), /CI 的安装和测试范围/);
  assert.throws(() => verify(workflow.replace('working-directory: website', 'working-directory: icons')), /CI 的安装和测试范围/);
  assert.throws(() => verify(workflow, home.replace(/npm (run )?test\b/, 'node --test tests/site.test.mjs')), /README.md 的安装和测试范围/);
});
