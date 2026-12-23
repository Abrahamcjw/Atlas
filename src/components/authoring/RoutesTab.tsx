import { MapPin, Trash2 } from 'lucide-react';
import type { AuthoringPlace, AuthoringRoute } from '../../../shared/index.js';
import type { DerivedDraftRoute, DraftStopInput } from './authoringHelpers.js';
import {
  buttonStyle,
  cardStyle,
  cardTitleStyle,
  emptyHintStyle,
  inputStyle,
  itemCardStyle,
} from './authoringStyles.js';

export interface RouteFormDraft {
  readonly name: string;
  readonly startYear: string;
  readonly endYear: string;
  readonly connectionText: string;
}

interface RoutesTabProps {
  readonly places: readonly AuthoringPlace[];
  readonly routes: readonly AuthoringRoute[];
  readonly draftStops: readonly DraftStopInput[];
  readonly routeDraft: RouteFormDraft;
  readonly derivedRoute: DerivedDraftRoute;
  readonly busy: boolean;
  readonly onRouteDraftChange: (patch: Partial<RouteFormDraft>) => void;
  readonly onAppendStop: (placeId: string) => void;
  readonly onUpdateDraftStop: (index: number, patch: Partial<DraftStopInput>) => void;
  readonly onRemoveStop: (index: number) => void;
  readonly onSaveRoute: () => void;
  readonly onDeleteRoute: (route: AuthoringRoute) => void;
}

export function RoutesTab({
  places,
  routes,
  draftStops,
  routeDraft,
  derivedRoute,
  busy,
  onRouteDraftChange,
  onAppendStop,
  onUpdateDraftStop,
  onRemoveStop,
  onSaveRoute,
  onDeleteRoute,
}: RoutesTabProps) {
  const fieldStyle = inputStyle('default');
  const compactFieldStyle = inputStyle('compact');
  const saveDisabled = !routeDraft.name.trim() || draftStops.length === 0;

  return (
    <>
      {/* Quick place picker & Route builder */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>1. 点选地点加入途经顺序（不填日期也可自动连线）</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
          {places.map((p) => (
            <button
              key={p.placeId}
              type="button"
              onClick={() => onAppendStop(p.placeId)}
              style={buttonStyle('secondary')}
            >
              <MapPin size={11} color="#25589c" /> {p.name}
              {!p.coordinates ? '（待补）' : ''}
            </button>
          ))}
        </div>

        {draftStops.length === 0 ? (
          <div style={emptyHintStyle}>点击上方地点按钮或地图蓝点，按行程顺序添加至少 2 站。</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
            {draftStops.map((s, idx) => (
              <div key={s.clientKey} style={itemCardStyle('compact')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <strong>
                    第 {idx + 1} 站：{s.placeName}
                  </strong>
                  <button
                    type="button"
                    aria-label={`移除第 ${idx + 1} 站`}
                    onClick={() => onRemoveStop(idx)}
                    style={buttonStyle('icon')}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                  <input
                    type="text"
                    value={s.rawCoordsText}
                    onChange={(e) => onUpdateDraftStop(idx, { rawCoordsText: e.target.value })}
                    placeholder="史料原坐标（可选，如 64.4167, 39.7667）"
                    style={compactFieldStyle}
                  />
                  <input
                    type="text"
                    value={s.arrivalDateRaw}
                    onChange={(e) => onUpdateDraftStop(idx, { arrivalDateRaw: e.target.value })}
                    placeholder="到访日期（可选，留空可连线）"
                    style={compactFieldStyle}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="text"
            value={routeDraft.name}
            onChange={(e) => onRouteDraftChange({ name: e.target.value })}
            placeholder="路线名称，如：1820 梅延多夫使团赴布哈拉"
            style={fieldStyle}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <input
              type="number"
              value={routeDraft.startYear}
              onChange={(e) => onRouteDraftChange({ startYear: e.target.value })}
              placeholder="起始年（可选，如 1820）"
              style={fieldStyle}
            />
            <input
              type="number"
              value={routeDraft.endYear}
              onChange={(e) => onRouteDraftChange({ endYear: e.target.value })}
              placeholder="结束年（可选，如 1821）"
              style={fieldStyle}
            />
          </div>
          <input
            type="text"
            value={routeDraft.connectionText}
            onChange={(e) => onRouteDraftChange({ connectionText: e.target.value })}
            placeholder="简要脉络说明（可选）"
            style={fieldStyle}
          />
          <button
            type="button"
            disabled={busy || saveDisabled}
            onClick={onSaveRoute}
            style={buttonStyle('primaryBlock', saveDisabled)}
          >
            保存路线到库（{derivedRoute.resolvedStopCount} 站已定位
            {derivedRoute.isDrawablePolyline ? ' · 自动连线' : ''}）
          </button>
        </div>
      </section>

      {/* Saved Routes List */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>2. 已保存的路线（{routes.length} 条）</div>
        {routes.length === 0 ? (
          <div style={emptyHintStyle}>尚无自建路线。按上方步骤点选地点保存后，刷新页面仍会保留。</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {routes.map((r) => (
              <div key={r.routeUid} data-route-card={r.name} style={itemCardStyle('default')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{r.name}</strong>
                  <button type="button" onClick={() => onDeleteRoute(r)} style={buttonStyle('dangerCompact')}>
                    <Trash2 size={11} /> 删除
                  </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                  途经：{r.stops.map((s) => s.placeName).join(' → ') || '暂无站序'}
                  {r.needsGeometryReview ? ' · 建议复核手工曲线端点' : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
