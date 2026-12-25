# ADR-0016：网页优先与离线能力边界

- 日期：2026-12-16
- 状态：Suspended（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停，待多案例垂直切片积累成熟进入通用平台收敛期后按需恢复）
- 范围：Q13，Web 优先范围、原生应用排除及完整离线地图边界

## 背景

依据 ADR-0002 与 ADR-0012，本项目采用同一 Web 应用服务 PC 与移动端双布局。历史地图依赖开放基础地理瓦片、区域 DEM 高程数据及历史原图配准资料，同时依据 ADR-0013 存在公开版本更新与隐私/版权撤回失效要求。需明确首期是否开发原生客户端或支持完整离线使用，避免范围膨胀与终端缓存撤回失控。

## 候选方案

- 首期同步开发 Android/iOS 原生应用或混合原生壳。
- 首期引入 Service Worker 缓存全量地图瓦片、DEM 与公开快照实现完整离线浏览。
- **首期网页优先，不纳入原生应用及完整离线地图，后续轻量增强按需验证（采纳）**。

详见 [D03 Q12–Q14 记录](../discovery/topics/spatiotemporal-interaction.md#q12q14-部署网页优先与原版保留边界确认2026-12-16codex-受托确认)。

## 决策

1. **首期网页优先（Web First）**：集中精力交付高质量的双布局 Web 应用，满足 PC、移动端及基础内置浏览器浏览需求（ADR-0002、ADR-0012）。
2. **明确排除项**：首期**不纳入 Android/iOS 原生应用**（含跨端原生壳），亦**不纳入完整离线地图/DEM 瓦片及 Service Worker 全量离线持久化缓存**，避免瓦片体积失控、弱机存储压力以及已撤回历史资料在终端缓存中长期残留的风险。
3. **后续增强待验证**：如轻量 Web App Manifest（添加到桌面图标与元信息）或有限受控缓存等增强需求，仅列为未来待验证候选；任何涉及客户端持久化缓存的后续方案，均须先行验证与 ADR-0013 版本锁定及撤回失效规则的兼容性后方可评估立项。

## 影响

- 保持首期工程聚焦，不新增移动端原生打包、应用商店上架维护或复杂离线同步成本。
- 保留后续增强的验证与准入条件于 [TASKS](../discovery/archive/tasks-2026-12-23.md#q12q14-覆盖与后续任务) 及 [Specs 索引](../specs/README.md)。
- 本次不修改业务代码或配置。

## 参考

- [D03 Q12–Q14 记录](../discovery/topics/spatiotemporal-interaction.md#q12q14-部署网页优先与原版保留边界确认2026-12-16codex-受托确认)
- [TASKS](../TASKS.md)、[Specs 索引](../specs/README.md)

## 关联 ADR

- [ADR-0002](0002-adaptive-multi-layout.md)
- [ADR-0012](0012-device-compatibility-and-layout.md)
- [ADR-0013](0013-data-storage-and-release-isolation.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | Codex 受用户授权代为确认 Q13 总体方向：首期网页优先，排除原生应用与完整离线地图，后续增强待验证 |
| 2026-12-23 | Accepted | Suspended | 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停通用大平台/多人/部署/双端适配推进，先完成多维度单案例独立垂直切片验证；待进入通用平台收敛阶段按需恢复 |
