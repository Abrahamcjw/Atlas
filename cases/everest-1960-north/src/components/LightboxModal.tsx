import { localAsset } from '../localAsset';
import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import type { GeoMediaItem } from '../data/everestEntities';

interface LightboxModalProps {
  readonly media: GeoMediaItem | null;
  readonly onClose: () => void;
}

export function LightboxModal({ media, onClose }: LightboxModalProps) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [media?.id]);

  useEffect(() => {
    if (!media) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [media, onClose]);

  if (!media) return null;

  const zoomBy = (delta: number) => {
    setScale((prev) => {
      const next = Math.max(1, Math.min(4, Number((prev + delta).toFixed(2))));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  return (
    <div className="lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={media.title}>
      <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
        <header className="lightbox-header">
          <div>
            <div className="lightbox-title">{media.title}</div>
            <div className="lightbox-sub">
              {media.captureYear} · {media.sourceLabel}
            </div>
          </div>
          <div className="lightbox-actions">
            <button type="button" className="icon-btn" onClick={() => zoomBy(-0.5)} title="缩小">
              <Minus size={15} />
            </button>
            <span className="lightbox-zoom-label">{Math.round(scale * 100)}%</span>
            <button type="button" className="icon-btn" onClick={() => zoomBy(0.5)} title="放大">
              <Plus size={15} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setScale(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="还原 100%"
            >
              <RotateCcw size={14} />
            </button>
            <button type="button" className="icon-btn" onClick={onClose} title="关闭">
              <X size={16} />
            </button>
          </div>
        </header>

        <div
          className="lightbox-stage"
          onWheel={(e) => {
            e.preventDefault();
            zoomBy(e.deltaY < 0 ? 0.35 : -0.35);
          }}
          onPointerDown={(e) => {
            if (scale <= 1) return;
            dragRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            setOffset({
              x: dragRef.current.ox + (e.clientX - dragRef.current.x),
              y: dragRef.current.oy + (e.clientY - dragRef.current.y),
            });
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
        >
          <img
            src={localAsset(media.fullUrl)}
            alt={media.title}
            draggable={false}
            className="lightbox-img"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
              cursor: scale > 1 ? 'grab' : 'zoom-in',
            }}
            onClick={() => {
              if (scale === 1) zoomBy(1);
            }}
          />
        </div>

        <footer className="lightbox-footer">
          <p className="lightbox-caption">{media.caption}</p>
          <p className="lightbox-archive-note">{media.archiveNote}</p>
        </footer>
      </div>
    </div>
  );
}
