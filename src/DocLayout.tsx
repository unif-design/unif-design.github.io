import { usePage } from '@rspress/core/runtime';
import { DocLayout as RspressDoc, Link, parseInlineMarkdownText, useLinkNavigate } from '@rspress/core/theme-original';
import type { DocLayoutProps } from '@rspress/core/theme-original';
import type { Header } from '@rspress/core';
import { useEffect, useRef, useState } from 'react';

// 只跟踪已经读到的标题，避免下一平台的标题刚进入视口就切换目录。
function useReadingPosition(headers: Header[]) {
  const [position, setPosition] = useState(-1);
  useEffect(() => {
    function update() {
      const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 8;
      const next = headers.findIndex(h => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) > top);
      setPosition((next === -1 ? headers.length : next) - 1);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headers]);
  return position;
}

function Menu({ title, items, current, side }: {
  title: string; items: Header[]; current?: Header; side: 'left' | 'right';
}) {
  const navigate = useLinkNavigate();
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const menu = nav.current;
    const link = menu?.querySelector<HTMLElement>('[aria-current]');
    if (!menu || !link || !menu.clientHeight) return;
    if (link.offsetTop < menu.scrollTop || link.offsetTop + link.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = link.offsetTop - menu.clientHeight / 2;
    }
  }, [current]);

  return (
    <nav className={'doc-menu doc-menu-' + side} aria-label={title} ref={nav}>
      <strong>{title}</strong>
      {items.map(item => (
        <Link key={item.id} href={'#' + item.id} aria-current={current === item ? 'location' : undefined}>
          {parseInlineMarkdownText(item.text)}
        </Link>
      ))}
      <select aria-label={title} value={current?.id ?? ''} onChange={e => navigate('#' + e.target.value)}>
        <option value="" disabled>{title}</option>
        {items.map(item => <option key={item.id} value={item.id}>{parseInlineMarkdownText(item.text)}</option>)}
      </select>
    </nav>
  );
}

export function DocLayout(props: DocLayoutProps) {
  const { page } = usePage();
  const menu = page.frontmatter.sectionMenu;
  if (import.meta.env.SSG_MD || !menu) return <RspressDoc {...props} />;
  return <SectionLayout key={page.routePath} headers={page.toc} guide={menu === 'platforms'}>
    <RspressDoc {...props} />
  </SectionLayout>;
}

function SectionLayout({ headers, guide, children }: {
  headers: Header[]; guide: boolean; children: React.ReactNode;
}) {
  const position = useReadingPosition(headers);
  const sections = headers.filter(h => h.depth === 2);
  const active = headers.slice(0, position + 1).filter(h => h.depth === 2).at(-1);
  const section = active ?? sections[0];
  const next = sections[sections.indexOf(section) + 1];
  const steps = headers.slice(headers.indexOf(section) + 1, next && headers.indexOf(next)).filter(h => h.depth === 3);
  return (
    <div className={'doc-sections ' + (guide ? 'guide' : 'changes')}>
      <Menu side="left" title={guide ? '接入平台' : '版本列表'} items={sections} current={guide ? active : section} />
      {guide && section && <Menu side="right" title={parseInlineMarkdownText(section.text) + ' · 接入步骤'}
        items={steps} current={steps.find(step => step === headers[position])} />}
      {children}
    </div>
  );
}
