import { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Info, MapPin, RotateCcw, Users, X } from 'lucide-react';
import {
  CORE_SOURCES,
  CORRIDOR_DEM,
  EVEREST_1960_NODES,
  SPATIAL_CERTAINTY_META,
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
  readonly active: readonly TimelineBeat[];
  readonly allPlaces: boolean;
  readonly placeIds: ReadonlySet<string>;
  readonly onSelectBeat: (beat: TimelineBeat) => void;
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

export function ContextualSidebar({
  open, active, placeIds, allPlaces, onSelectBeat,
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

  const nodePeople = EVEREST_PEOPLE.filter(p => selectedBeat
    ? selectedBeat.personIds.includes(p.id)
    : p.segmentStatuses.some(s => s.nodeId === selectedNode?.id));
  const nodeMedia = EVEREST_MEDIA.filter(m => m.nodeId === selectedNode?.id);
  const source = selectedBeat ?? selectedNode?.primary1960;
  const variants = selectedBeat?.variants ?? selectedNode?.variants ?? [];
  const citations = new Set([...(source?.sources ?? []), ...variants.flatMap(v => v.sources)]);
  const references = CORE_SOURCES.filter(ref => citations.has(ref.abbr));
  const sample = selectedNode?.coordinates
    ? CORRIDOR_DEM.points[CORRIDOR_DEM.anchorIndices[selectedNode.anchorKey]] : undefined;
  const delta = sample && selectedNode?.histElevationNumM != null
    ? Math.round(sample.demElevM - selectedNode.histElevationNumM) : null;
  const places = EVEREST_1960_NODES.filter(n => allPlaces || placeIds.has(n.id) || active.some(b => b.nodeId === n.id));
  const currentIndex = active.findIndex(b => b.id === selectedBeat?.id);
  const eventList = (rows: readonly TimelineBeat[]) => rows.length > 0 ? (
    <div className="event-list">
      {rows.map(b => (
        <button type="button" className="event-link" key={b.id} data-record={b.id}
          onClick={() => onSelectBeat(b)} aria-current={selectedBeat?.id === b.id ? 'true' : undefined}>
          <span>{b.timeLabel}{b.draft && ' · 草稿'}</span>
          <strong>{b.title}</strong>
        </button>
      ))}
    </div>
  ) : null;
  const eventLead = selectedBeat && (
    <div className="event-lead">
      {selectedPerson && selectedBeat.phase === 'summit_daily' &&
        <p className="location-note">下文为全队摘要。图上标出{selectedPerson.name}有记载的地点。</p>}
      <div className="event-lead-title">{selectedBeat.title}</div>
      <p>{selectedBeat.summary}</p>
      {selectedBeat.missingNote && <div className="missing-callout">{selectedBeat.missingNote}</div>}
      {selectedBeat.draft && <div className="missing-callout">本次编辑草稿，原记录保持不变。</div>}
    </div>
  );
  const directoryButton = <div className="event-nav">
    <button type="button" className="back-link-btn"
      onClick={() => selectedPerson ? onChangeMode('people') : onReturnFullRoute()}>
      <ArrowLeft size={13} /> {selectedPerson?.name ?? '全部路线'}
    </button>
    {currentIndex >= 0 && active.length > 1 && <div>
      <button type="button" className="mini-btn" disabled={!currentIndex}
        onClick={() => onSelectBeat(active[currentIndex - 1])}>上一条</button>
      <button type="button" className="mini-btn" disabled={currentIndex === active.length - 1}
        onClick={() => onSelectBeat(active[currentIndex + 1])}>下一条</button>
    </div>}
  </div>;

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

      {/* MODE 1: PLACE & EVENT DETAIL */}
      {mode === 'detail' && (
        <div className="sidebar-body">
          {selectedBeat && !selectedNode ? (
            <div className="detail-section">
              {directoryButton}
              <div className="detail-title-row"><h2>{selectedBeat.timeLabel}</h2></div>
              {eventLead}
              <div className="empty-copy">未关联地点。地图不定位，不补画行程。</div>
            </div>
          ) : selectedNode ? (
            <>
              <div className="detail-header">
                {directoryButton}
                <div className="detail-title-row">
                  <h2>{selectedNode.name}</h2>
                  <button
                    type="button"
                    className={`info-trigger ${showTechInfo ? 'is-active' : ''}`}
                    onClick={() => setShowTechInfo((v) => !v)}
                    title="查看坐标口径与测绘备注"
                    aria-label="查看坐标口径与测绘备注"
                  >
                    <Info size={14} />
                  </button>
                </div>
                <div className="detail-meta-line">
                  <span>{selectedBeat ? selectedBeat.timeLabel : selectedNode.keyDateLabel}</span>
                  <span>·</span>
                  <span>{selectedBeat?.draft ? '草稿高程 ' + (selectedBeat.elevationM ?? '未填') : '1960 年记载 ' + selectedNode.histElevation1960}</span>
                </div>
              </div>

              {selectedNode.spatialCertainty === 'approx_unlocated' && (
                <p className="location-note">仅知大致海拔。没有确切坐标，地图保留当前视角。</p>
              )}
              {selectedNode.zonePolygon && <p className="location-note">虚线为估计范围，空心点用于选取区域。</p>}
              {showTechInfo && (
                <div className="tech-info-popover">
                  <div>
                    <strong>位置类型　</strong>
                    {SPATIAL_CERTAINTY_META[selectedNode.spatialCertainty].label}（
                    {SPATIAL_CERTAINTY_META[selectedNode.spatialCertainty].geomType}）
                  </div>
                  <div>
                    <strong>现代测绘对照　</strong>
                    {selectedNode.modernRefElevation}
                  </div>
                  <div>
                    {sample && <div>参考路线采样 {sample.demElevM} 米，取自 {CORRIDOR_DEM.demSource}。{delta !== null && delta !== 0 && (
                      <>与历史标注相差约 {Math.abs(delta)} 米。{selectedNode.id === 'c8_8500' && '营地选址待核。'}</>
                    )}</div>}
                    <strong>地貌背景</strong>　
                    {selectedNode.terrainSummary}
                  </div>
                </div>
              )}

              {/* Forensic Architecture style clean 4-tab strip */}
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
                  影像 ({nodeMedia.length})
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
                    {eventLead}
                    {!selectedBeat && <p className="body-copy">{selectedNode.primary1960.text}</p>}
                    {selectedBeat && variants.length > 0 &&
                      <button type="button" className="variant-link" onClick={() => setDetailTab('sources')}>
                        查看本条的其他记载与出处
                      </button>}
                    {eventList(active.filter(b => b.nodeId === selectedNode.id && b.id !== selectedBeat?.id))}
                  </div>
                )}

                {detailTab === 'people' && (
                  <div className="detail-section">
                    {nodePeople.length ? (
                      <div className="mini-person-list">
                        {nodePeople.map((p) => {
                          const seg = !selectedBeat && p.segmentStatuses.find((s) => s.nodeId === selectedNode.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              className="mini-person-card"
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
                                  {selectedBeat ? '查看人物记录' : seg ? seg.status : p.segmentLabel}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="empty-copy">这条记录未关联个人档案。</p>
                    )}
                  </div>
                )}

                {detailTab === 'media' && (
                  <div className="detail-section">
                    {nodeMedia.length ? (
                      <div className="media-card-list">
                        {nodeMedia.map((m) => (
                          <div key={m.id} className="media-card" onClick={() => onOpenLightbox(m)}>
                            <img src={m.thumbUrl} alt={m.title} className="media-card-thumb" />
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
                        {selectedNode.id === 'summit_everest'
                          ? '1960 年 5 月 25 日凌晨 04:20 夜间登顶，因无照明设备无法曝光，历史上未留下顶峰现场照片（天明后屈银华于约 8700m 处回拍顶峰方向）。'
                          : '该节点暂无本地关联影像，可在右上角图层开关中开启「历史影像」查看全走廊影像标记。'}
                      </div>
                    )}
                  </div>
                )}

                {detailTab === 'sources' && (
                  <div className="detail-section">
                    <div className="source-block">
                      <div className="source-block-title">{selectedBeat?.draft ? '编辑草稿' : selectedBeat ? '事件记载' : '地点记载'}</div>
                      <p className="body-copy">{selectedBeat?.summary ?? selectedNode.primary1960.text}</p>
                      <div className="source-tags">
                        {source?.sources.map((s) => (
                          <span key={s} className="source-tag">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    {variants.length > 0 && (
                      <div className="source-block">
                        <div className="source-block-title">其他记载</div>
                        {variants.map((v, idx) => (
                          <div key={idx} className="variant-item">
                            <div className="variant-label">{v.label}</div>
                            <p className="body-copy">{v.text}</p>
                            <div className="source-tags">
                              {v.sources.map((s) => (
                                <span key={s} className="source-tag">
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {references.length > 0 && <div className="source-block">
                      <div className="source-block-title">本条参考文献</div>
                      <ul className="ref-list">
                        {references.map((ref) => (
                          <li key={ref.abbr}>
                            <a href={ref.url} target="_blank" rel="noreferrer"><strong>{ref.abbr}</strong>　{ref.title} ↗</a>
                          </li>
                        ))}
                      </ul>
                    </div>}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="sidebar-section-list">
              <div className="list-section-hint">当前范围有 {active.length} 条时间记录。彩线按现代地形示意路线。灰色时间点在筛选范围外。</div>
              <details className="event-directory" open={places.length === 0}>
                <summary>按时间查看</summary>
                {eventList(active)}
              </details>
              {places.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className="place-list-row"
                  onClick={() => onSelectNodeById(n.id)}
                >
                  <span className="place-order">{n.orderLabel}</span>
                  <span className="place-name">{n.name}</span>
                  <span className="place-elev">{n.histElevation1960}</span>
                </button>
              ))}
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
                <span className="part-range">{selectedPerson.segmentLabel}</span>
              </div>

              {selectedPerson.id === 'liu_lianman' &&
                <p className="location-note">约 8700 米的留守处缺少坐标。上行线画到第二台阶，留守和会合分别列出。</p>}
              <div className="person-events">
                <div className="section-caption">当前时间范围内的关联记录</div>
                {eventList(active) ?? <div className="empty-copy">此范围未关联该人物。</div>}
              </div>
              <div className="person-bio-section">
                <div className="section-caption">人物简介</div>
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
                <div className="section-caption">关键路段状态</div>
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

              {selectedNode?.coordinates && !placeIds.has(selectedNode.id) &&
                <div className="location-note">{selectedNode.name}在本次筛选范围外，地图未移动。</div>}
              {selectedNode && !selectedNode.coordinates && <div className="location-note">{selectedNode.name}没有确切坐标。</div>}
              <div className="person-outcome">
                <div className="section-caption">后续记录</div>
                <p className="body-copy">{selectedPerson.outcome}</p>
              </div>
            </div>
          ) : (
            <div className="people-directory">
              <div className="list-section-hint">
                选择人物，查看参与范围和当前时间段的相关记录。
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
            影像按地点关联。拍摄年代见各图说明。
          </div>
          <div className="media-card-list">
            {EVEREST_MEDIA.map((m) => (
              <div
                key={m.id}
                className="media-card"
                onClick={() => {
                  if (placeIds.has(m.nodeId)) onSelectNodeById(m.nodeId);
                  onOpenLightbox(m);
                }}
              >
                <img src={m.thumbUrl} alt={m.title} className="media-card-thumb" />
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
