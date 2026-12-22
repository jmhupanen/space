import { useEffect, useState } from 'react';
import type { AppWindow } from './windows';
import type { Game } from './minefield';

interface Session {
  game?: Game;
  windows: AppWindow[];
  note: string;
  wallpaper: string;
}

const initial: Session = { windows: [], note: '', wallpaper: 'Dusk' };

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
          setSession(read.result ?? initial);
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
    transaction.objectStore('sessions').put(session, 'current');
  }, [database, session]);

  return { session, failed, setSession };
}
