import { useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Info, MapPin, RotateCcw, Users, X } from 'lucide-react';
import {
  CORE_SOURCES,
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
  open,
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

  const nodePeople = selectedNode
    ? EVEREST_PEOPLE.filter(
        (p) =>
          p.segmentStatuses.some((s) => s.nodeId === selectedNode.id) ||
          (selectedBeat ? selectedBeat.personIds.includes(p.id) : false),
      )
    : [];

  const nodeMedia = selectedNode ? EVEREST_MEDIA.filter((m) => m.nodeId === selectedNode.id) : [];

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
          {selectedNode ? (
            <>
              <div className="detail-header">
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
                  <span>1960 记载 {selectedNode.histElevation1960}</span>
                </div>
              </div>

              {showTechInfo && (
                <div className="tech-info-popover">
                  <div>
                    <strong>空间确定性：</strong>
                    {SPATIAL_CERTAINTY_META[selectedNode.spatialCertainty].label}（
                    {SPATIAL_CERTAINTY_META[selectedNode.spatialCertainty].geomType}）
                  </div>
                  <div>
                    <strong>现代测绘对照：</strong>
                    {selectedNode.modernRefElevation}
                  </div>
                  <div>
                    <strong>地貌背景：</strong>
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
                    {selectedBeat && (
                      <div className="event-lead">
                        <div className="event-lead-title">{selectedBeat.title}</div>
                        <p>{selectedBeat.summary}</p>
                        {selectedBeat.missingNote && (
                          <div className="missing-callout">{selectedBeat.missingNote}</div>
                        )}
                      </div>
                    )}
                    <p className="body-copy">{selectedNode.primary1960.text}</p>
                  </div>
                )}

                {detailTab === 'people' && (
                  <div className="detail-section">
                    {nodePeople.length ? (
                      <div className="mini-person-list">
                        {nodePeople.map((p) => {
                          const seg = p.segmentStatuses.find((s) => s.nodeId === selectedNode.id);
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
                                  {seg ? seg.status : p.segmentLabel}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="empty-copy">该节点暂无单独记录的队员细目，可切换「人物档案」查看全队分工。</p>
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
                      <div className="source-block-title">1960 同时代一手口径</div>
                      <p className="body-copy">{selectedNode.primary1960.text}</p>
                      <div className="source-tags">
                        {selectedNode.primary1960.sources.map((s) => (
                          <span key={s} className="source-tag">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    {selectedNode.variants.length > 0 && (
                      <div className="source-block">
                        <div className="source-block-title">口述与口径异说（并列保留）</div>
                        {selectedNode.variants.map((v, idx) => (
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

                    <div className="source-block">
                      <div className="source-block-title">核心参考文献对照</div>
                      <ul className="ref-list">
                        {CORE_SOURCES.map((ref) => (
                          <li key={ref.abbr}>
                            <strong>{ref.abbr}</strong>：{ref.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="sidebar-section-list">
              <div className="list-section-hint">点击地图标点、底部时间轴节点或下方列表查看详情</div>
              {EVEREST_1960_NODES.map((n) => (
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
                    onReturnFullRoute();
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

              <div className="person-bio-section">
                <div className="section-caption">人物简介（点击彩色实体名称联动地图定位）</div>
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

              <div className="person-outcome">
                <div className="section-caption">后续记录</div>
                <p className="body-copy">{selectedPerson.outcome}</p>
              </div>
            </div>
          ) : (
            <div className="people-directory">
              <div className="list-section-hint">
                选择人物后，地图仅高亮其史料明确记载的参与路段（区分全程与分段参与）
              </div>
              {(['突击组', '指挥与侦察', '保障与运输'] as const).map((grp) => (
                <div key={grp} className="people-group">
                  <div className="people-group-title">{grp}</div>
                  {EVEREST_PEOPLE.filter((p) => p.group === grp).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="person-dir-row"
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
            以下为本地离线地理标记影像（Geotagged Image）；点卡片可打开可缩放原图灯箱，或在地图图层开启缩略图标记。
          </div>
          <div className="media-card-list">
            {EVEREST_MEDIA.map((m) => (
              <div
                key={m.id}
                className="media-card"
                onClick={() => {
                  onSelectNodeById(m.nodeId);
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
