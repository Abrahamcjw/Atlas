import { Plus, Trash2 } from 'lucide-react';
import type {
  AuthoringCitation,
  AuthoringPlace,
  AuthoringRoute,
  AuthoringSource,
  CitationStance,
  CitationTargetType,
} from '../../../shared/index.js';
import {
  buttonStyle,
  cardStyle,
  cardTitleStyle,
  emptyHintStyle,
  inputStyle,
  itemCardStyle,
} from './authoringStyles.js';

export interface SourceFormDraft {
  readonly title: string;
  readonly author: string;
  readonly year: string;
}

export interface CitationFormDraft {
  readonly targetType: CitationTargetType;
  readonly targetId: string;
  readonly targetField: string;
  readonly sourceId: string;
  readonly locator: string;
  readonly quoteText: string;
  readonly stance: CitationStance;
}

interface CitationsTabProps {
  readonly places: readonly AuthoringPlace[];
  readonly sources: readonly AuthoringSource[];
  readonly routes: readonly AuthoringRoute[];
  readonly citations: readonly AuthoringCitation[];
  readonly allStopsFlat: readonly { readonly stopId: string; readonly label: string }[];
  readonly sourceDraft: SourceFormDraft;
  readonly citationDraft: CitationFormDraft;
  readonly busy: boolean;
  readonly onSourceDraftChange: (patch: Partial<SourceFormDraft>) => void;
  readonly onCitationDraftChange: (patch: Partial<CitationFormDraft>) => void;
  readonly onCreateSource: () => void;
  readonly onAttachCitation: () => void;
  readonly onDeleteCitation: (citationId: string) => void;
}

export function CitationsTab({
  places,
  sources,
  routes,
  citations,
  allStopsFlat,
  sourceDraft,
  citationDraft,
  busy,
  onSourceDraftChange,
  onCitationDraftChange,
  onCreateSource,
  onAttachCitation,
  onDeleteCitation,
}: CitationsTabProps) {
  const fieldStyle = inputStyle('default');

  return (
    <>
      {/* Add Source */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>1. 书目与档案库（现有 {sources.length} 部）</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8 }}>
          <input
            type="text"
            value={sourceDraft.title}
            onChange={(e) => onSourceDraftChange({ title: e.target.value })}
            placeholder="书名或档案卷宗名"
            style={fieldStyle}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: 5 }}>
            <input
              type="text"
              value={sourceDraft.author}
              onChange={(e) => onSourceDraftChange({ author: e.target.value })}
              placeholder="作者（可选）"
              style={fieldStyle}
            />
            <input
              type="text"
              value={sourceDraft.year}
              onChange={(e) => onSourceDraftChange({ year: e.target.value })}
              placeholder="年份"
              style={fieldStyle}
            />
            <button
              type="button"
              disabled={busy || !sourceDraft.title.trim()}
              onClick={onCreateSource}
              style={buttonStyle('primary')}
            >
              <Plus size={12} /> 收录
            </button>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>
          已收录：{sources.map((s) => `${s.title}${s.year ? ` (${s.year})` : ''}`).join('；')}
        </div>
      </section>

      {/* Attach 4-level Citation */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>2. 按具体对象或途经站挂接出处与页码</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <select
              value={citationDraft.targetType}
              onChange={(e) =>
                onCitationDraftChange({
                  targetType: e.target.value as CitationTargetType,
                  targetId: '',
                })
              }
              style={fieldStyle}
            >
              <option value="route_stop">具体途经站</option>
              <option value="route">整条路线</option>
              <option value="place">地点词条</option>
            </select>
            <select
              value={citationDraft.targetField}
              onChange={(e) => onCitationDraftChange({ targetField: e.target.value })}
              style={fieldStyle}
            >
              <option value="">整条记录</option>
              <option value="coordinates">坐标字段</option>
              <option value="arrivalDateRaw">到访时间字段</option>
              <option value="eventsText">经过事件字段</option>
            </select>
          </div>

          <select
            value={citationDraft.targetId}
            onChange={(e) => onCitationDraftChange({ targetId: e.target.value })}
            style={fieldStyle}
          >
            <option value="">— 选择要挂接出处的对象 —</option>
            {citationDraft.targetType === 'place' &&
              places.map((p) => (
                <option key={p.placeId} value={p.placeId}>
                  {p.name}
                </option>
              ))}
            {citationDraft.targetType === 'route' &&
              routes.map((r) => (
                <option key={r.routeUid} value={r.routeUid}>
                  {r.name}
                </option>
              ))}
            {citationDraft.targetType === 'route_stop' &&
              allStopsFlat.map((s) => (
                <option key={s.stopId} value={s.stopId}>
                  {s.label}
                </option>
              ))}
          </select>

          <select
            value={citationDraft.sourceId}
            onChange={(e) => onCitationDraftChange({ sourceId: e.target.value })}
            style={fieldStyle}
          >
            <option value="">— 选择来源书目 —</option>
            {sources.map((s) => (
              <option key={s.sourceId} value={s.sourceId}>
                {s.title} {s.year ? `(${s.year})` : ''}
              </option>
            ))}
          </select>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px', gap: 6 }}>
            <input
              type="text"
              value={citationDraft.locator}
              onChange={(e) => onCitationDraftChange({ locator: e.target.value })}
              placeholder="页码/卷次，如 p. 112"
              style={fieldStyle}
            />
            <select
              value={citationDraft.stance}
              onChange={(e) => onCitationDraftChange({ stance: e.target.value as CitationStance })}
              style={fieldStyle}
            >
              <option value="supporting">支持记载</option>
              <option value="conflicting">史料冲突</option>
              <option value="uncertain">尚待考证</option>
            </select>
          </div>

          <input
            type="text"
            value={citationDraft.quoteText}
            onChange={(e) => onCitationDraftChange({ quoteText: e.target.value })}
            placeholder="原文摘句或说明（可选）"
            style={fieldStyle}
          />

          <button
            type="button"
            disabled={busy || !citationDraft.targetId || !citationDraft.sourceId}
            onClick={onAttachCitation}
            style={buttonStyle('primaryBlock')}
          >
            挂接出处
          </button>
        </div>
      </section>

      {/* Existing Citations */}
      <section style={cardStyle('default')}>
        <div style={cardTitleStyle}>3. 已挂接的出处（{citations.length} 条）</div>
        {citations.length === 0 ? (
          <div style={emptyHintStyle}>暂未挂接出处。</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {citations.map((c) => (
              <div key={c.citationId} style={itemCardStyle('citation')}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>
                    《{c.sourceTitle}》{c.locator ? ` · ${c.locator}` : ''}
                  </strong>
                  <button
                    type="button"
                    aria-label={`删除出处 ${c.sourceTitle}`}
                    onClick={() => onDeleteCitation(c.citationId)}
                    style={buttonStyle('icon')}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div style={{ color: 'var(--muted)', marginTop: 2 }}>
                  对象：{c.targetType}
                  {c.targetField ? ` / ${c.targetField}` : ''} · 立场：{c.stance}
                </div>
                {c.quoteText && <div style={{ marginTop: 2 }}>「{c.quoteText}」</div>}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
