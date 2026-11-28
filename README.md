# 本元智膳 · 中医智能食养助手

基于 **Flask + LLM Chat API（OpenAI 兼容）** 的中医食养 Web 应用，面向都市人群提供「中医知识 + AI 食养咨询 + 智膳好物」一站式服务。包含品牌首页、用户账号（注册/登录/退出）、智膳商城（含搜索/分类/商品详情）、AI 食养顾问（多轮对话、逐字流式输出、用户档案）、中医小课堂视频与联系我们页面。界面采用温润中医宣纸调，支持日间/夜间模式与移动端适配。

---

## 目录

- [功能概览](#功能概览)
- [技术栈](#技术栈)
- [项目结构](#项目结构)
- [快速开始](#快速开始)
- [路由说明](#路由说明)
- [AI 功能实现（重点）](#ai-功能实现重点)
- [账号系统](#账号系统)
- [API 说明](#api-说明)
- [商城数据维护](#商城数据维护)
- [前端架构说明](#前端架构说明)
- [注意事项](#注意事项)

---

## 功能概览

| 模块 | 说明 |
|------|------|
| **用户账号** | 手机号注册 / 登录 / 退出；顶部头像旁显示脱敏手机号（如 `199****8888`）；未登录时点击「未登录」可回到登录页；注册时若手机号已注册，自动预填账号密码到登录表单 |
| **首页** | 品牌 Slogan、饮食失衡现状、四大核心优势 |
| **智膳好物** | 商品卡片网格，顶部搜索框 + 胶囊分类筛选（全部 / 🍲食养膳品 / 🌿本草外养），一排固定 3 个，筛选结果居中显示 |
| **商品详情** | 点击卡片进入详情（复用原 `product_detail.html` 的 `pd-page` 样式，已内联到 `index.html`），左图右文电商布局，**不同口味/规格点击切换不同图片、价格、描述与配方** |
| **AI食养顾问** | 基于 LLM 的多轮对话，从中医角度做食养分析；回复**逐字流式输出**（打字机效果）；自动识别/填写年龄性别档案 |
| **中医小课堂** | 本地视频列表 + 分类筛选（药食同源/身体问题/经络穴位/四季养生/情志睡眠） |
| **联系我们** | 客服电话、微信、邮箱、线下体验店卡片 + 顾问服务 + 售后保障（7天无理由退换 / 3个月质保 / AI顾问跟进 已合并为一张统一服务卡片） |
| **夜间模式** | 主题偏好保存在浏览器 `localStorage` |

### 在售商品（6 款，前端数据驱动）

| 系列 | 商品 | 口味/规格 | 价格区间 |
|------|------|-----------|----------|
| 食养膳品 | 即食代餐点心 | 苓薏清润养生糕 / 轻养祛湿即食谷昔 | ¥29.90 / ¥39.90 |
| 食养膳品 | 药食同源汤料包 | 茯苓淮山猪骨汤料 / 白萝卜陈皮排骨 / 当归生姜羊肉 / 薏米赤小豆瘦肉 / 玉米须胡萝卜瘦肉 / 冬瓜薏米排骨 | ¥45.90 ~ ¥55.90 |
| 食养膳品 | 特色药食同源饮品 | 梨黄瓜佛手清饮 / 雪茉红露 / 姜橙陈皮饮 | ¥19.90 |
| 食养膳品 | 日常健脾养生羹 | 银耳山药薏米羹 / 芸豆板栗芡实羹 / 红薯红枣薏米羹 | ¥39.90 |
| 本草外养 | 中医浴球 | 安神助眠款 | ¥49.90 |
| 本草外养 | 智能温控中药枕 | 玫瑰花薰衣草款 / 沉香远志款 | ¥109 / ¥129 |

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | Python 3、Flask、Flask-CORS、requests |
| AI | OpenAI 兼容 Chat Completions 接口（`ai_config.py` 支持多模型切换，默认 kimi-k3） |
| 账号 | 本地 JSON 持久化（`data/users.json` + `data/sessions.json`）+ `werkzeug.security` 密码哈希 |
| 前端 | Jinja2 模板、原生 JS（单页多视图）、`static/css/style.css` |
| Markdown | [marked](https://marked.js.org)（CDN）渲染 AI 回复 |
| 图标 | [Lucide Icons](https://lucide.dev)（CDN） |
| 配置 | `python-dotenv` 读取 `.env` 中的 API Key |

---

## 项目结构

```
health_assistant_web/
├── app.py                      # Flask 应用、页面与 API 路由、会话/账号管理、AI 对话接口、系统提示词
├── ai_config.py                # 多模型配置（DeepSeek / kimi-k3 等 OpenAI 兼容服务）
├── requirements.txt            # Python 依赖
├── .env                        # 环境变量（需自行创建，勿提交密钥）
├── README.md                   # 项目说明
├── data/
│   ├── conversations.json      # AI 会话持久化（首次运行自动生成）
│   ├── users.json              # 注册用户（手机号 + 密码哈希 + 创建时间）
│   └── sessions.json           # 登录会话（token → 手机号 + 登录时间）
├── templates/
│   ├── index.html              # 主站（首页/商城/详情/AI/视频/联系，含商品数据与渲染脚本 + 商品详情 pd-page 内联样式）
│   └── login.html              # 登录 / 注册页
└── static/
    ├── css/style.css           # 全局样式与设计系统变量
    ├── js/script.js            # 导航、主题、登录状态、AI 聊天（含打字机流式输出）
    ├── img/                    # 商品图 / 配方说明图 / AI 形象 / Logo
    └── video/                  # 中医小课堂视频
```

> **说明**：早期版本存在 `product_detail.html`（旧版独立详情页）、`manifest.json` / `sw.js`（PWA 资源）等文件，上线清理时已删除——商品详情样式已内联进 `index.html`，PWA 未被引用。运行后生成的 `__pycache__/` 为 Python 编译缓存，可安全删除、不建议提交。

---

## 快速开始

### 1. 环境要求
- Python 3.8+
- 可用的 LLM API Key（OpenAI 兼容，如 kimi / DeepSeek）

### 2. 安装依赖
```bash
cd health_assistant_web
pip install -r requirements.txt
```

### 3. 配置环境变量
在项目根目录创建 `.env`。**密钥名需与 `ai_config.py` 中激活模型的 `env_key` 对应**：

```env
# 默认激活 kimi-k3（见 ai_config.py 的 ACTIVE_MODEL）
KIMI_API_KEY=你的_kimi_API_密钥

# 若切换到 DeepSeek，改用下面这个并修改 ai_config.py：
# DEEPSEEK_API_KEY=你的_DeepSeek_API_密钥
```

### 4. 启动服务
```bash
python app.py
```
默认在 `http://0.0.0.0:5000` 启动（`debug=True`）。访问：
- 登录 / 注册：`http://127.0.0.1:5000/`（或 `/login`）
- 主站：`http://127.0.0.1:5000/index`
- AI 食养顾问 / 智膳好物均在 `index` 页内导航切换

> `data/` 下三个 JSON 文件会在首次启动或首次写入时自动生成，无需手动创建。

---

## 路由说明

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/`、`/login` | 登录 / 注册页 |
| `GET` | `/index` | 主站（首页/商城/AI/视频/联系，单页多视图） |
| `POST` | `/api/register` | 注册（手机号 + 密码），成功即自动登录 |
| `POST` | `/api/login` | 登录，返回 token |
| `POST` | `/api/logout` | 退出登录 |
| `GET` | `/api/me` | 查询当前登录状态（返回脱敏手机号） |
| `GET` | `/api/conversations` | 列出所有对话 |
| `POST` | `/api/conversations` | 新建对话 |
| `GET` | `/api/conversations/<id>` | 获取某对话详情（含消息） |
| `DELETE` | `/api/conversations/<id>` | 删除对话 |
| `POST` | `/api/conversations/<id>/profile` | 保存/确认用户档案（年龄、性别） |
| `POST` | `/api/chat` | **AI 对话接口**（核心） |

---

## AI 功能实现（重点）

AI 食养顾问采用 **「前端（打字机流式渲染） + 后端（会话管理 / 提示词 / 模型调用）」** 的完整闭环。

### 1. 一次对话的完整链路

```
用户在输入框发送消息
   │
   ▼  static/js/script.js — sendMessageToAI(userMsg)
   │  · 若没有会话先自动 createConversation()
   │  · addMessage('user', 用户消息) 立即上屏
   │  · showTyping() 显示“智膳调配中…”三点动画
   │  · fetch POST /api/chat { message, session_id }
   ▼  app.py — /api/chat
   │  1. 校验消息、定位/新建会话
   │  2. extract_profile_from_text()：从文字中正则提取年龄/性别并写入档案
   │  3. auto_conversation_title()：首条问题自动生成对话标题
   │  4. 组装 messages：[system 提示词] + 最近 20 条历史 + 本次 user 消息
   │  5. 调用模型 /chat/completions
   │  6. 成功后把 user+assistant 追加进会话并落盘 data/conversations.json
   ▼  返回 { reply, session_id, profile, title }
   │  · typeMessage(data.reply) —— 逐字打字机渲染回复
   ▼  用户看到 AI 回复逐字“打字”出现
```

### 2. 多模型配置与切换（`ai_config.py`）

应用没有硬编码单一模型，而是维护一组 **OpenAI 兼容的 Chat Completions 配置档案**，通过 `ACTIVE_MODEL` 一行切换：

```python
ACTIVE_MODEL = "kimi-k3"   # 改这里即可切换模型

PROFILES = {
    "deepseek": { "url": ".../v1/chat/completions", "env_key": "DEEPSEEK_API_KEY",
                  "model": "deepseek-chat", "payload_extra": {temperature:0.7, max_tokens:800} },
    "kimi-k3":   { "url": ".../v1/chat/completions", "env_key": "KIMI_API_KEY",
                   "model": "kimi-k3", "payload_extra": {temperature:1, max_tokens:800} },
}
```

- `url`：OpenAI 兼容的 `/chat/completions` 地址
- `env_key`：API Key 从 `.env` 读取的变量名
- `payload_extra`：合并进请求体的模型特有参数（`temperature` / `max_tokens`）
- `get_config()` 返回激活模型的完整配置，未定义时报错提醒

这样**换模型只需改一行 + 配一个 Key**，代码主体无需改动。

### 3. 系统提示词设计（`app.py get_system_prompt`）

这是 AI 行为风格的灵魂，把一个通用大模型约束成专业的中医食养顾问：

- **角色定位**：专业、温暖的中医食疗专家，擅长“以食为药”
- **体质 → 食材对照库**：内置失眠肝火、脾气虚、阳虚、阴虚、痰湿、肝郁气滞、血虚等常见证候对应的推荐食材（如失眠→百合/莲子/酸枣仁）
- **对话流程引导**：先确认年龄性别 → 共情 → 判断体质 → 给 2-3 种食材及原理 → 必要追问 → 给具体食谱
- **食谱输出格式模板**：食材/做法/功效/食用时间，保证回复结构化
- **安全红线（禁止行为）**：不开内服中药处方、不承诺治愈、不替代医疗诊断，急症建议就医
- **结尾固定提醒**：统一附加“食疗建议仅供参考，如症状持续请及时就医”
- **动态注入档案**：若已确认年龄性别，向提示词末尾注入 `【当前用户档案】`，让回答更个性化

```python
messages = [
    {"role": "system", "content": get_system_prompt(conv.get("profile"))},
    *history,                       # 最近 20 条
    {"role": "user", "content": user_message},
]
```

### 4. 用户档案：年龄 / 性别的双重获取

- **表单填写**：首次对话弹出档案卡片，`/api/conversations/<id>/profile` 保存，并把“我今年X岁，性别X”作为一条 user 消息加入历史，AI 确认后档案生效
- **文字自动提取**：`extract_profile_from_text()` 用正则从用户话里识别（如“我28岁”“女生”），无需单独表单
- **档案注入提示词**：只有年龄、性别都齐全时才注入「用户档案」，否则提示词要求 AI 先礼貌确认这两项
- 档案按对话隔离（`profile` 存在每个会话对象里），互不串扰

### 5. 会话管理：多对话 + JSON 持久化

- 每个会话是 `data/conversations.json` 里的一行，含 `id / title / created_at / updated_at / profile / messages`
- 前端左侧“历史对话”列表展示全部会话，支持切换、新建、删除
- 消息按需裁剪：发送时只带最近 **20 条** 作为上下文；落盘后若超过 **40 条**，保留开场欢迎语 + 最近 38 条，控制 token 消耗
- 对话标题由首条用户消息**自动生成**（截断到 18 字）

### 6. 前端：逐字打字机流式输出（`typeMessage`）

后端一次性返回完整回复，前端把「整段渲染」改成「逐字渐显」，观感上接近流式：

- 创建回复气泡后，每 **28ms 追加 2 个字符**，边打边自动滚动到底部
- 打字过程中用 `marked.parse(chunk)` **渐进渲染**已输出的部分，保证 Markdown 格式（加粗/换行）同步生效
- 全部输出完成后完整渲染一遍，收尾
- 切换对话、加载历史、错误提示仍走一次性渲染，不逐字

```js
const timer = setInterval(function () {
    i += step;                        // 每次 +2 字符
    if (i >= text.length) { clearInterval(timer); render(text); return; }
    render(text.slice(0, i));         // marked 渐进渲染
}, 28);
```

### 7. 错误处理

- 请求超时（30s）→ 返回 504，前端提示重试
- 余额不足（HTTP 402 / insufficient）→ 明确提示“API 余额不足，请联系管理员充值”
- 其它模型错误 → 透传错误信息；前端网络异常 → 友好提示

---

## 账号系统

登录 / 注册 / 退出为独立的**前端页面 + 后端接口**闭环，账号数据用本地 JSON 持久化：

- **注册**（`POST /api/register`）：校验手机号（11 位）与密码（≥6 位），密码经 `werkzeug.security` 哈希后存入 `data/users.json`；成功即签发 token 自动登录。
- **登录**（`POST /api/login`）：手机号 + 密码校验通过后签发 token，写入 `data/sessions.json`；前端把 token 存入 `localStorage`。
- **退出**（`POST /api/logout`）：清除服务端会话并移除本地 token，顶部标签恢复为「未登录」。
- **状态查询**（`GET /api/me`）：根据 token 返回是否登录及脱敏手机号（只显示前 3 位 + 后 4 位）。
- **交互细节**：顶部头像左侧以**纯文本**（无边框/胶囊）显示脱敏手机号；未登录时「未登录」变为可点击金色文字，点击回到登录页；注册时若手机号已注册，自动切到登录 tab 并预填账号密码。
- 登录页「获取验证码」为演示交互，点击弹出“验证码已发送”提示（未接入真实短信服务）。

---

## API 说明

### `POST /api/chat`

发送用户消息并获取 AI 回复。

**请求体：**
```json
{
  "message": "最近总是入睡困难，白天很累",
  "session_id": "conv_xxxxxxxxxxxx"
}
```
> `session_id` 可省略；省略或无效时会自动新建会话并返回新的 `session_id`。

**成功响应：**
```json
{
  "success": true,
  "reply": "……AI 回复内容……",
  "session_id": "conv_xxxxxxxxxxxx",
  "profile": { "age": 28, "gender": "女" },
  "title": "最近总是入睡困难"
}
```

### 账号接口
| 接口 | 说明 |
|------|------|
| `POST /api/register` | 注册，请求体 `{phone, password}`；已注册返回 409 |
| `POST /api/login` | 登录，请求体 `{phone, password}`；成功返回 `token` |
| `POST /api/logout` | 退出登录 |
| `GET /api/me` | 查询登录状态，返回 `{logged_in, phone_mask}` |

### 会话相关
| 接口 | 说明 |
|------|------|
| `GET /api/conversations` | 会话列表（按更新时间倒序） |
| `POST /api/conversations` | 新建会话（含欢迎语） |
| `GET /api/conversations/<id>` | 会话详情 |
| `DELETE /api/conversations/<id>` | 删除会话 |
| `POST /api/conversations/<id>/profile` | 保存档案，`confirm_message:true` 时追加确认消息 |

---

## 商城数据维护

商品与详情数据目前**写在前端** `templates/index.html` 的 `SHOP_DATA` 数组里（用户要求“详情写进前端、由前端渲染”），图片和配方说明图放在 `static/img/`。

每个商品的结构：

```js
{
  id: 'soup-series',
  category: 'food',            // 分类标识：food=食养膳品 / external=本草外养（用于胶囊筛选）
  tag: '药膳汤料包',
  name: '药食同源汤料包',
  cover: '/static/img/xxx.jpg',   // 卡片封面图
  subtitle: '……',
  cardFormula: '茯苓 · 当归 · ……',  // 卡片配方摘要
  specWord: '口味/规格',          // 规格按钮文案
  formulaImg: '/static/img/xxx.png', // 详情页配方说明图（可 null 隐藏）
  variants: [                      // 不同口味/规格：点击切换图片+价格+描述+配方
    { label: '茯苓淮山猪骨汤料', image: '.../porkbone_soup.jpg', price: '¥45.90', desc: '……',
      herbs: [{name:'茯苓', amount:'主料', effect:'健脾渗湿'}, ...] }
  ],
  highlights: [ { icon, title, desc } ],
  intro: '……'
}
```

**分类筛选**：`visibleProducts()` 依据 `category` 与当前筛选值匹配；**卡片封面**读 `cover`，**详情图/价格/配方**随 `variants` 里当前选中的规格联动（`renderDetail`）。注意 `category` 是分类标识、`cover` 才是封面图路径，二者不要混用。

---

## 前端架构说明

主站 `index.html` 为**单页多视图**，五个视图通过 `display` 切换（`script.js` 的 `switchView`）：

```
homeView          → 首页
productView       → 智膳好物（搜索 + 胶囊筛选 + 商品网格）
productDetailView → 商品详情（pd-page 样式，前端渲染）
aiView            → AI 食养顾问（聊天工作台）
videosView        → 中医小课堂
contactView       → 联系我们
```

- AI 工作台外层为 `flex` 居中容器（垂直水平居中，与导航栏留间隙）
- 商品详情复用原 `product_detail.html` 的 `.pd-page` 命名空间样式，已内联进 `index.html` 的 `<style>`（原独立文件已删除），不影响全局样式
- AI 回复 Markdown 由 `marked` 渲染（开启 `breaks`，单换行转 `<br>`），段落间距、气泡布局已按阅读体验微调
- 页面图标使用 Lucide，主题切换后重新渲染
- 顶部用户区：脱敏手机号（纯文本）+ 头像 + 下拉菜单（个人中心/夜间模式/退出登录），登录状态由 `/api/me` 刷新

---

## 注意事项

- **密钥安全**：`.env` 与 API Key 请勿提交到版本库
- **账号与会话存储**：当前用本地 JSON 文件（`data/users.json` / `data/sessions.json` / `data/conversations.json`）持久化，适合演示；高并发生产建议换数据库，并给密码哈希 / 会话 token 增加过期与校验
- **验证码为演示**：「获取验证码」仅前端提示，未接入真实短信通道；如需上线短信登录需对接短信服务商
- **模型依赖**：AI 能力依赖外部 LLM API，无 Key 时对话接口会报错（前端有错误提示）；本地离线无法生成回复
- **医疗免责**：本应用仅提供养生与食养参考，不替代专业诊疗
- **样式隔离**：改动商品详情/联系页等建议在对应命名空间内进行，避免影响全局 `style.css`

---

## 依赖版本

见 `requirements.txt`：

```
flask==2.3.3
flask-cors==4.0.0
requests==2.31.0
python-dotenv==1.0.0
```
