import { useEffect, useRef, useState } from 'react';
import { byName, categories, example, modelText, icons, platforms, version } from './icons';
import type { Icon, Platform } from './icons';
import { ModelCatalog } from './ModelCatalog';
import { useIconFilter } from './IconSearch';

function Glyph({ name, size = 18 }: { name: string; size?: number }) {
  const data = byName.get(name)?.def;
  if (!data) return null;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width={size} height={size}
      viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={data.strokeWidth}
      strokeLinecap="round" strokeLinejoin="round">
      {data.elements.map(({ kind, ...props }, key) => {
        if (kind === 'path') return <path key={key} {...props} />;
        if (kind === 'rect') return <rect key={key} {...props} />;
        return <circle key={key} {...props} />;
      })}
    </svg>
  );
}

function Copy({ value, label, compact = false, ai = false }: { value: string; label: string; compact?: boolean; ai?: boolean }) {
  const [state, setState] = useState('');
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(''), 1700);
    return () => clearTimeout(timer);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState('已复制');
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.style.cssText = 'position:fixed;top:0;opacity:0';
      (document.querySelector('dialog[open]') ?? document.body).append(area);
      area.select();
      setState(document.execCommand('copy') ? '已复制' : '请手动复制');
      area.remove();
    }
  }
  return (
    <button className={compact ? 'tool' : ai ? 'copy-ai' : 'copy-code'} onClick={copy} title={label} aria-label={label}>
      <Glyph name={state === '已复制' ? 'check' : ai ? 'spark' : 'copy'} size={16} />
      <span aria-live="polite" className={compact ? 'tooltip' : ''}>{state || (compact ? '' : label)}</span>
    </button>
  );
}

