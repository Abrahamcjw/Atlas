import { useEffect, useRef, useState } from 'react';
import { INITIAL_TIMELINE_BEATS, type TimelineBeat } from './data/everestEntities';
import { validDraft } from '../scripts/validate.mjs';

const KEY = 'everest-1960-north/9f0973e/entries-v1';
type Store = 'loading' | 'server' | 'browser' | 'protected';
type Rows = readonly TimelineBeat[];

export function useDraft() {
  const [rows, setRows] = useState<Rows>(INITIAL_TIMELINE_BEATS);
  const [preview, setPreview] = useState(false);
  const [status, setStatus] = useState('读取草稿中…');
  const [store, setStore] = useState<Store>('loading');
  const [pending, setPending] = useState(false);
  const revision = useRef(0);
  const saving = useRef(false);
  const queued = useRef<Rows | null>(null);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        let data: unknown;
        let mode: Store;
        const r = window.everestOffline || location.protocol === 'file:' ? null : await fetch('/api/draft', {cache:'no-store', signal: AbortSignal.timeout(8000)});
        if (stopped) return;
        if (!r || r.status === 404 || r.headers.get('content-type')?.includes('text/html')) {
          mode = 'browser';
          data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        } else {
          if (!r.ok) throw Error();
          mode = 'server';
          const snapshot = await r.json();
          if (stopped) return;
          if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw Error();
          revision.current = snapshot.revision;
          data = snapshot.rows;
        }
        if (data !== null) {
          if (!validDraft(data)) throw Error();
          setRows(data);
          setPreview(true);
        }
        setStore(mode);
        setStatus(mode === 'server' ? '自动保存到本地项目' : '仅保存在此浏览器');
      } catch {
        if (stopped) return;
        setStore('protected');
        setStatus('无法读取草稿，已保护旧记录。请检查本地服务并刷新');
      }
    }
    void load();
    return () => { stopped = true; };
  }, []);

  useEffect(() => {
    if (!pending) return;
    function warn(e: BeforeUnloadEvent) { e.preventDefault(); e.returnValue = true; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);

  // One in-flight write, one coalesced successor. Never overwrite another tab's edit.
  async function flush() {
    if (saving.current || store !== 'server') return;
    saving.current = true;
    try {
      while (queued.current) {
        const sending = queued.current;
        queued.current = null;
        if (!validDraft(sending)) { setStatus('草稿校验未通过，修改未保存'); return; }
        const r = await fetch('/api/draft', {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ revision: revision.current, rows: sending }),
          signal: AbortSignal.timeout(10000),
        });
        if (r.status === 409) {
          setStore('protected');
          setStatus('其他窗口已更新，修改未保存。请先复制改动再刷新');
          return;
        }
        if (!r.ok) throw Error();
        const result = await r.json();
        if (result.revision !== revision.current + 1) throw Error();
        revision.current = result.revision;
      }
      setPending(false);
      setStatus('已保存到本地项目');
    } catch {
      setStatus('保存失败，修改暂留页面。检查服务后可重试');
    } finally {
      saving.current = false;
    }
  }

  function save(next: Rows) {
    if (store === 'protected' || store === 'loading') return;
    setRows(next);
    setPending(true);
    setPreview(true);
    if (store === 'browser') {
      try {
        if (!validDraft(next)) throw Error();
        localStorage.setItem(KEY, JSON.stringify(next));
        setPending(false);
        setStatus('已保存到此浏览器');
      } catch { setStatus('本机存储或校验失败，修改未保存'); }
      return;
    }
    queued.current = next;
    setStatus('正在保存…');
    void flush();
  }
  return {rows, status, save, store, preview, setPreview, pending};
}
