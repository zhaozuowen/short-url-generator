# URL Shortener

极简自托管 URL 短链服务 - <500行核心代码，完整测试覆盖

## 特性

- 创建短链接（支持自定义短码）
- 点击统计（时间戳、IP、User-Agent、Referer）
- 简洁的 Web 界面
- CLI 命令行工具
- 一条命令启动：`npx url-shortener serve`

## 快速开始

### 安装

```bash
npm install
```

### 系统要求

- Node.js >= 18
- Python 3 和 C++ 编译器（用于 better-sqlite3）

#### Linux
```bash
sudo apt-get install build-essential python3
```

#### macOS
```bash
xcode-select --install
```

#### Windows
安装 [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)

### 运行

```bash
npm start
```

服务将在 http://localhost:3000 启动。

## CLI 使用

```bash
# 创建短链
npx url-shortener create https://example.com/long-url

# 创建带自定义短码的短链
npx url-shortener create https://example.com/long-url --code my-link

# 列出所有短链
npx url-shortener list

# 查看详情
npx url-shortener info my-link

# 查看统计
npx url-shortener stats my-link

# 删除短链
npx url-shortener delete my-link

# 启动 Web 服务
npx url-shortener serve
```

## API 端点

| 方法 | 路径 | 功能 |
|------|------|------|
| POST | /api/shorten | 创建短链 |
| GET | /api/urls | 列出所有短链 |
| GET | /api/urls/:code | 获取短链详情 |
| DELETE | /api/urls/:code | 删除短链 |
| GET | /api/urls/:code/stats | 获取统计信息 |
| GET | /:code | 重定向到原 URL |

## 配置

创建 `.env` 文件（可选）：

```bash
# Server
PORT=3000
HOST=localhost

# Database
DB_PATH=./data/shortener.db

# Logging
LOG_LEVEL=info

# Feature flags
ENABLE_ANALYTICS=true
REQUIRE_AUTH=false
```

## 测试

```bash
npm test
```

## 项目结构

```
url-shortener/
├── src/
│   ├── db/
│   │   └── index.js          # SQLite 初始化和表创建（WAL 模式）
│   ├── validators.js         # URL 和短码验证、规范化
│   ├── errors.js             # 自定义错误类
│   ├── services/
│   │   ├── url.js            # 短链创建、查询、软删除核心逻辑
│   │   └── analytics.js      # 统计记录和查询
│   ├── routes/
│   │   └── index.js          # Express 路由定义
│   ├── cli/
│   │   └── index.js          # CLI 命令定义
│   ├── config.js             # 配置加载（dotenv + 默认值）
│   └── index.js              # 主入口
├── tests/
│   ├── db.test.js
│   ├── validators.test.js
│   ├── services.test.js
│   └── routes.test.js
├── public/                   # Web 界面静态文件
├── package.json
└── README.md
```

## 限制（已知问题）

- **SQLite 写阻塞**：`better-sqlite3` 使用同步写入。在高写入负载下，请求可能会排队。这对于 MVP 使用（单用户、本地开发）是可以接受的。
- **无速率限制**：服务设计为本地可信使用。对于公开部署，建议在反向代理层面实现速率限制。
- **无过期机制**：URL 永不过期。数据库会无限增长。v2 将添加 TTL/过期和清理任务。
- **可预测短码**：顺序 ID 意味着 URL 可以被枚举（`0`、`1`、`2`...）。对于本地用例，隐私不是问题。
- **无点击去重**：来自同一 IP/用户的多次点击都会被计数。这提供原始点击计数，而不是唯一访客。

## 开发

```bash
# 开发模式（自动重启）
npm run dev

# 测试
npm test

# 测试覆盖率
npm run test:coverage
```

## License

MIT
