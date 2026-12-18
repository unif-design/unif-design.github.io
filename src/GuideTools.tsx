import { useEffect, useState } from 'react';

export function GuideTools({ slug }: { slug: string }) {
  const [status, setStatus] = useState('');
  const whole = slug === 'usage';
  const href = '/icons/' + slug + '.md';
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2400);
    return () => clearTimeout(timer);
  }, [status]);
  if (import.meta.env.SSG_MD) return null;

  async function copy() {
    try {
      const response = await fetch(href);
      const text = await response.text();
      if (!response.ok || !text.includes(whole ? '# 图标使用指南' : '# Unif Icons')) throw new Error('Markdown unavailable');
      await navigator.clipboard.writeText(text);
      setStatus(whole ? '已复制完整指南' : '已复制本端指南');
    } catch {
      setStatus('请打开 Markdown 手动复制');
    }
  }
  return (
    <div className="guide-tools rp-not-doc">
      <button onClick={copy} aria-live="polite">{status || (whole ? '复制完整指南给 AI' : '复制本端指南给 AI')}</button>
      {whole ? <>
        <a href="/llms.txt" target="_blank" rel="noopener">AI 索引 ↗</a>
        <a href="/llms-full.txt" target="_blank" rel="noopener">完整文档 ↗</a>
      </> : <a href={href} target="_blank" rel="noopener">查看 Markdown ↗</a>}
    </div>
  );
}
