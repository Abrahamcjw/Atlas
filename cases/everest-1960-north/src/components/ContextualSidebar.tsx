import { observationsFor, works } from '../routeEvidence';
import { localAsset } from '../localAsset';
import { eventRoute } from './mapScene';
import { PHASE_NAMES, peopleFor, readingFocus, type Phase } from '../reading';
import { evidence } from '../evidence';
import { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Info, MapPin, RotateCcw, Users, X } from 'lucide-react';
import {
  CORE_SOURCES, CORRIDOR_DEM,
  EVEREST_1960_NODES,
  type EverestNode,
} from '../data/everest1960';
import {
  EVEREST_MEDIA,
  EVEREST_PEOPLE,
  type GeoMediaItem,
  type PersonProfile,
  type TimelineBeat,
} from '../data/everestEntities';

export type SidebarMode = 'detail' | 'people' | 'media';

interface ContextualSidebarProps {
  readonly open: boolean;
  readonly visible: readonly TimelineBeat[];
  readonly phase: Phase;
  readonly onPhase: (phase: Phase) => void;
  readonly onSelectBeat: (beat: TimelineBeat) => void;
  readonly onIndex: () => void;
  readonly mode: SidebarMode;
  readonly selectedNode: EverestNode | null;
  readonly selectedBeat: TimelineBeat | null;
  readonly selectedPerson: PersonProfile | null;
  readonly onChangeMode: (mode: SidebarMode) => void;
  readonly onSelectNodeById: (nodeId: string) => void;
  readonly onSelectPerson: (person: PersonProfile | null) => void;
  readonly onOpenLightbox: (media: GeoMediaItem) => void;
  readonly onReturnFullRoute: () => void;
  readonly onClose: () => void;
}

type DetailTab = 'overview' | 'people' | 'media' | 'sources';

function sourceLinks(ids: ReadonlySet<string>) {
  return CORE_SOURCES.filter(ref => ids.has(ref.abbr)).flatMap(ref =>
    [ref, ...(ref.related ?? [])].map(page =>
      <a className="ref-external" key={ref.abbr + page.url} href={page.url} target="_blank" rel="noreferrer">
        {ref.abbr}　{page.title} ↗
      </a>
    )
  );
}

