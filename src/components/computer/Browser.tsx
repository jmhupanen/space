import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { useExperience } from '../experience/store';
import { destination, home, initialHistory, navigate } from './navigation';
import bridge from './browser-frame.js?raw';
import './browser.css';

interface Page {
  history: typeof initialHistory;
  html: string | null;
}

// Keep the request and its result above Drei's keyed Html, which remounts on mode changes.
export function useBrowser(open: boolean) {
  const [history, go] = useReducer(navigate, initialHistory);
  const [page, setPage] = useState<Page>();
  const scroll = useRef<{ revision: number; top: number } | null>(null);
  const url = history.urls[history.index];

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let disposed = false;
    async function load() {
      try {
        const response = await fetch(url, {
          signal: controller.signal, credentials: 'omit', cache: 'no-cache', referrerPolicy: 'no-referrer',
        });
        if (!response.ok || !destination(response.url)?.internal ||
            !response.headers.get('content-type')?.includes('text/html')) throw new Error('Unavailable');
        const html = await response.text();
        if (!html.trim()) throw new Error('Empty page');
        if (!disposed) setPage({ history, html });
      } catch {
        if (!disposed) setPage({ history, html: null });
      } finally {
        clearTimeout(timer);
      }
    }
    void load();
    return () => {
      disposed = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [open, history, url]);

  return { history, url, go, page: page?.history === history ? page : undefined, scroll };
}

function documentSource(url: string, html: string, top?: number) {
  const base = document.createElement('base');
  base.href = url;
  if (top !== undefined) base.dataset.position = String(top);
  // Install the bridge before site scripts, without granting access to the parent origin.
  const head = '<meta name="referrer" content="no-referrer">' + base.outerHTML +
    '<script>' + bridge + '</script>';
  return /<head\b[^>]*>/i.test(html)
    ? html.replace(/<head\b[^>]*>/i, tag => tag + head)
    : '<!doctype html>' + head + html;
}

type Props = ReturnType<typeof useBrowser> & { active: boolean; onFocus: () => void };

export default function Browser({ history, url, go, page, scroll, active, onFocus }: Props) {
  const frame = useRef<HTMLIFrameElement>(null);
  const address = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!frame.current || !page?.html) return;
    const saved = scroll.current;
    frame.current.srcdoc = documentSource(url, page.html,
      saved?.revision === history.revision ? saved.top : undefined);
  }, [page, url, history, scroll]);

  function visit(value: string) {
    const target = destination(value, url);
    if (!target) {
      address.current?.setCustomValidity('Enter an HTTP or HTTPS address.');
      address.current?.reportValidity();
      return;
    }
    if (target.internal) go(target.href);
    else {
      window.open(target.href, '_blank', 'noopener,noreferrer');
      if (address.current) address.current.value = url;
    }
  }

  useEffect(() => {
    if (!active) return;
    function receive(event: MessageEvent) {
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== 'null') return;
      const { type, value } = event.data ?? {};
      if (type === 'focus') onFocus();
      if (type === 'escape') useExperience.getState().leave();
      if (type === 'scroll' && Number.isFinite(value)) {
        scroll.current = { revision: history.revision, top: value };
      }
      if (type === 'link' && typeof value === 'string' && navigator.userActivation.isActive) visit(value);
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  });

  return (
    <>
      <form className="browser-toolbar" onSubmit={event => {
        event.preventDefault();
        visit(address.current!.value);
      }}>
        <button type="button" title="Back" disabled={!history.index} onClick={() => go(-1)}>←</button>
        <button type="button" title="Forward" disabled={history.index === history.urls.length - 1}
          onClick={() => go(1)}>→</button>
        <button type="button" title="Refresh" onClick={() => go(0)}>↻</button>
        <button type="button" title="Home" onClick={() => go(home)}>⌂</button>
        <input key={history.revision} ref={address} aria-label="Address" defaultValue={url}
          spellCheck={false} onFocus={event => event.target.select()}
          onChange={event => event.target.setCustomValidity('')} />
      </form>
      {!page ? <div className="browser-status" role="status">Loading…</div> :
        page.html === null ? (
          <div className="browser-status" role="alert">
            Couldn’t load this page.
            <button onClick={() => go(0)}>Try again</button>
          </div>
        ) : <iframe ref={frame} title="Web page" sandbox="allow-scripts" />}
    </>
  );
}
