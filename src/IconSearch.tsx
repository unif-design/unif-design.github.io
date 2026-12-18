import { useLocation, useSearchParams } from '@rspress/core/runtime';
import { IconClose, IconSearch, SvgWrapper } from '@rspress/core/theme-original';
import { useEffect, useRef, useState } from 'react';

// 导航输入框和图标页共用查询参数，刷新或分享链接时保留关键词。
export function useIconFilter() {
  const [params, setParams] = useSearchParams();
  return [params.get('q') ?? '', (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value);
    else next.delete('q');
    setParams(next, { replace: true });
    if (window.scrollY) window.scrollTo(0, 0);
  }] as const;
}

export function Search() {
  const { pathname } = useLocation();
  const inGallery = pathname === '/';
  const [filter, setFilter] = useIconFilter();
  const [draft, setDraft] = useState('');
  const value = inGallery ? filter : draft;
  const update = inGallery ? setFilter : setDraft;
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        (e.target as HTMLElement).closest('input, textarea, select, [contenteditable], dialog')) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  return (
    <form className="search-icons" role="search" action="/" onSubmit={event => {
      if (inGallery) event.preventDefault();
      input.current?.blur();
    }}>
      <label htmlFor="icon-search" aria-label="打开图标搜索"><SvgWrapper icon={IconSearch} /></label>
      <input id="icon-search" ref={input} name="q" aria-label="搜索图标" autoComplete="off" enterKeyHint="search"
        value={value} placeholder={inGallery ? '搜索图标，试试「相机」' : '搜索图标，回车查看'}
        onChange={e => update(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
            update('');
            input.current?.blur();
          }
        }} />
      {value ? <button type="button" aria-label="清空搜索" onClick={() => {
        update('');
        input.current?.focus();
      }}><SvgWrapper icon={IconClose} /></button> : <kbd>/</kbd>}
    </form>
  );
}
