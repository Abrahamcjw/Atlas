# ADR-0001：工程目录结构

- 日期：2026-12-14
- 状态：Accepted
- 范围：Repository Structure

现行分工见 [ADR-0029](0029-scoped-project-records.md)。下文保留决定时的语境，关联决定的有效性见[当前索引](README.md)。

## 背景

原版应用将历史资料、空间数据、多语言、制图和交互集中于 site/index.html。参考路亚日记的文档管理和模块化工程方式，建立独立目录职责。

## 决策

采用 README 所列目录结构。AGENTS.md 管理开发规则；glossary.md、business-experience.md 管理术语和业务知识；adr/、specs/、design/ 管理决策、需求及设计；TASKS.md 管理任务和检查。data/ 分为 historical、spatial、references、locales。保留 upstream/、site/ 及 scripts/。src/、shared/、server/、public/、migrations/ 和 .github/workflows/ 随确认的实施需要建立，tests/ 预留测试管理。

目录分工不规定最终数据格式、对象拆分、数据库或地图引擎。原有历史资料及复刻版本保持原状。线上发布需单独确认。

## 影响

本轮只建立基础文档及目录。后续依实际数据、功能与已确认需求扩展。
