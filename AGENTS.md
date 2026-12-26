# 大博弈历史地图开发

开发通用历史时空研究平台，核心课题是英俄大博弈与中亚历史地理。专题配置独立。珠峰等案例只做技术验证。

现行依据　ADR-0028、ADR-0029

核对本轮指示、分支、提交与未提交改动。接续查[任务](TASKS.md)对应行，只读变化。涉及案例才进该案。冲突追原题与证据。

- 考证按[资料规则](data/README.md)或案内 sources 保留原文、原位、语言、时间、坐标、异说和缺项，另列推断。
- 主仓与案例选型先查[开源复用顺序](engineering/reuse.md#选择顺序)。可直接用成熟实现或源码，架构不兼容时保留可用核心，只改有证据的缺口。
- 讨论按[提问规则](discovery/question-protocol.md)先独立分析再查只读参考库，一次一题。答复归专题，确认行为与验收条件归规格，重大取舍归 ADR。
- 从验收条件查实现与测试，按[工程规则](engineering/README.md)和[工作流程](engineering/workflow.md)分工。主仓运行 `npm run check`，案例独验，推广须回主项目复验。
- 按[检查要求](engineering/testing.md)区分候选、确认、实测、合入与上线。正式结果只写[分版本验收表](specs/acceptance-checklist.md)，未测不得标通过。

有歧义才用 `node scripts/terms.mjs find 词` 和 `node scripts/terms.mjs get ID`，不默认读整表。

## 前端与交互

按[设计要求](design/README.md)先读 open-ui 的 AI.md，选主例与对照，核录像和实际交互。旧界面待重验。

## 范围与授权

共享记录一人写，只记变化。讨论不授权实施，暂停项不恢复。提交、推送、合并按本轮授权。原件、upstream 与复刻基线只读。史料修订、基线变更、正式写入、上线和服务变更须单独确认。禁止提交原始快照、本地留言、凭据及正式环境数据。
