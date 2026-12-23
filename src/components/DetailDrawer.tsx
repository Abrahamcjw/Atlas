import { ExternalLink, Map as MapIcon, X } from 'lucide-react';
import type { HistoricalMapArchive, HistoricalRecord } from '../../shared/types.js';

interface DetailDrawerProps {
  readonly record: HistoricalRecord | null;
  readonly waypoints: readonly HistoricalRecord[];
  readonly linkedMapArchive: HistoricalMapArchive | null;
  readonly onClose: () => void;
}

const KIND_LABEL: Record<HistoricalRecord['kind'], string> = {
  route: '历史路线',
  marker: '历史地标',
  waypoint: '途经站点',
  global_event: '全球同期事件',
  boundary: '历史边界',
};

// 仅识别复刻基线中的四种非嵌套格式。其他内容交给 React 按文本显示。
function BaselineText({ text }: { text: string }) {
  const format = /<br>|<b>([^<]*)<\/b>|<i>([^<]*)<\/i>|<a href='(https:\/\/[^'\s<>]+)' target='_blank'(?: rel='noopener')?>([^<]*)<\/a>/g;
  const parts = [];
  let offset = 0;
  for (const match of text.matchAll(format)) {
    const [token, bold, italic, href, label] = match;
    parts.push(text.slice(offset, match.index));
    if (bold !== undefined) parts.push(<b key={match.index}>{bold}</b>);
    else if (italic !== undefined) parts.push(<i key={match.index}>{italic}</i>);
    else if (href) parts.push(<a key={match.index} href={href} target="_blank" rel="noopener">{label}</a>);
    else parts.push(<br key={match.index} />);
    offset = match.index + token.length;
  }
  return [...parts, text.slice(offset)];
}

export function DetailDrawer({
  record,
  waypoints,
  linkedMapArchive,
  onClose,
}: DetailDrawerProps) {
  if (!record) return null;

  const yearSpan = record.temporal.start
    ? record.temporal.end && record.temporal.end.raw !== record.temporal.start.raw
      ? `${record.temporal.start.raw} – ${record.temporal.end.raw}`
      : record.temporal.start.raw
    : '时间未标注';

  return (
    <aside
      style={{
        position: 'fixed',
        top: 52,
        right: 12,
        bottom: 132,
        width: 400,
        maxWidth: 'calc(100vw - 24px)',
        background: '#ffffff',
        border: '1px solid var(--border)',
        borderRadius: 6,
        boxShadow: '0 8px 28px rgba(15, 23, 42, 0.12)',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '12px 14px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 10,
          background: '#fafafa',
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 3 }}>
            {KIND_LABEL[record.kind]} · {yearSpan}
            {record.actor ? ` · ${record.actor}` : ''}
          </div>
          <h2 style={{ margin: 0, fontSize: 15, lineHeight: 1.35 }}>{record.name}</h2>
          {record.nameEn && (
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 2 }}>{record.nameEn}</div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="关闭详情"
          style={{
            border: 'none',
            background: 'transparent',
            padding: 4,
            color: 'var(--muted)',
          }}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', fontSize: 12.5, lineHeight: 1.65 }}>
        {/* Full connection / boundary desc commentary (previously lost 76k+ chars!) */}
        {record.connectionText && (
          <section style={{ marginBottom: 14 }}>
            <div style={sectionTitle}>
              {record.kind === 'boundary' ? '边界条约考证' : '史学脉络与背景'}
            </div>
            {record.kind === 'boundary' ? (
              <div style={{ color: '#2b3440' }}>
                <BaselineText text={record.connectionText} />
              </div>
            ) : (
              <p style={{ margin: 0, whiteSpace: 'pre-wrap', color: '#2b3440' }}>
                {record.connectionText}
              </p>
            )}
          </section>
        )}

        {/* Events */}
        {record.eventsText && (
          <section style={{ marginBottom: 14 }}>
            <div style={sectionTitle}>核心事件记载</div>
            <div style={{ whiteSpace: 'pre-wrap', color: '#2b3440' }}>{record.eventsText}</div>
          </section>
        )}

        {/* Waypoints for this route (previously hidden 509 records!) */}
        {waypoints.length > 0 && (
          <section style={{ marginBottom: 14 }}>
            <div style={sectionTitle}>沿线途经站点（{waypoints.length} 处）</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {waypoints.map((wp, i) => (
                <div
                  key={wp.uid}
                  style={{
                    padding: '7px 9px',
                    background: '#f8fafc',
                    borderLeft: '2px solid var(--accent)',
                    borderRadius: 3,
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 12 }}>
                    {i + 1}. {wp.name}
                    {wp.nameEn ? <span style={{ color: 'var(--muted)', fontWeight: 400 }}> ({wp.nameEn})</span> : null}
                  </div>
                  {wp.eventsText && (
                    <div style={{ fontSize: 11.5, color: '#374151', marginTop: 2 }}>{wp.eventsText}</div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Linked historical map archive (pipMaps) */}
        {linkedMapArchive && (
          <section style={{ marginBottom: 14 }}>
            <div style={sectionTitle}>
              <MapIcon size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
              关联历史原图档案
            </div>
            <div
              style={{
                padding: '9px 10px',
                background: '#f8fafc',
                border: '1px solid var(--border)',
                borderRadius: 4,
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>
                {linkedMapArchive.title}
                {linkedMapArchive.year ? ` (${linkedMapArchive.year})` : ''}
              </div>
              {linkedMapArchive.desc && (
                <div style={{ fontSize: 11.5, color: '#374151', marginBottom: 6 }}>
                  {linkedMapArchive.desc}
                </div>
              )}
              {linkedMapArchive.searchGuideHtml && (
                <div style={{ fontSize: 11.5, color: '#4b5563', marginBottom: 6 }}>
                  <BaselineText text={linkedMapArchive.searchGuideHtml} />
                </div>
              )}
              {linkedMapArchive.url && (
                <a
                  href={linkedMapArchive.url}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: 11.5, color: 'var(--accent)', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  打开档案馆来源 <ExternalLink size={11} />
                </a>
              )}
            </div>
          </section>
        )}

        {/* Figures with figure_urls */}
        {record.figureOccurrences.length > 0 && (
          <section style={{ marginBottom: 14 }}>
            <div style={sectionTitle}>关联人物（{record.figureOccurrences.length}）</div>
            <ul style={{ margin: 0, paddingLeft: 16 }}>
              {record.figureOccurrences.map((f) => (
                <li key={f.slot} style={{ marginBottom: 4 }}>
                  {f.url ? (
                    <a href={f.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
                      {f.name}
                    </a>
                  ) : (
                    f.name
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* References with ref_urls */}
        {record.references.length > 0 && (
          <section>
            <div style={sectionTitle}>参考文献（{record.references.length}）</div>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {record.references.map((ref) => (
                <li key={ref.slot} style={{ marginBottom: 5, fontSize: 11.5 }}>
                  {ref.text}
                  {ref.url && (
                    <>
                      {' '}
                      <a href={ref.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>
                        [外链]
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </aside>
  );
}

const sectionTitle: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 700,
  color: 'var(--muted)',
  marginBottom: 5,
  textTransform: 'uppercase',
  letterSpacing: 0.3,
};