export function ContextualSidebar({
  open, visible, phase, onPhase, onSelectBeat, onIndex,
  mode,
  selectedNode,
  selectedBeat,
  selectedPerson,
  onChangeMode,
  onSelectNodeById,
  onSelectPerson,
  onOpenLightbox,
  onReturnFullRoute,
  onClose,
}: ContextualSidebarProps) {
  const [detailTab, setDetailTab] = useState<DetailTab>('overview');
  const [showTechInfo, setShowTechInfo] = useState(false);

  if (!open) return null;

  const nodePeople = peopleFor(selectedBeat, selectedNode?.id ?? null, visible);
  const nodeMedia = selectedNode ? EVEREST_MEDIA.filter(m => m.nodeId === selectedNode.id) : [];
  const variants = selectedBeat?.variants ?? selectedNode?.variants ?? [];
  const sources = selectedBeat?.sources ?? selectedNode?.primary1960.sources ?? [];
  const sourceIds = new Set([...sources, ...variants.flatMap(v => v.sources)]);
  const notes = observationsFor(selectedBeat, selectedNode?.id ?? null);
  const excerpts = selectedBeat ? evidence(selectedBeat.id) : [];
  const related = visible.filter(b => selectedNode && eventRoute(b, selectedPerson).includes(selectedNode.id));
  const focus = selectedBeat && readingFocus(selectedBeat, selectedPerson);
  const selectedIndex = visible.findIndex(b => b.id === selectedBeat?.id);
  const dem = selectedNode?.coordinates ? CORRIDOR_DEM.points[CORRIDOR_DEM.anchorIndices[selectedNode.anchorKey]] : null;
  const delta = dem && selectedNode?.histElevationNumM != null
    ? Math.round(dem.demElevM - selectedNode.histElevationNumM) : null;
  function personalPlace(beat: TimelineBeat, nodeId: string | null) {
    if (!selectedPerson) return null;
    if (nodeId === beat.nodeId && nodeId) return null;
    const place = EVEREST_1960_NODES.find(n => n.id === nodeId);
    return <span className="personal-place">{selectedPerson.name} · {place?.name ?? '个人位置待核'}</span>;
  }
  const listEvents = (events: readonly TimelineBeat[]) => events.map(b => {
    const { nodeId, elevationM } = readingFocus(b, selectedPerson);
    const place = personalPlace(b, nodeId);
    return (
      <button className="event-row" type="button" data-record={b.id} key={b.id} onClick={() => onSelectBeat(b)}>
        <span className="event-row-meta">
          <span>{b.timeLabel.replace(/^1960-/, '')}</span>
          <span>{b.precision === 'missing' ? '缺项' : elevationM !== null ? elevationM + ' 米' : '海拔未记'}</span>
          {b.hasDispute && <span className="event-variant">有异说</span>}
        </span>
        {place}
        <span className="event-row-text">{place && '全队记录 · '}{b.title || '待补标题'}</span>
      </button>
    );
  });

  return (
    <aside className="context-sidebar" aria-label="研究对象上下文面板">
      {/* Object-centric Global Navigation inside shared container */}
      <div className="sidebar-nav-bar">
        <div className="sidebar-nav-tabs">
          <button
            type="button"
            className={`nav-tab ${mode === 'detail' ? 'is-active' : ''}`}
            onClick={() => onChangeMode('detail')}
          >
            <MapPin size={13} />
            <span>地点与事件</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${mode === 'people' ? 'is-active' : ''}`}
            onClick={() => onChangeMode('people')}
          >
            <Users size={13} />
            <span>人物档案</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${mode === 'media' ? 'is-active' : ''}`}
            onClick={() => onChangeMode('media')}
          >
            <ImageIcon size={13} />
            <span>影像资料</span>
          </button>
        </div>
        <button type="button" className="icon-btn-sm" onClick={onClose} title="收起面板">
          <X size={15} />
        </button>
      </div>

      {mode === 'detail' && selectedPerson && <div className="person-filter">
        <button type="button" onClick={() => onChangeMode('people')}>{selectedPerson.name} · {visible.length} 条关联记录</button>
        <button type="button" onClick={() => onSelectPerson(null)}>查看全队</button>
      </div>}
      {/* MODE 1: PLACE & EVENT DETAIL */}
      {mode === 'detail' && (
        <div className="sidebar-body">
          {selectedBeat || selectedNode ? (
            <>
              <div className="record-nav">
                <button className="back-link-btn" type="button" onClick={onIndex}><ArrowLeft size={14}/>{PHASE_NAMES[phase]}</button>
                {selectedIndex >= 0 && <div>
                  <button type="button" disabled={!selectedIndex} onClick={() => onSelectBeat(visible[selectedIndex-1])}>上一条</button>
                  <button type="button" disabled={selectedIndex === visible.length-1} onClick={() => onSelectBeat(visible[selectedIndex+1])}>下一条</button>
                </div>}
              </div>
              <div className="detail-header" data-record={selectedBeat?.id}>
                <div className="record-stamp">{selectedBeat?.timeLabel ?? selectedNode?.keyDateLabel}</div>
                {selectedBeat && focus && personalPlace(selectedBeat, focus.nodeId)}
                <div className="detail-title-row">
                  <h2>{selectedBeat && selectedPerson && focus?.nodeId !== selectedBeat.nodeId && '全队记录 · '}{selectedBeat ? selectedBeat.title || '待补标题' : selectedNode?.name}</h2>
                  {selectedNode && <button type="button" className="info-trigger"
                    onClick={() => setShowTechInfo(!showTechInfo)} title="查看测绘说明" aria-label="查看测绘说明">
                    <Info size={14}/>
                  </button>}
                </div>
                <div className="detail-meta-line">
                  {selectedBeat ? <>
                    <span>{{exact:'明确记载', approximate:'约略记载', inferred:'推算', missing:'史料缺项'}[selectedBeat.precision]}</span>
                    {focus?.elevationM != null && <span>· {focus.nodeId === selectedBeat.nodeId ? '记载海拔' : '营地记载海拔'} {focus.elevationM} 米</span>}
                  </> : <span>1960 年记载　{selectedNode?.histElevation1960}</span>}
                </div>
                {selectedNode && selectedBeat && selectedNode.id === selectedBeat.nodeId && <div className="place-summary">{selectedNode.name}</div>}
                {selectedNode?.coordinates && selectedNode.id !== 'summit_everest' &&
                  <p className="missing-callout">旧图点位待核。下方「考据」可查定位依据。</p>}
                {selectedNode && !selectedNode.coordinates && <p className="missing-callout">只知道大致位置，地图不标精确点。</p>}
                {selectedBeat && !selectedNode && <p className="missing-callout">{selectedBeat.missingNote || (selectedPerson ? '本条未定位到个人。' : '本条未定位。')} 不据此推断行程。</p>}
              </div>
              {selectedNode && showTechInfo && (
                <div className="tech-info-popover">
                  <div>{selectedNode.id === 'summit_everest' ? '现代峰顶参照' : '历史位置未核定'}</div>
                  <div>历史记载　{selectedNode.histElevation1960}</div>
                  <div>现代对照　{selectedNode.modernRefElevation}</div>
                  {dem && <div>示意路线采样　{dem.demElevM} 米（{CORRIDOR_DEM.demSource}）</div>}
                  {delta !== null && <div>现代采样减历史标注约 {delta > 0 ? '+' : ''}{delta} 米。采样点仅供对照，无法据此定位营址。</div>}
                  <div>{selectedNode.terrainSummary}</div>
                </div>
              )}

              <div className="detail-tabs">
                <button
                  type="button"
                  className={`detail-tab ${detailTab === 'overview' ? 'is-active' : ''}`}
                  onClick={() => setDetailTab('overview')}
                >
                  概况
                </button>
                <button
                  type="button"
                  className={`detail-tab ${detailTab === 'people' ? 'is-active' : ''}`}
                  onClick={() => setDetailTab('people')}
                >
                  人物 ({nodePeople.length})
                </button>
                <button
                  type="button"
                  className={`detail-tab ${detailTab === 'media' ? 'is-active' : ''}`}
                  onClick={() => setDetailTab('media')}
                >
                  对照影像 ({nodeMedia.length})
                </button>
                <button
                  type="button"
                  className={`detail-tab ${detailTab === 'sources' ? 'is-active' : ''}`}
                  onClick={() => setDetailTab('sources')}
                >
                  考据
                </button>
              </div>

              <div className="detail-tab-content">
                {detailTab === 'overview' && (
                  <div className="detail-section">
                    {selectedPerson && selectedBeat && <div className="section-caption">全队摘要</div>}
                    <p className="body-copy">{selectedBeat ? selectedBeat.summary || '正文待补。' : selectedNode?.primary1960.text}</p>
                    {variants.map((v,i) => <div className="variant-item" key={i}>
                      <div className="variant-label">{v.label} · {v.sources.join('、') || '出处待补'}</div>
                      <p className="body-copy">{v.text}</p>
                    </div>)}
                    {selectedBeat && <button className="source-link" type="button" onClick={() => setDetailTab('sources')}>
                      {sources.length ? sources.join(' · ') : '出处待补'}　查看依据 ›
                    </button>}
                    {phase === 'summit_daily' && selectedBeat && ['1960-05-23','1960-05-24','1960-05-25'].includes(selectedBeat.date) &&
                      <button className="go-detail" type="button" onClick={() => onPhase('summit_hourly')}>展开 5 月 23 至 25 日的冲顶与下撤 →</button>}
                    {selectedNode && !selectedBeat && <div><div className="section-caption">所选区间内的相关行程</div>
                      {related.length ? listEvents(related) : '当前区间没有关联事件。'}</div>}
                  </div>
                )}

                {detailTab === 'people' && (
                  <div className="detail-section">
                    {nodePeople.length ? (
                      <div className="mini-person-list">
                        <div className="section-caption">{selectedBeat ? '本条记录涉及的人物' : '本时段在此地有记录的人物'}</div>
                        {nodePeople.map((p) => {
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className="mini-person-card" data-person={p.id}
                              onClick={() => {
                                onSelectPerson(p);
                                onChangeMode('people');
                              }}
                            >
                              <span className="avatar-badge" style={{ background: p.accentColor }}>
                                {p.initials}
                              </span>
                              <div className="mini-person-info">
                                <div className="mini-person-name">
                                  {p.name}
                                  <span className="mini-person-role">{p.role}</span>
                                </div>
                                <div className="mini-person-status">
                                  查看本时段内的关联记录 →
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="empty-copy">本条未列明人物。</p>
                    )}
                  </div>
                )}

                {detailTab === 'media' && (
                  <div className="detail-section">
                    {nodeMedia.length ? (
                      <div className="media-card-list">
                        {nodeMedia.map((m) => (
                          <div key={m.id} className="media-card" onClick={() => onOpenLightbox(m)}>
                            <img src={localAsset(m.thumbUrl)} alt={m.title} className="media-card-thumb" />
                            <div className="media-card-info">
                              <div className="media-card-title">{m.title}</div>
                              <div className="media-card-meta">{m.captureYear}</div>
                              <div className="media-card-cap">{m.caption}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-copy">
                        {selectedNode?.id === 'summit_everest'
                          ? '1960 年 5 月 25 日凌晨 04:20 夜间登顶，因无照明设备无法曝光，历史上未留下顶峰现场照片（天明后屈银华于约 8700m 处回拍顶峰方向）。'
                          : '该地点暂无对照影像。可在上方「影像资料」中查阅全部图片。'}
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'sources' && (
                  <div className="detail-section">
                    <div className="source-block">
                      <div className="source-block-title">本条记载 · {sources.join('、') || '出处待补'}</div>
                      <p className="body-copy">{selectedBeat ? selectedBeat.summary : selectedNode?.primary1960.text}</p>
                    </div>
                    {variants.map((v,i) => <div className="variant-item" key={i}>
                      <div className="variant-label">{v.label} · {v.sources.join('、') || '出处待补'}</div>
                      <p className="body-copy">{v.text}</p>
                    </div>)}
                    {notes.length > 0 && <section className="route-notes">
                      <div className="section-caption">原记录的路线考证 · 营址坐标待核</div>
                      {notes.map(note => <article key={note.id} data-observation={note.id}>
                        <strong>{note.date}　{note.title}</strong>
                        <p>{note.note}</p><p>待查　{note.next}</p>
                        {note.refs.map(key => <a key={key} className="ref-external" href={works[key].url}
                          title={works[key].locator} target="_blank" rel="noreferrer">{works[key].label} ↗</a>)}
                      </article>)}
                    </section>}
                    {excerpts.length > 0 && <div className="evidence-block">
                      <div className="section-caption">项目核验稿 · 原记录对照</div>
                      {excerpts.map(item => <div className="evidence-line" key={item.line}>
                        <strong>第 {item.line} 行　{item.fields[0]}</strong>
                        {item.fields.slice(1).map((text,i) => <p key={i}>{text}</p>)}
                      </div>)}
                    </div>}
                    {sourceLinks(sourceIds)}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="sidebar-section-list">
              <div className="index-heading"><h2>{PHASE_NAMES[phase]}</h2><span>{visible.length} 条记录</span></div>
              {!visible.length && <p className="empty-copy">{selectedPerson ? '该人物在所选区间没有关联记录。' : '所选区间没有记录，可拖动竖线扩大范围。'}</p>}
              {listEvents(visible)}
              <details className="place-index">
                <summary>全部地点与地段（{EVEREST_1960_NODES.length}）</summary>
                {EVEREST_1960_NODES.map(n => (
                  <button key={n.id} className="place-list-row" type="button" onClick={() => onSelectNodeById(n.id)}>
                    <span className="place-order">{n.orderLabel}</span>
                    <span className="place-name">{n.name}{!n.coordinates && ' · 位置未定'}</span>
                  </button>
                ))}
              </details>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: PEOPLE PROFILES (with Full-route vs Segment-based Participation + Inline Entity Links) */}
      {mode === 'people' && (
        <div className="sidebar-body">
          {selectedPerson ? (
            <div className="person-detail">
              <div className="person-detail-top">
                <button
                  type="button"
                  className="back-link-btn"
                  onClick={() => {
                    onSelectPerson(null);
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>人物目录</span>
                </button>
                <button type="button" className="mini-btn" onClick={onReturnFullRoute}>
                  <RotateCcw size={12} />
                  <span>返回完整路线</span>
                </button>
              </div>

              <div className="person-hero">
                <span className="avatar-badge lg" style={{ background: selectedPerson.accentColor }}>
                  {selectedPerson.initials}
                </span>
                <div>
                  <h2 className="person-name">{selectedPerson.name}</h2>
                  <div className="person-role">{selectedPerson.role}</div>
                  <div className="person-age">{selectedPerson.age1960}</div>
                </div>
              </div>

              <div className="participation-strip">
                <span className="part-kind">
                  {selectedPerson.participationType === 'full_route' ? '全程参与' : '分段参与'}
                </span>
                <span className="part-range">{selectedPerson.segmentLabel.replace(/^(全程|分段)参与：/, '')}</span>
              </div>

              <div className="person-segments-section">
                <div className="section-caption">所选时段内的关联事件 · {visible.length} 条</div>
                {visible.length ? listEvents(visible) : <p className="empty-copy">此时段未列出该人物的事件，不据此推断其行程。</p>}
              </div>
              <div className="person-bio-section">
                <div className="section-caption">人物简介 · 全期背景</div>
                <p className="body-copy">
                  {selectedPerson.bioTokens.map((tok, i) => {
                    if (!tok.entity) return <span key={i}>{tok.text}</span>;
                    const entity = tok.entity;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`inline-entity-btn kind-${entity.type}`}
                        onClick={() => {
                          if (entity.type === 'node') {
                            onSelectNodeById(entity.id);
                          } else if (entity.type === 'person') {
                            const target = EVEREST_PEOPLE.find((p) => p.id === entity.id);
                            if (target) onSelectPerson(target);
                          }
                        }}
                      >
                        {tok.text}
                      </button>
                    );
                  })}
                </p>
              </div>

              <div className="person-segments-section">
                <div className="section-caption">其他路段资料 · 全期背景</div>
                {selectedPerson.segmentStatuses.map((seg, i) => (
                  <button
                    key={i}
                    type="button"
                    className="segment-status-row"
                    onClick={() => onSelectNodeById(seg.nodeId)}
                  >
                    <div className="seg-place">{seg.placeLabel}</div>
                    <div className="seg-text">{seg.status}</div>
                  </button>
                ))}
              </div>

              <div className="person-outcome">
                <div className="section-caption">后续记录</div>
                <p className="body-copy">{selectedPerson.outcome}</p>
                <div className="section-caption">人物资料出处</div>
                {sourceLinks(new Set(selectedPerson.sources))}
              </div>
            </div>
          ) : (
            <div className="people-directory">
              <div className="list-section-hint">
                选择人物，查看所选时段内与其有关的记录。
              </div>
              {(['突击组', '指挥与侦察', '保障与运输'] as const).map((grp) => (
                <div key={grp} className="people-group">
                  <div className="people-group-title">{grp}</div>
                  {EVEREST_PEOPLE.filter((p) => p.group === grp).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="person-dir-row" data-person={p.id}
                      onClick={() => onSelectPerson(p)}
                    >
                      <span className="avatar-badge" style={{ background: p.accentColor }}>
                        {p.initials}
                      </span>
                      <div className="person-dir-info">
                        <div className="person-dir-name">
                          <span>{p.name}</span>
                          <span className="part-pill">
                            {p.participationType === 'full_route' ? '全程' : '分段'}
                          </span>
                        </div>
                        <div className="person-dir-role">{p.role}</div>
                      </div>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODE 3: MEDIA DIRECTORY */}
      {mode === 'media' && (
        <div className="sidebar-body">
          <div className="list-section-hint">
            图片按地点关联，拍摄机位待核。拍摄年代和出处见各图说明。
          </div>
          <div className="media-card-list">
            {EVEREST_MEDIA.map((m) => (
              <div
                key={m.id}
                className="media-card"
                onClick={() => {
                  onOpenLightbox(m);
                }}
              >
                <img src={localAsset(m.thumbUrl)} alt={m.title} className="media-card-thumb" />
                <div className="media-card-info">
                  <div className="media-card-title">{m.title}</div>
                  <div className="media-card-meta">{m.captureYear}</div>
                  <div className="media-card-cap">{m.caption}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
