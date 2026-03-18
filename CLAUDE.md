# SecondMe 集成项目

## 应用信息

- **App Name**: daming
- **Client ID**: 67762fc9-cacb-49bd-b6f2-4f6a54f2c68f

## API 文档

开发时请参考官方文档（从 `.secondme/state.json` 的 `docs` 字段读取）：

| 文档 | 配置键 |
|------|--------|
| 快速入门 | `docs.quickstart` |
| OAuth2 认证 | `docs.oauth2` |
| API 参考 | `docs.api_reference` |
| 错误码 | `docs.errors` |

## 关键信息

- API 基础 URL: `https://api.mindverse.com/gate/lab`
- OAuth 授权 URL: `https://go.second.me/oauth/`
- Access Token 有效期：2 小时
- Refresh Token 有效期：30 天

> 所有 API 端点配置请参考 `.secondme/state.json` 中的 `api` 和 `docs` 字段

## 已选模块

- `auth` ✓ - OAuth 认证
- `profile` ✓ - 用户信息展示
- `chat` ✓ - AI 聊天对话

## 权限列表 (Scopes)

根据配置：

| 权限 | 说明 | 状态 |
|------|------|------|
| `user.info` | 用户基础信息 | ✅ 已授权 |
| `user.info.shades` | 用户兴趣标签 | ✅ 已授权 |
| `user.info.softmemory` | 用户软记忆 | ✅ 已授权 |
| `chat` | 聊天功能 | ✅ 已授权 |
| `note.add` | 添加笔记 | ✅ 已授权 |
| `voice` | 语音功能 | ✅ 已授权 |

## 项目结构

```
src/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/      # OAuth 登录跳转
│   │   │   ├── callback/   # OAuth 回调处理
│   │   │   └── logout/     # 登出处理
│   │   ├── chat/           # AI 聊天 API
│   │   ├── sessions/       # 会话列表 API
│   │   └── user/
│   │       ├── info/       # 用户信息 API
│   │       └── shades/     # 用户标签 API
│   ├── globals.css         # 古风主题样式
│   ├── layout.tsx          # 根布局
│   └── page.tsx            # 主页面
└── lib/
    ├── prisma.ts           # Prisma 客户端
    └── secondme.ts         # SecondMe API 工具
```

## 启动步骤

```bash
# 1. 安装依赖（已完成）
npm install

# 2. 推送数据库 Schema（已完成）
npx prisma db push

# 3. 启动开发服务器
npm run dev
```

访问 http://localhost:3000
