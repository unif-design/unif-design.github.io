// 仅读取仓库文件，不执行文档或工作流中的命令。按 Markdown 结构区分任务入口和示例。
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { marked } from 'marked';
import { parse } from 'yaml';

export const read = file => readFileSync(file, 'utf8');

function links(tokens) {
  const result = [];
  marked.walkTokens(tokens, token => {
    if (token.type === 'link' || token.type === 'image') result.push(token);
  });
  return result;
}

export function checkLinks(file, body = read(file), root = '.') {
  const tokens = marked.lexer(body);
  const entries = links(tokens);
  for (const { href, text } of entries) {
    if (/^https?:\/\//.test(href)) continue;
    const [path, fragment] = decodeURI(href).split('#');
    const target = path ? join(dirname(file), path) : file;
    const where = file + ' [' + text + '] → ' + href;
    assert(!path.startsWith('/') && resolve(target).startsWith(resolve(root) + sep), where);
    const stat = statSync(target, { throwIfNoEntry: false });
    assert(stat?.isDirectory() || stat?.size > 0, where);
    if (fragment) {
      const headings = (target === file ? tokens : marked.lexer(read(target))).filter(t => t.type === 'heading');
      assert(headings.some(h => h.text.trim().toLowerCase().replace(/\s+/g, '-') === fragment), where);
    }
  }
  return entries;
}

// 列名决定链接的职责。只约束关键任务，行序、列序和普通参考资料可以变化。
export function checkTasks(file, body, tasks) {
  const tokens = marked.lexer(body);
  const tables = tokens.filter(t => t.type === 'table');
  const entries = links(tokens);
  const title = cell => cell?.text.replace(/\*\*|__/g, '').trim();
  for (const [task, columns] of Object.entries(tasks)) {
    const matches = tables.flatMap(({ header, rows }) => {
      const names = header.map(title);
      return rows.filter(row => title(row[names.indexOf('任务')]) === task)
        .map(row => Object.fromEntries(row.map((cell, i) => [names[i], cell.tokens])));
    });
    const where = file + ' / ' + task;
    assert.equal(matches.length, 1, where + ' 应有且仅有一行');
    for (const [name, expected] of Object.entries(columns)) {
      const actual = links(matches[0][name] ?? []).filter(t => t.type === 'link');
      if (name === '入口') {
        const [label, href] = expected;
        assert.deepEqual(actual.map(t => [t.text, t.href]), [[label, href]], where + ' / 入口');
        assert.equal(entries.filter(t => t.text === label).length, 1, where + ' / 入口重复');
      } else {
        assert.deepEqual(actual.map(t => t.href).sort(), [...expected].sort(), where + ' / ' + name);
      }
    }
  }
}

export function checkSkill(file, expected, purpose) {
  const body = read(file);
  const header = body.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n/);
  assert(header, file + ' 缺少技能声明');
  const meta = parse(header[1]);
  assert.equal(meta.name, basename(dirname(file)), file);
  assert.match(meta.description, purpose, file);
  const entries = checkLinks(file, body.slice(header[0].length));
  for (const [name, href] of Object.entries(expected)) {
    assert.deepEqual(entries.filter(t => t.text === name).map(t => t.href), [href], file + ' / ' + name);
  }
}

export function checkCI(home, workflow, pkg, cwd, commands) {
  const doc = marked.lexer(home);
  const local = doc.filter(t => t.type === 'code' && /^(sh|bash|shell)$/.test(t.lang))
    .flatMap(t => t.text.split('\n'));
  const config = parse(workflow);
  const job = config.jobs.verify;
  const required = step => (step.if === undefined || step.if === true) && !step['continue-on-error'];
  assert(required(job), 'CI 的 verify 必须执行并报告失败');
  const steps = job.steps.filter(required);
  const node = steps.find(step => step.uses?.startsWith('actions/setup-node@'));
  assert.equal(node?.with?.['node-version-file'], cwd === '.' ? '.nvmrc' : cwd + '/.nvmrc', 'CI 应读取本仓 .nvmrc');
  const workdir = job.defaults?.run?.['working-directory'] ?? config.defaults?.run?.['working-directory'] ?? '.';
  const remote = steps.filter(step => (step['working-directory'] ?? workdir) === cwd)
    .map(step => step.run).filter(Boolean);
  for (const [source, lines] of [['README.md', local], ['CI', remote]]) {
    const selected = lines.map(line => line.trim().replace(/^npm run test$/, 'npm test'))
      .filter(line => /^(npm ci|npm (run )?test\b|node --test\b)/.test(line));
    assert.deepEqual(selected, commands, source + ' 的安装和测试范围');
  }
  assert.match(pkg.scripts.test, /(?:^|&& )node --test (?:\.\/)?tests\/\*\.test\.mjs$/, 'npm test 应运行全部 tests/*.test.mjs');
  return steps;
}
