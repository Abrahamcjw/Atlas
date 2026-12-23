import { Edit3, Link2, Plus, Search, Trash2 } from 'lucide-react';
import type {
  AuthoringPlace,
  GeoPosition,
  PlaceMatchResult,
  PlaceReferenceItem,
} from '../../../shared/index.js';
import {
  buttonStyle,
  cardStyle,
  cardTitleStyle,
  inputStyle,
  itemCardStyle,
} from './authoringStyles.js';

export interface NewPlaceDraft {
  readonly name: string;
  readonly nameEn: string;
  readonly aliases: string;
  readonly coordsText: string;
}

export interface EditPlaceDraft {
  readonly placeId: string;
  readonly coordsText: string;
  readonly notes: string;
}

export interface InspectedPlaceState {
  readonly place: AuthoringPlace;
  readonly references: readonly PlaceReferenceItem[];
}

interface PlacesTabProps {
  readonly places: readonly AuthoringPlace[];
  readonly placeQuery: string;
  readonly placeMatch: PlaceMatchResult;
  readonly newPlaceDraft: NewPlaceDraft;
  readonly pendingCoords: GeoPosition | null;
  readonly editDraft: EditPlaceDraft | null;
  readonly inspectedPlace: InspectedPlaceState | null;
  readonly busy: boolean;
  readonly onPlaceQueryChange: (query: string) => void;
  readonly onNewPlaceDraftChange: (patch: Partial<NewPlaceDraft>) => void;
  readonly onClearPendingCoords: () => void;
  readonly onCreatePlace: () => void;
  readonly onStartEditPlace: (place: AuthoringPlace) => void;
  readonly onEditDraftChange: (patch: Partial<EditPlaceDraft>) => void;
  readonly onCancelEditPlace: () => void;
  readonly onSaveEditPlace: (place: AuthoringPlace) => void;
  readonly onInspectPlace: (place: AuthoringPlace) => void;
  readonly onCloseInspectedPlace: () => void;
  readonly onDeletePlace: (place: AuthoringPlace) => void;
  readonly onAppendStopAndSwitchToRoutes: (placeId: string) => void;
}

