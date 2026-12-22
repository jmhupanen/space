import { useEffect, useState } from 'react';
import { changeBounds, type AppWindow, type ShortcutLayout } from './windows';
import type { Game } from './minefield';
import { initialFiles } from './files';

interface Session extends ReturnType<typeof initialFiles> {
  terminalHistory?: string[];
  game?: Game;
  windows: AppWindow[];
  shortcuts?: ShortcutLayout;
  wallpaper: string;
}

const initial: Session = { windows: [], ...initialFiles(), wallpaper: 'Dusk' };

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [database, setDatabase] = useState<IDBDatabase>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let db: IDBDatabase | undefined;
    function fallback() {
      if (disposed) return;
      setFailed(true);
      setSession(initial);
    }
    try {
      const open = indexedDB.open('space-desktop', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('sessions');
      open.onerror = fallback;
      open.onsuccess = () => {
        if (disposed) return open.result.close();
        db = open.result;
        const read = db.transaction('sessions').objectStore('sessions').get('current');
        read.onerror = fallback;
        read.onsuccess = () => {
          if (disposed) return;
          setDatabase(open.result);
          const { note, ...saved } = read.result ?? initial;
          saved.windows = (saved.windows ?? []).map((win: AppWindow) => ({
            ...win, bounds: changeBounds(win.bounds, false, 0, 0),
          }));
          setSession(saved.files ? saved : { ...saved, ...initialFiles(note) });
        };
      };
    } catch {
      fallback();
    }
    return () => {
      disposed = true;
      db?.close();
    };
  }, []);

  useEffect(() => {
    if (!database || !session) return;
    const transaction = database.transaction('sessions', 'readwrite');
    transaction.onabort = () => setFailed(true);
    // A new page should never download the game until the user launches it.
    const windows = session.windows.filter(win => win.app !== 'Freedoom');
    transaction.objectStore('sessions').put({ ...session, windows }, 'current');
  }, [database, session]);

  return { session, failed, setSession };
}
