# 测试

现有检查入口：`npm run verify`。保存原始快照的机器还可执行 `npm run verify:upstream`。

后续按已确认 Specs 建立数据完整性、GIS 几何、历史时间、对象关联、搜索、图层、动画、多语言、反馈及浏览器交互测试。本轮未新增测试代码或执行应用测试。

## 原始数据提取测试

`npm run test:baseline` 使用 Node.js 内置测试框架，检查字面量解析、异常输入拒绝及原始记录数。已在 JavaScript 环境执行相同提取函数和解析检查；尚未运行 Node.js 命令。