export function PlacesTab({
  places,
  placeQuery,
  placeMatch,
  newPlaceDraft,
  pendingCoords,
  editDraft,
  inspectedPlace,
  busy,
  onPlaceQueryChange,
  onNewPlaceDraftChange,
  onClearPendingCoords,
  onCreatePlace,
  onStartEditPlace,
  onEditDraftChange,
  onCancelEditPlace,
  onSaveEditPlace,
  onInspectPlace,
  onCloseInspectedPlace,
  onDeletePlace,
  onAppendStopAndSwitchToRoutes,
}: PlacesTabProps) {
  const visiblePlaces = placeQuery.trim() ? placeMatch.candidates : places;
  const fieldStyle = inputStyle('default');

  return (
    <>
      {/* New Place Form */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>新建地点（仅地名必填，坐标可先留空后补）</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="text"
            value={newPlaceDraft.name}
            onChange={(e) => onNewPlaceDraftChange({ name: e.target.value })}
            placeholder="地名，如：赫拉特、希瓦"
            style={fieldStyle}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <input
              type="text"
              value={newPlaceDraft.nameEn}
              onChange={(e) => onNewPlaceDraftChange({ nameEn: e.target.value })}
              placeholder="外文名（可选，如 Herat）"
              style={fieldStyle}
            />
            <input
              type="text"
              value={newPlaceDraft.aliases}
              onChange={(e) => onNewPlaceDraftChange({ aliases: e.target.value })}
              placeholder="历史别名（逗号分隔）"
              style={fieldStyle}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input
              type="text"
              value={pendingCoords ? `${pendingCoords[0]}, ${pendingCoords[1]}` : newPlaceDraft.coordsText}
              onChange={(e) => {
                if (pendingCoords) onClearPendingCoords();
                onNewPlaceDraftChange({ coordsText: e.target.value });
              }}
              placeholder="经度, 纬度（可选，或点击左侧地图拾取）"
              style={fieldStyle}
            />
            <button
              type="button"
              disabled={busy || !newPlaceDraft.name.trim()}
              onClick={onCreatePlace}
              style={buttonStyle('primary')}
            >
              <Plus size={12} /> 存入地点库
            </button>
          </div>
        </div>
      </section>

      {/* Search & Disambiguation (Q19.01) */}
      <section style={cardStyle('default')}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Search size={13} color="#64748b" />
          <input
            type="text"
            value={placeQuery}
            onChange={(e) => onPlaceQueryChange(e.target.value)}
            placeholder="按中文、英文、俄文或别名查找已有地点…"
            style={fieldStyle}
          />
        </div>
        {placeQuery.trim() && (
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
            {placeMatch.status === 'exact_match' && placeMatch.exactPlace
              ? `已精确匹配到「${placeMatch.exactPlace.name}」，可直接复用，无需重复建点。`
              : placeMatch.status === 'ambiguous'
                ? `找到 ${placeMatch.candidates.length} 个相近词条，请核对后选择复用或新建。`
                : '地点库暂无此词条，可在上方直接新建。'}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {visiblePlaces.map((p) => (
            <div key={p.placeId} data-place-card={p.name} style={itemCardStyle('default')}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <div>
                  <strong>{p.name}</strong>
                  {p.nameEn && <span style={{ color: 'var(--muted)', marginLeft: 5 }}>{p.nameEn}</span>}
                  {!p.coordinates && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontSize: 10.5,
                        padding: '1px 5px',
                        borderRadius: 3,
                        background: '#fef3c7',
                        color: '#92400e',
                      }}
                    >
                      待补坐标
                    </span>
                  )}
                </div>
                <span style={{ fontSize: 11, color: 'var(--muted)' }}>引用 {p.referenceCount}</span>
              </div>

              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                {p.coordinates
                  ? `坐标：${p.coordinates[0]}, ${p.coordinates[1]}`
                  : '暂无坐标（不显示在地图上，可先建关联）'}
                {p.aliases.length > 0 ? ` · 别名：${p.aliases.join('、')}` : ''}
              </div>

              {editDraft?.placeId === p.placeId ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
                  <input
                    type="text"
                    value={editDraft.coordsText}
                    onChange={(e) => onEditDraftChange({ coordsText: e.target.value })}
                    placeholder="经度, 纬度（留空则标为待补坐标）"
                    style={fieldStyle}
                  />
                  <input
                    type="text"
                    value={editDraft.notes}
                    onChange={(e) => onEditDraftChange({ notes: e.target.value })}
                    placeholder="考证备注（可选）"
                    style={fieldStyle}
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSaveEditPlace(p)}
                      style={buttonStyle('primary')}
                    >
                      保存修改
                    </button>
                    <button type="button" onClick={onCancelEditPlace} style={buttonStyle('secondary')}>
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  <button
                    type="button"
                    onClick={() => onAppendStopAndSwitchToRoutes(p.placeId)}
                    style={buttonStyle('secondary')}
                  >
                    + 加为途经站
                  </button>
                  <button type="button" onClick={() => onStartEditPlace(p)} style={buttonStyle('secondary')}>
                    <Edit3 size={11} /> {p.coordinates ? '改坐标' : '补坐标'}
                  </button>
                  <button type="button" onClick={() => onInspectPlace(p)} style={buttonStyle('secondary')}>
                    <Link2 size={11} /> 查关联
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDeletePlace(p)}
                    style={buttonStyle('danger')}
                  >
                    <Trash2 size={11} /> 删除
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Cross-Referenced Reverse Lookup Panel */}
      {inspectedPlace && (
        <section style={cardStyle('highlight')}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <strong style={{ fontSize: 12 }}>「{inspectedPlace.place.name}」的反向关联清单</strong>
            <button type="button" onClick={onCloseInspectedPlace} style={buttonStyle('secondaryCompact')}>
              收起
            </button>
          </div>
          {inspectedPlace.references.length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>目前暂无路线或出处引用此地点。</div>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5 }}>
              {inspectedPlace.references.map((ref) => (
                <li key={ref.id} style={{ marginBottom: 3 }}>
                  {ref.summary}
                  {ref.rawCoords ? ` · 史料原始坐标 (${ref.rawCoords[0]}, ${ref.rawCoords[1]})` : ''}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
