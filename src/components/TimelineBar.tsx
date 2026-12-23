import { useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { HistoricalPeriod, HistoricalRecord, QuerySummaryCounts, YearInterval } from '../../shared/types.js';

interface TimelineBarProps {
  readonly allRecords: readonly HistoricalRecord[];
  readonly periods: readonly HistoricalPeriod[];
  readonly manualYearRange: readonly [number, number] | null;
  readonly selectedPeriodIds: readonly string[];
  readonly effectiveIntervals: readonly YearInterval[];
  readonly counts: QuerySummaryCounts;
  readonly onChangeYearRange: (range: readonly [number, number]) => void;
  readonly onTogglePeriod: (periodId: string) => void;
  readonly onReset: () => void;
}

const DOMAIN_MIN = 1700;
const DOMAIN_MAX = 1925;
const SVG_W = 760;
const SVG_H = 68;
const PAD_X = 14;
const PLOT_BOTTOM = 50;

export function TimelineBar({
  allRecords,
  periods,
  manualYearRange,
  selectedPeriodIds,
  effectiveIntervals,
  counts,
  onChangeYearRange,
  onTogglePeriod,
  onReset,
}: TimelineBarProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragMode, setDragMode] = useState<'start' | 'end' | null>(null);
  const dragRef = useRef<{ mode: 'start' | 'end'; initMin: number; initMax: number } | null>(null);

  const yearMin = manualYearRange ? manualYearRange[0] : 1797;
  const yearMax = manualYearRange ? manualYearRange[1] : 1921;

  const xOf = (yr: number) =>
    PAD_X + ((yr - DOMAIN_MIN) / (DOMAIN_MAX - DOMAIN_MIN)) * (SVG_W - PAD_X * 2);

  const yearOfX = (svgX: number) => {
    const ratio = (svgX - PAD_X) / (SVG_W - PAD_X * 2);
    const raw = DOMAIN_MIN + ratio * (DOMAIN_MAX - DOMAIN_MIN);
    return Math.max(DOMAIN_MIN, Math.min(DOMAIN_MAX, Math.round(raw)));
  };

  const clientXToYear = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return yearMin;
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = 0;
      return yearOfX(pt.matrixTransform(ctm.inverse()).x);
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return yearMin;
    return yearOfX(((clientX - rect.left) / rect.width) * SVG_W);
  };

  // 5-year density bins across full 1700–1925 span (no 1795 clamping!)
  const bins = useMemo(() => {
    const step = 5;
    const map = new Map<number, number>();
    for (let y = DOMAIN_MIN; y <= DOMAIN_MAX; y += step) map.set(y, 0);
    for (const r of allRecords) {
      if (r.kind !== 'route' && r.kind !== 'marker') continue;
      const rawStart = r.temporal.start?.minDay?.slice(0, 4);
      if (!rawStart) continue;
      const yr = Number(rawStart);
      if (yr >= DOMAIN_MIN && yr <= DOMAIN_MAX) {
        const bucket = DOMAIN_MIN + Math.floor((yr - DOMAIN_MIN) / step) * step;
        map.set(bucket, (map.get(bucket) ?? 0) + 1);
      }
    }
    const entries = [...map.entries()].map(([year, count]) => ({ year, count }));
    const maxCount = Math.max(1, ...entries.map((e) => e.count));
    return { entries, maxCount };
  }, [allRecords]);

  const startDrag = (mode: 'start' | 'end', e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = { mode, initMin: yearMin, initMax: yearMax };
    setDragMode(mode);
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const state = dragRef.current;
    if (!state) return;
    const yr = clientXToYear(e.clientX);
    if (state.mode === 'start') {
      onChangeYearRange([Math.min(yr, state.initMax), state.initMax]);
    } else {
      onChangeYearRange([state.initMin, Math.max(yr, state.initMin)]);
    }
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragMode(null);
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
  };

  const selX1 = xOf(yearMin);
  const selX2 = xOf(yearMax);
  const isEffectiveEmpty = selectedPeriodIds.length > 0 && effectiveIntervals.length === 0;

  return (
    <footer
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(255,255,255,0.96)',
        borderTop: '1px solid var(--border)',
        padding: '8px 14px 10px',
        zIndex: 15,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {periods.map((p) => {
            const active = selectedPeriodIds.includes(p.id);
            return (
              <button
                type="button"
                key={p.id}
                onClick={() => onTogglePeriod(p.id)}
                style={{
                  height: 26,
                  padding: '0 8px',
                  borderRadius: 4,
                  border: active ? '1px solid var(--ink)' : '1px solid var(--border)',
                  background: active ? 'var(--ink)' : '#ffffff',
                  color: active ? '#ffffff' : 'var(--ink)',
                  fontSize: 11.5,
                }}
              >
                {p.id} <span style={{ opacity: 0.72, fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>{p.start}–{p.end}</span>
              </button>
            );
          })}
        </div>

        <span
          style={{
            padding: '2px 8px',
            borderRadius: 4,
            background: isEffectiveEmpty ? '#fdecec' : '#f1f5f9',
            color: isEffectiveEmpty ? 'var(--danger)' : 'var(--ink)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11.5,
          }}
        >
          {isEffectiveEmpty
            ? '当前分期与年份无交集（空区间）'
            : `${yearMin} – ${yearMax}`}
        </span>

        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11.5, color: 'var(--muted)' }}>
          <span>
            路线 <strong style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}>{counts.routeRecords}</strong>
            （可绘折线 <strong style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}>{counts.drawablePolylines}</strong>）
          </span>
          <span>
            地标 <strong style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}>{counts.markerRecords}</strong>
          </span>
          <span>
            地图可见 <strong style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}>{counts.mapVisibleCount}</strong>
          </span>
          <button
            type="button"
            onClick={onReset}
            style={{
              height: 24,
              padding: '0 8px',
              border: '1px solid var(--border)',
              borderRadius: 4,
              background: '#ffffff',
              color: 'var(--muted)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
            }}
          >
            <RotateCcw size={11} /> 重置默认
          </button>
        </div>
      </div>

      {/* Direct-handle SVG timeline (Q08.01 user confirmed: vertical handles only, no redundant sliders) */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        onPointerMove={onMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          width: '100%',
          height: 62,
          background: '#f8fafc',
          border: '1px solid var(--border)',
          borderRadius: 4,
          display: 'block',
          cursor: dragMode ? 'ew-resize' : 'default',
          userSelect: 'none',
          touchAction: 'none',
        }}
      >
        <title>路线与地标时间分布，已选 {yearMin} 至 {yearMax} 年</title>
        <rect
          x={selX1}
          y={0}
          width={Math.max(4, selX2 - selX1)}
          height={PLOT_BOTTOM}
          fill="#e2e8f0"
          opacity={0.7}
        />

        {bins.entries.map((b) => {
          const x = xOf(b.year);
          const h = (b.count / bins.maxCount) * (PLOT_BOTTOM - 8);
          const inRange = b.year >= yearMin && b.year <= yearMax;
          return (
            <rect
              key={b.year}
              x={x}
              y={PLOT_BOTTOM - h}
              width={11}
              height={Math.max(0, h)}
              rx={1}
              fill={inRange ? '#25589c' : '#cbd5e1'}
              opacity={inRange ? 0.85 : 0.5}
            />
          );
        })}

        {/* Left vertical handle */}
        <g onPointerDown={(e) => startDrag('start', e)} style={{ cursor: 'ew-resize' }}>
          <rect x={selX1 - 8} y={0} width={16} height={PLOT_BOTTOM} fill="transparent" />
          <line x1={selX1} y1={0} x2={selX1} y2={PLOT_BOTTOM} stroke="#1d242b" strokeWidth={2} />
          <rect x={selX1 - 4} y={PLOT_BOTTOM / 2 - 11} width={8} height={22} rx={2} fill="#1d242b" />
        </g>

        {/* Right vertical handle */}
        <g onPointerDown={(e) => startDrag('end', e)} style={{ cursor: 'ew-resize' }}>
          <rect x={selX2 - 8} y={0} width={16} height={PLOT_BOTTOM} fill="transparent" />
          <line x1={selX2} y1={0} x2={selX2} y2={PLOT_BOTTOM} stroke="#1d242b" strokeWidth={2} />
          <rect x={selX2 - 4} y={PLOT_BOTTOM / 2 - 11} width={8} height={22} rx={2} fill="#1d242b" />
        </g>

        <line x1={0} y1={PLOT_BOTTOM} x2={SVG_W} y2={PLOT_BOTTOM} stroke="#dfe3e8" strokeWidth={1} />
        {[1717, 1760, 1800, 1840, 1880, 1920].map((yr) => (
          <text
            key={yr}
            x={xOf(yr)}
            y={SVG_H - 4}
            fontSize={10}
            fill="#64748b"
            textAnchor="middle"
            fontFamily="var(--font-mono)"
          >
            {yr}
          </text>
        ))}
      </svg>
    </footer>
  );
}
