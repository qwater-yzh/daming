---
AIGC:
    ContentProducer: Minimax Agent AI
    ContentPropagator: Minimax Agent AI
    Label: AIGC
    ProduceID: "00000000000000000000000000000000"
    PropagateID: "00000000000000000000000000000000"
    ReservedCode1: 3044022001d46e86ed4d0ab2bf4c81984e2125bd21182a6d753d47fc45dd858c5f39735302201ed3be235074c21f4c8f234e4ac5506c2c30ea9ad261ce5935df5eeaf167c3ed
    ReservedCode2: 3045022100d9af2ddbff8492bbe3123f2ba6d791499b8aebac2717111be325b292936cbeea0220095e00c2a3338834da3b3d05184fce9771f32aab6f78a757b1b372b12fcc4ee0
---

# 古今幻境 × SecondMe API 集成说明文档

## 一、集成概述

### 1.1 集成背景

古今幻境作为一款沉浸式历史体验平台，采用 SecondMe 作为用户身份认证与社交AI的核心基础设施。本次集成充分利用 SecondMe 提供的 OAuth2 用户授权体系、用户画像接口以及智能对话能力，为用户打造个性化的历史角色扮演体验。

SecondMe 的核心优势在于其「AI分身」概念——用户可以创建具有特定性格、兴趣和记忆的AI化身。这一特性与古今幻境的「身份卡牌系统」高度契合：用户的 SecondMe 分身可以继承其在平台上的历史兴趣标签（如唐诗、宋词、明史等），从而获得更加定制化的历史场景推荐和对话体验。

### 1.2 集成架构

本次集成采用前后端分离架构，前端基于 Web 技术栈构建登录界面，通过浏览器端 JavaScript 直接与 SecondMe API 进行交互。整体架构简洁高效，无需构建独立的后端服务即可完成用户认证和基本信息获取。

```
┌─────────────────────────────────────────────────────────────┐
│                      用户浏览器                              │
│  ┌─────────────────────────────────────────────────────┐  │
│  │              古今幻境登录页面 (index.html)              │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │  场景选择器  │  │  表单登录   │  │ SecondMe   │  │  │
│  │  │  (CSS动画)  │  │  (验证)     │  │  OAuth2    │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  │                       │                              │  │
│  │              ┌────────┴────────┐                      │  │
│  │              │ SecondMeService │                      │  │
│  │              │  (API服务类)    │                      │  │
│  │              └────────┬────────┘                      │  │
│  └──────────────────────┼───────────────────────────────┘  │
│                         │ HTTPS请求                         │
└─────────────────────────┼─────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   SecondMe API网关                          │
│               https://api.mindverse.com/gate/lab            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐        │
│  │   OAuth2    │  │  用户信息   │  │   聊天     │        │
│  │   授权      │  │  /shades   │  │  /stream   │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

### 1.3 集成功能清单

| 功能模块 | API接口 | 权限要求 | 实现状态 |
|---------|---------|---------|---------|
| 用户登录授权 | OAuth2 /authorize | 无 | ✅ 已完成 |
| 访问令牌管理 | OAuth2 Token | 无 | ✅ 已完成 |
| 获取用户基本信息 | GET /api/secondme/user/info | user.info | ✅ 已完成 |
| 获取用户兴趣标签 | GET /api/secondme/user/shades | user.info.shades | ✅ 已完成 |
| 流式AI对话 | POST /api/secondme/chat/stream | chat | 🔜 待开发 |
| 语音合成 | POST /api/secondme/tts/generate | voice | 🔜 待开发 |

---

## 二、认证流程详解

### 2.1 OAuth2 隐式授权流程

古今幻境采用 OAuth2 的隐式授权模式（Implicit Grant），该模式适用于纯前端应用，无需后端服务器参与令牌交换过程，非常契合本项目的技术架构。

**授权流程时序图：**

```
用户                    前端页面                SecondMe授权服务器
 │                         │                         │
 │  点击"使用SecondMe登录"   │                         │
 │ ──────────────────────> │                         │
 │                         │                         │
 │                         │  构造授权URL             │
 │                         │  client_id, redirect_uri │
 │                         │  scope, response_type   │
 │                         │ ───────────────────────>│
 │                         │                         │
 │  跳转到授权页面           │                         │
 │ <────────────────────────│                         │
 │                         │                         │
 │  用户确认授权             │                         │
 │ ──────────────────────> │                         │
 │                         │                         │
 │                         │                         │
 │  返回授权码至redirect_uri │                         │
 │  (access_token在URL hash中)│                        │
 │ <────────────────────────│────────────────────────│
 │                         │                         │
 │  提取access_token        │                         │
 │ ──────────────────────> │                         │
 │                         │                         │
 │                         │  调用用户信息API           │
 │                         │  Authorization: Bearer   │
 │                         │ ───────────────────────>│
 │                         │                         │
 │                         │  返回用户信息JSON         │
 │                         │ <───────────────────────│
 │                         │                         │
 │  显示用户信息             │                         │
 │ <────────────────────── │                         │
