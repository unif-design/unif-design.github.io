import catalog from './generated/catalog.json';
import { keywords } from './keywords';

const first = ['camera', 'home', 'search', 'user', 'settings', 'bell', 'heart', 'star', 'chat-plus',
  'calendar', 'location', 'image', 'file', 'share', 'download', 'upload', 'mail',
  'phone', 'mic', 'play', 'pause', 'scan', 'qr', 'grid', 'menu', 'copy', 'edit', 'trash',
  'eye', 'lock', 'shield-check', 'filter', 'refresh', 'plus', 'minus', 'check', 'close', 'arrow-left',
  'arrow-right', 'chevron-down', 'chevron-up', 'more-h'];

const rank = new Map(first.map((key, i) => [key, i]));
export const icons = catalog.icons.map(item => {
  const tokens = item.name.split('-').map(word => keywords[word]).filter(Boolean);
  tokens.push(item.component.endsWith('Filled') ? '实心 面性' : '线性 描边');
  return {
    ...item,
    label: item.component.replace(/Outlined$/, ''),
    match: [item.name, item.component, ...tokens].join(' ').toLowerCase(),
  };
}).sort((a, b) => (rank.get(a.name) ?? Infinity) - (rank.get(b.name) ?? Infinity));

export type Icon = typeof icons[number];
export const byName = new Map(icons.map(i => [i.name, i]));
export const version = catalog.version;
export const categories = [
  { title: '全部图标', glyph: 'grid', icons: icons.map(i => i.name) },
  ...catalog.categories.map((group, i) => ({
    ...group, glyph: ['navigation-pointer', 'info', 'edit', 'camera', 'shopping-bag', 'box-list'][i] ?? 'list',
  })),
];

export const platforms = ['React Native', '鸿蒙', '小程序'] as const;
export type Platform = typeof platforms[number];

export function example(platform: Platform, icon: Icon, size: number, color: string) {
  const name = icon.component;
  if (platform === '小程序') {
    return {
      title: '微信小程序', anchor: '微信小程序',
      reference: '{ "usingComponents": {\n  "u-icon": "@unif/icons/icon/index"\n} }',
      usage: `<u-icon name="${name}"\n  size="${size}" color="${color}" />`,
      referenceLabel: '页面 JSON · 注册一次', usageLabel: '页面 WXML',
      install: catalog.install.miniprogram,
      note: '在微信开发者工具中构建 npm。合并 usingComponents，保留其他组件。颜色用三位或六位十六进制。独立语义用 label。',
    };
  }
  if (platform === '鸿蒙') {
    return {
      title: 'HarmonyOS', anchor: 'harmonyos',
      reference: `import { ${name} } from '@unif/harmony-icons';`,
      usage: `${name}({\n  iconSize: ${size}, iconColor: '${color}'\n})`,
      referenceLabel: 'ETS · 导入', usageLabel: 'ArkUI · build() 内',
      install: catalog.install.harmony,
      note: '在原生 ArkUI 模块目录安装。尺寸为 vp，线宽用 lineWidth，独立语义用 accessibilityLabel。动态名称用 UnifIconName 枚举。',
    };
  }
  return {
    title: 'React Native', anchor: 'react-native',
    reference: `import { ${name} } from '@unif/icons';`,
    usage: `<${name}\n  size={${size}} color="${color}"\n/>`,
    referenceLabel: 'TSX · 导入', usageLabel: 'JSX · 渲染',
    install: catalog.install['react-native'],
    note: '宿主已有兼容的 react-native-svg 时只安装 @unif/icons。包根具名导入，线宽用 strokeWidth。独立语义同时设置 accessible 与 accessibilityLabel。',
  };
}

export function modelText(icon: Icon, sample: ReturnType<typeof example>) {
  const style = icon.component.endsWith('Filled') ? '实心' : '线性';
  const variants = icon.alternative ? '另一种可用风格为 ' + icon.alternative : '仅提供此风格，不要拼接其他后缀';
  return [
    `请在 ${sample.title} 项目中使用 Unif Icons ${version} 的 ${icon.component}（${style}）。${variants}。`,
    catalog.notice + '\n' + sample.install, sample.note,
    '若图标位于有文字的按钮中，由按钮提供读屏名称。',
    sample.referenceLabel, sample.reference, sample.usageLabel, sample.usage,
  ].join('\n\n');
}
