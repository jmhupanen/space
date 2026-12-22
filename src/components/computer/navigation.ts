export const home = 'https://www.juho.page/';

export function destination(input: string, current = home) {
  const value = input.trim();
  if (!value) return;
  try {
    const url = new URL(/^[/?#.]|^[\w+.-]+:(?!\d)/.test(value) ? value : 'https://' + value, current);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return;
    if (['www.juho.page', 'juho.page'].includes(url.hostname) && !url.port) {
      url.protocol = 'https:';
      url.hostname = 'www.juho.page';
    }
    return { href: url.href, internal: url.origin === new URL(home).origin };
  } catch {
    return;
  }
}

export const initialHistory = { urls: [home], index: 0, revision: 0 };

export function navigate(history: typeof initialHistory, action: string | number | null) {
  if (action === null) return { ...initialHistory, revision: history.revision + 1 };
  const { urls, index, revision } = history;
  if (typeof action === 'number') {
    const next = index + action;
    if (next < 0 || next >= urls.length) return history;
    return { urls, index: next, revision: revision + 1 };
  }
  if (action === urls[index]) return { ...history, revision: revision + 1 };
  return { urls: [...urls.slice(0, index + 1), action], index: index + 1, revision: revision + 1 };
}