```

### 2.2 核心配置参数

在 `index.html` 文件的 JavaScript 代码中，SecondMe 服务配置如下：

```javascript
const SecondMeConfig = {
    baseURL: 'https://api.mindverse.com/gate/lab',
    clientId: 'YOUR_CLIENT_ID',           // 需替换为实际Client ID
    redirectUri: window.location.origin + '/callback',
    scopes: ['user.info', 'user.info.shades', 'chat']
};
```

**配置参数说明：**

| 参数名称 | 参数说明 | 配置要求 |
|---------|---------|---------|
| baseURL | API网关基础地址 | 固定值，勿修改 |
| clientId | 应用客户端ID | 必填，向SecondMe申请 |
| redirectUri | 授权回调地址 | 需与申请时一致，支持多地址 |
| scopes | 授权作用域列表 | 根据需要申请相应权限 |

**权限作用域详解：**

| 作用域 | 权限说明 | 适用场景 |
|-------|---------|---------|
| user.info | 获取用户基本信息 | 登录后显示用户名、头像 |
| user.info.shades | 获取用户兴趣标签 | 个性化历史场景推荐 |
| chat | 聊天和会话管理 | AI角色对话功能 |
| voice | 语音合成 | 古风语音播报诗词 |

### 2.3 令牌管理与存储

为保证用户体验，本项目采用 localStorage 存储用户的访问令牌和基本信息：

```javascript
// 存储访问令牌
localStorage.setItem('secondme_access_token', token);

// 存储用户信息（JSON字符串）
localStorage.setItem('secondme_user_info', JSON.stringify(userData));

// 读取用户信息
const userInfo = JSON.parse(localStorage.getItem('secondme_user_info') || 'null');
```

**安全建议：**

- 隐式授权模式下，令牌存储在前端，存在一定安全风险
- 生产环境建议配合后端服务使用授权码模式
- 敏感操作应在后端验证令牌有效性
- 退出登录时应彻底清除所有存储数据

---

## 三、用户信息接口

### 3.1 用户基本信息接口

**接口地址：** `GET /api/secondme/user/info`

**请求头：**

```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**响应字段说明：**

| 字段名 | 类型 | 说明 | 示例值 |
|-------|------|-----|-------|
| userId | string | 用户唯一标识 | "u_abc123" |
| name | string | 用户姓名/昵称 | "李白" |
| email | string | 用户邮箱（需授权） | "libai@example.com" |
| avatar | string | 头像图片URL | "https://..." |
| bio | string | 个人简介 | "热爱唐诗的程序员" |
| selfIntroduction | string | 自我介绍详情 | "我是李白的粉丝..." |
| profileCompleteness | number | 资料完整度(0-100) | 85 |
| route | string | 用户主页路由 | "/profile/u_abc123" |

**本项目中的应用：**

```javascript
async getUserInfo() {
    try {
        const data = await this.apiRequest('/api/secondme/user/info');
        this.userInfo = data;
        localStorage.setItem('secondme_user_info', JSON.stringify(data));
        return data;
    } catch (error) {
        console.error('获取用户信息失败:', error);
        throw error;
    }
}
```