const colors = ['#EB6E00', '#20252B', '#3766F6', '#00A277', '#8E55E9', '#E34161'];
const initial = { size: 48, color: colors[0] };
function Inspector({ icon, close }: { icon: Icon; close?: () => void }) {
  const [size, setSize] = useState(initial.size);
  const [color, setColor] = useState(initial.color);
  const [platform, setPlatform] = useState<Platform>('React Native');
  const preview = useRef<HTMLDivElement>(null);
  const sample = example(platform, icon, size, color);
  const code = platform === '小程序' ? sample.usage : sample.reference + '\n\n' + sample.usage;
  function download() {
    const svg = preview.current?.querySelector('svg')?.cloneNode(true) as SVGElement;
    svg.setAttribute('color', color);
    svg.removeAttribute('aria-hidden');
    const link = document.createElement('a');
    link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.outerHTML);
    link.download = icon.component + '.svg';
    link.click();
  }
  return (
    <>
      <div className="inspector-title">
        <h2>{icon.component}</h2>
        <Copy value={icon.component} label="复制图标名称" compact />
        {close && <button aria-label="关闭预览" className="tool dismiss" onClick={close}><Glyph name="close" /></button>}
      </div>
      <div className="art" ref={preview} style={{color}}>
        <Glyph name={icon.name} size={size} />
        <span className="variant">{icon.alternative
          ? (icon.component.endsWith('Filled') ? '实心 · 另有线性' : '线性 · 另有实心')
          : icon.component.endsWith('Filled') ? '仅实心' : '仅线性'}</span>
        <button className="tool" title="下载 SVG" aria-label="下载 SVG" onClick={download}><Glyph name="download" size={16} /></button>
      </div>
      <div className="option">
        <label htmlFor={close ? 'm-size' : 'size'}>尺寸</label>
        <input id={close ? 'm-size' : 'size'} type="range" min="12" max="96" step="2" value={size}
          style={{ backgroundSize: ((size - 12) / 84 * 100) + '% 100%' }} onChange={e => setSize(Number(e.target.value))} />
        <output>{size} {platform === '鸿蒙' ? 'vp' : platform === '小程序' ? 'px' : 'dp'}</output>
      </div>
      <div className="option colors">
        <span>颜色</span>
        <div className="swatches">
          {colors.map(hex => <button key={hex} aria-label={hex} title={hex} aria-pressed={hex === color}
            style={{ background: hex }} onClick={() => setColor(hex)} />)}
        </div>
        <label className="custom-color">{color}<input type="color" aria-label="自定义颜色" value={color} onChange={e => setColor(e.target.value.toUpperCase())} /></label>
      </div>
      <div className="usage-heading">
        <h3>使用代码</h3>
        <button className="reset" onClick={() => { setSize(initial.size); setColor(initial.color); }}><Glyph name="refresh" size={14} />重置</button>
      </div>
      <div className="platforms" role="group" aria-label="目标平台">
        {platforms.map(p => <button key={p} aria-pressed={platform === p} onClick={() => setPlatform(p)}>{p}</button>)}
      </div>
      <div className="samples">
        {[[sample.referenceLabel, sample.reference], [sample.usageLabel, sample.usage]].map(([label, text]) => (
          <section key={label}>
            <div className="snippet-title"><span>{label}</span><Copy value={text} label={'复制' + label} compact /></div>
            <pre className="sample"><code>{text.split(/('[^']+'|"[^"]+"|\bimport\b|\bfrom\b|\b\d+\b)/g).map((token, i) =>
              i % 2 ? <span key={i} className={/^['"]/.test(token) ? 'literal' : 'keyword'}>{token}</span> : token)}</code></pre>
          </section>
        ))}
      </div>
      <div className="actions">
        <Copy value={code} label={platform === '小程序' ? '复制 WXML' : '复制代码'} />
        <Copy value={modelText(icon, sample)} label="复制给 AI" ai />
      </div>
      <a className="register" href={'/icons/usage#' + sample.anchor}>{sample.title} 接入教程 <Glyph name="arrow-right" size={14} /></a>
      <p className="note">预览使用共享 SVG，原生效果以设备为准。</p>
    </>
  );
}

export function Gallery() {
  return import.meta.env.SSG_MD ? <ModelCatalog /> : <InteractiveGallery />;
}

function InteractiveGallery() {
  const [category, setCategory] = useState(0);
  const [filter, setFilter] = useIconFilter();
  const [style, setStyle] = useState('');
  const [selected, setSelected] = useState(icons[0]);
  const dialog = useRef<HTMLDialogElement>(null);
  const words = filter.toLowerCase().trim().split(/\s+/);
  const matches = icons.filter(item => item.component.endsWith(style) && words.every(word => item.match.includes(word)));
  const results = categories.map(group => matches.filter(item => group.icons.includes(item.name)));
  const visible = results[category];
  const active = visible.includes(selected) ? selected : visible[0];

  function choose(icon: Icon) {
    setSelected(icon);
    if (window.matchMedia('(max-width: 960px)').matches) dialog.current?.showModal();
  }
  function clear() {
    setCategory(0);
    setFilter('');
    setStyle('');
    document.getElementById('icon-search')?.focus();
  }

  return (
    <div className="icons-page">
      <section className="browser" aria-label="浏览图标">
        <header className="intro">
          <div><h1>图标库</h1><span className="release">v{version}</span></div>
          <p>{icons.length} 个图标 · React Native、HarmonyOS、微信小程序</p>
          <div className="styles">
            <select aria-label="图标风格" value={style} onChange={e => setStyle(e.target.value)}>
              <option value="">全部风格</option><option value="Outlined">线性 ({icons.filter(i => i.component.endsWith('Outlined')).length})</option><option value="Filled">实心 ({icons.filter(i => i.component.endsWith('Filled')).length})</option>
            </select>
            <Glyph name="chevron-down" size={16} />
          </div>
        </header>
        <div className="explore">
          <nav className="groups" aria-label="图标分类">
            {categories.map((group, i) =>
              <button key={group.title} aria-pressed={category === i} onClick={() => {
                setCategory(i);
                if (window.scrollY > 180) window.scrollTo({ top: 0 });
              }}>
                <Glyph name={group.glyph} size={17} />{group.title}<span>{results[i].length}</span>
              </button>)}
          </nav>
          <div>
            <div className="tiles">
              {visible.map(item =>
                <button key={item.name} title={item.component} aria-label={item.component}
                  aria-pressed={item.component === active.component} onClick={() => choose(item)}>
                  <Glyph name={item.name} size={28} /><span>{item.label}</span>
                </button>)}
            </div>
            {!visible.length && <div className="no-match"><Glyph name="search" size={28} />
              <p>当前筛选下没有匹配的图标</p><button onClick={clear}>清除筛选</button></div>}
          </div>
        </div>
      </section>
      <aside className="inspector" hidden={!active}><Inspector icon={active ?? selected} /></aside>
      <dialog ref={dialog} className="inspector sheet" aria-label="图标预览"
        onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
        <div><Inspector icon={active ?? selected} close={() => dialog.current?.close()} /></div>
      </dialog>
    </div>
  );
}
