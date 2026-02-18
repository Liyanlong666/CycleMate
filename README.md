# CycleMate (个人周期事务管理助手)

CycleMate 是一款基于微信小程序原生框架和微信云开发（Serverless）构建的轻量级周期性事务管理工具。它旨在帮助用户记录并自动提醒具有固定周期的重复性任务。

## 🚀 项目概览

- **核心功能**：记录事件、设置周期（如21天）、自动计算下次执行日期、到期前微信服务通知提醒。
- **技术栈**：微信小程序原生 (WXML/WXSS/JS) + 微信云开发 (Cloud Database, Cloud Functions, Subscribe Messages)。
- **适用场景**：个人健康管理、学习计划打卡、定期维护提醒等。

## 📂 项目结构

```text
CycleMate/
├── miniprogram/          # 小程序前端代码
│   ├── pages/            # 页面文件夹 (首页、编辑页)
│   ├── config/           # 小程序配置 (example/local)
│   ├── app.js/json/wxss  # 全局配置
├── cloudfunctions/       # 微信云函数
│   └── daily_notify/     # 每日定时推送提醒的云函数
│       └── config/       # 云函数配置 (example/local)
├── database_schema.json  # 数据库结构参考
├── project.config.json   # 微信开发者工具项目配置
└── 文档.md               # 项目技术方案及审核策略
```

## ✨ 核心特性

1.  **极简操作**：卡片式列表展示，剩余天数一目了然。
2.  **自动计算**：输入起始日期和周期天数，系统自动推算后续所有提醒节点。
3.  **零成本维护**：利用微信云开发免费额度，无需租赁服务器和域名。
4.  **智能提醒**：集成微信订阅消息，云函数每日定时扫描，精准推送提醒。

## 🛡️ 审核策略与规范

为了确保个人主体小程序顺利通过审核，本项目在代码和 UI 设计上采用了**去医疗化**的伪装策略：
- 将敏感词汇替换为通用术语（如：患者姓名 -> 项目名称，化疗/治疗 -> 周期节点）。
- 详情请参阅 `文档.md` 中的“审核规避与伪装策略”。

## 🛠️ 开发与部署

1.  **导入项目**：使用微信开发者工具导入本项目，并修改 `project.config.json` 中的 `appid`。
2.  **开通云开发**：在工具中点击“云开发”按钮，创建免费环境。
3.  **创建集合**：在云数据库中新建名为 `cycles` 的集合。
4.  **部署云函数**：
    - 右键 `cloudfunctions/daily_notify` 目录，选择“本地安装依赖”。
    - 上传并部署云函数，并配置定时触发器（Cron: `0 0 9 * * * *` 每天上午9点）。
5.  **配置订阅消息**：在微信小程序后台申请“日程提醒”模板，并将模板 ID 更新至云函数代码中。

## ⚙️ 配置与安全（必做）

为避免把环境 ID、模板 ID 写死在代码中，项目使用本地配置文件：

- 小程序配置：
  - 示例文件：`miniprogram/config/app-config.example.js`
  - 本地文件：`miniprogram/config/app-config.local.js`
- 云函数配置：
  - 示例文件：`cloudfunctions/daily_notify/config/function-config.example.js`
  - 本地文件：`cloudfunctions/daily_notify/config/function-config.local.js`

配置键命名统一使用 `camelCase`：
- `cloudEnvId`
- `subscribeTemplateId`

安全规则：
- `*.local.js` 为真实配置，只在本机保留，不提交远程仓库。
- `.gitignore` 已忽略：
  - `miniprogram/config/*.local.js`
  - `cloudfunctions/**/config/*.local.js`

## 📝 许可证

本项目仅供学习与个人使用。