登录成功后，用户信息将展示在登录卡片的用户信息区域，包括头像、用户名和自我介绍。

### 3.2 用户兴趣标签接口

**接口地址：** `GET /api/secondme/user/shades`

**请求头：**

```
Authorization: Bearer {access_token}
Content-Type: application/json
```

**响应字段说明：**

| 字段名 | 类型 | 说明 |
|-------|------|-----|
| shades | array | 兴趣标签列表 |
| shades[].id | number | 标签唯一ID |
| shades[].shadeName | string | 标签名称 |
| shades[].confidenceLevel | string | 置信度等级（VERY_HIGH/HIGH/MEDIUM/LOW/VERY_LOW） |
| shades[].shadeDescription | string | 标签描述 |
| shades[].shadeContent | string | 标签详细内容 |
| shades[].hasPublicContent | boolean | 是否有公开内容 |

**兴趣标签在古今幻境中的应用场景：**

| SecondMe标签类型 | 古今幻境应用 |
|----------------|-------------|
| 历史爱好者 | 推荐进入"大明早朝"场景 |
| 诗词文学 | 推荐进入"大唐诗会"场景 |
| 法律/推理 | 推荐进入"县衙断案"场景 |
| 武侠/江湖 | 解锁隐藏的江湖场景 |

### 3.3 错误响应处理

SecondMe API 采用统一的错误响应格式：

```json
{
    "code": 403,
    "message": "缺少必需的权限",
    "subCode": "oauth2.scope.insufficient"
}
```

**常见错误码：**

| 错误码 | 错误说明 | 处理建议 |
|-------|---------|---------|
| oauth2.scope.insufficient | 权限不足 | 检查scopes配置，申请必要权限 |
| auth.scope.missing | 缺少权限 | 同上 |
| secondme.user.invalid_id | 无效用户ID | 检查userId是否正确 |
| secondme.stream.error | 流式响应错误 | 重试请求 |
| tts.text.too_long | 文本超过限制 | 缩短输入文本 |

---

## 四、前端集成实现

### 4.1 SecondMeService 服务类

项目封装了 `SecondMeService` 类，统一管理所有与 SecondMe API 的交互：

```javascript
class SecondMeService {
    constructor() {
        this.accessToken = localStorage.getItem('secondme_access_token');
        this.userInfo = JSON.parse(localStorage.getItem('secondme_user_info') || 'null');
    }

    // 检查登录状态
    isLoggedIn() {
        return !!this.accessToken && !!this.userInfo;
    }

    // 获取授权URL
    getAuthUrl() {
        const params = new URLSearchParams({
            client_id: SecondMeConfig.clientId,
            redirect_uri: SecondMeConfig.redirectUri,
            response_type: 'token',
            scope: SecondMeConfig.scopes.join(' ')
        });
        return `${SecondMeConfig.baseURL}/oauth/authorize?${params.toString()}`;
    }

    // 处理OAuth回调
    handleAuthCallback() {
        const hash = window.location.hash;
        if (hash) {
            const params = new URLSearchParams(hash.substring(1));
            const token = params.get('access_token');
            if (token) {
                this.accessToken = token;
                localStorage.setItem('secondme_access_token', token);
                window.history.replaceState({}, document.title, window.location.pathname);
                return true;
            }
        }
        return false;
    }

    // 通用API请求方法
    async apiRequest(endpoint, options = {}) {
        const headers = {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
            ...options.headers
        };

        const response = await fetch(`${SecondMeConfig.baseURL}${endpoint}`, {
            ...options,
            headers
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'API请求失败');
        }

        return response.json();
    }

    // 获取用户信息
    async getUserInfo() {
        const data = await this.apiRequest('/api/secondme/user/info');
        this.userInfo = data;
        localStorage.setItem('secondme_user_info', JSON.stringify(data));
        return data;
    }

    // 获取兴趣标签
    async getUserShades() {
        return await this.apiRequest('/api/secondme/user/shades');
    }

    // 退出登录
    logout() {
        this.accessToken = null;
        this.userInfo = null;
        localStorage.removeItem('secondme_access_token');
        localStorage.removeItem('secondme_user_info');
    }
}
```

### 4.2 登录流程集成

**SecondMe登录按钮点击处理：**

```javascript
const secondmeLoginBtn = document.getElementById('secondmeLoginBtn');

secondmeLoginBtn.addEventListener('click', () => {
    // 验证Client ID配置
    if (!SecondMeConfig.clientId || SecondMeConfig.clientId === 'YOUR_CLIENT_ID') {
        showToast('请配置 SecondMe Client ID', 'error');
        return;
    }

    // 跳转至授权页面
    window.location.href = secondMeService.getAuthUrl();
});
```

**OAuth回调处理：**

```javascript
// 页面加载时检查是否从授权服务器返回
if (secondMeService.handleAuthCallback()) {
    showLoading('正在获取用户信息...');
    secondMeService.getUserInfo()
        .then(user => {
            hideLoading();
            showUserInfo(user);
            showToast('SecondMe 登录成功！', 'success');
        })
        .catch(error => {
            hideLoading();
            showToast('获取用户信息失败', 'error');
        });
}
```

**用户信息展示：**

```javascript
function showUserInfo(user) {
    document.getElementById('userAvatar').src = user.avatar || '默认头像URL';
    document.getElementById('userName').textContent = user.name || '古今旅人';
    document.getElementById('userBio').textContent = user.bio || user.selfIntroduction || '欢迎来到古今幻境';

    // 隐藏登录表单，显示用户信息卡片
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('userInfo').classList.add('visible');
}
```

---

## 五、配置指南

### 5.1 获取SecondMe应用凭证

1. **注册开发者账号**
   - 访问 SecondMe 开发者平台（https://developer.second.me）
   - 完成开发者注册并实名认证

2. **创建应用**
   - 进入「应用管理」页面
   - 点击「创建应用」按钮
   - 填写应用信息：
     - 应用名称：古今幻境
     - 应用类型：Web应用
     - 官方网站：项目官网地址
     - 回调地址：填写部署后的登录页面地址

3. **获取Client ID**
   - 创建应用后，在应用详情页面获取 Client ID
   - 格式示例：`sm_live_xxxxxxxxxxxx`

4. **申请权限**
   - 在应用配置中申请以下权限：
     - `user.info` - 用户基本信息
     - `user.info.shades` - 兴趣标签
     - `chat` - 聊天功能

### 5.2 配置信息填写

在 `index.html` 文件中找到以下配置区域，将占位符替换为实际值：

```javascript
const SecondMeConfig = {
    baseURL: 'https://api.mindverse.com/gate/lab',
    clientId: 'YOUR_CLIENT_ID',  // ← 替换为您的Client ID
    redirectUri: window.location.origin + '/callback',  // ← 修改为实际回调地址
    scopes: ['user.info', 'user.info.shades', 'chat']
};
```

### 5.3 本地开发配置

本地开发时，可使用 `localhost` 地址作为回调URI：

```javascript
const SecondMeConfig = {
    // ...
    redirectUri: 'http://localhost:3000/',  // 本地开发
    // redirectUri: 'https://your-domain.com/',  // 生产环境
    // ...
};
```

**重要提示：** 回调地址必须与 SecondMe 应用配置中登记的地址一致，否则会导致授权失败。

---

## 六、安全与隐私

### 6.1 安全措施

| 安全措施 | 实现方式 |
|---------|---------|
| HTTPS传输 | 所有API请求均通过HTTPS加密传输 |
| 令牌存储 | 使用localStorage存储，不在URL参数中明文传递 |
| 令牌刷新 | 隐式授权模式下，令牌有效期由SecondMe控制 |
| 错误处理 | 统一捕获API错误，避免泄露敏感信息 |

### 6.2 隐私保护

本项目严格遵循以下隐私保护原则：

1. **最小权限原则**：仅申请业务必需的API权限
2. **数据最小化**：仅获取并存储必要的用户信息
3. **透明告知**：在登录页面明确告知用户需要获取的信息
4. **用户控制**：用户可随时退出登录并清除个人数据

### 6.3 隐私政策说明

用户通过SecondMe登录时，将遵循以下数据使用规则：

- **收集的信息**：用户名、头像、个人简介、兴趣标签
- **使用目的**：提供个性化历史场景推荐和AI对话体验
- **存储期限**：仅在用户会话期间存储，退出登录后自动清除
- **第三方共享**：不与任何第三方共享用户信息

---

## 七、后续开发计划

### 7.1 短期计划（V2版本）

| 功能 | API接口 | 优先级 |
|-----|---------|-------|
| 个性化场景推荐 | /api/secondme/user/shades | 🔴 高 |
| AI角色对话 | /api/secondme/chat/stream | 🔴 高 |
| 语音播报诗词 | /api/secondme/tts/generate | 🟡 中 |

### 7.2 中期计划（V3版本）

| 功能 | API接口 | 优先级 |
|-----|---------|-------|
| 多轮对话记忆 | /api/secondme/chat/session/* | 🟡 中 |
| Agent Memory上报 | /api/secondme/agent_memory/ingest | 🟢 低 |
| 笔记同步 | /api/secondme/note/add | 🟢 低 |

### 7.3 长期愿景

未来计划将 SecondMe 的AI分身能力深度整合到古今幻境的每个场景中：

- **大唐诗会**：AI诗人NPC根据用户的SecondMe兴趣标签调整对话风格
- **大明早朝**：AI大臣NPC根据用户的政治立场标签调整剧情走向
- **县衙断案**：AI证人和NPC根据用户的性格标签调整互动方式

---

## 八、常见问题

### Q1：授权页面打不开怎么办？

**可能原因：**
- Client ID配置错误
- 回调地址与登记地址不一致
- 网络问题或浏览器拦截

**解决方案：**
1. 检查 `SecondMeConfig.clientId` 是否正确配置
2. 确认回调地址与SecondMe开发者平台登记一致
3. 尝试更换浏览器或关闭广告拦截插件

### Q2：获取用户信息失败怎么解决？

**可能原因：**
- 访问令牌已过期
- 权限不足

**解决方案：**
1. 清除浏览器缓存，重新进行授权流程
2. 检查申请的权限是否包含 `user.info`
3. 查看浏览器控制台的具体错误信息

### Q3：如何在生产环境使用？

**部署检查清单：**
- [ ] 申请并配置正式的Client ID（非测试ID）
- [ ] 在SecondMe平台添加生产环境的回调地址
- [ ] 确保网站部署在HTTPS协议下
- [ ] 配置适当的CORS策略（如需要）
- [ ] 更新隐私政策并添加法律声明

---

## 九、附录

### 9.1 API响应示例

**用户信息响应：**
```json
{
    "userId": "u_demo123",
    "name": "李太白",
    "email": "libai@example.com",
    "avatar": "https://cdn.second.me/avatars/demo123.jpg",
    "bio": "热爱唐诗的现代诗人",
    "selfIntroduction": "我从小喜欢李白的诗，希望能穿越到唐朝与诗仙相遇。",
    "profileCompleteness": 92,
    "route": "/profile/u_demo123"
}
```

**兴趣标签响应：**
```json
{
    "shades": [
        {
            "id": 1001,
            "shadeName": "唐诗",
            "confidenceLevel": "VERY_HIGH",
            "shadeDescription": "对唐代诗词有深厚兴趣",
            "shadeContent": "熟悉李白、杜甫、白居易等诗人作品",
            "hasPublicContent": true
        },
        {
            "id": 1002,
            "shadeName": "历史",
            "confidenceLevel": "HIGH",
            "shadeDescription": "对中国古代史感兴趣",
            "shadeContent": "尤其关注盛唐时期的历史",
            "hasPublicContent": true
        }
    ]
}
```

### 9.2 联系与支持

如在集成过程中遇到问题，可通过以下方式获取支持：

- **开发者文档**：https://develop-docs.second.me
- **技术支持邮箱**：support@second.me
- **开发者社区**：https://community.second.me

---

*文档版本：v1.0*
*更新日期：2026年3月*
*作者：古今幻境项目组*
