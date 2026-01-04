# MCP 天气查询 Agent

基于 Model Context Protocol (MCP) 的天气查询智能体，集成 DeepSeek 和 LangChain，使用和风天气 API 提供天气查询和预警功能。

## 项目架构

本项目采用 MCP 协议架构，包含以下三个核心组件：

1. **MCP 服务器** (`server/`): 提供天气相关工具，包括获取天气预警和天气预报功能
2. **MCP 客户端** (`client/`): 连接服务器，发送工具调用请求，处理返回结果
3. **MCP Inspector**: 用于调试和测试 MCP 服务器，提供可视化界面
4. **Agent** (`agent/`): 集成 LangChain 和 DeepSeek 的智能体，通过自然语言与用户交互

## 功能特性

- 🌤️ **实时天气查询**: 获取指定城市的实时天气信息
- 📅 **天气预报**: 获取7天天气预报
- ⚠️ **天气预警**: 获取天气预警信息
- 🤖 **智能对话**: 使用 DeepSeek 和 LangChain 实现自然语言交互
- 🔧 **MCP 协议**: 基于标准 MCP 协议，易于扩展和集成

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `env.example` 文件为 `.env`：

```bash
cp env.example .env
```

编辑 `.env` 文件，填入必要的 API 密钥：

```env
# DeepSeek API 配置
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_MODEL=deepseek-chat

# 和风天气 API 配置
QWEATHER_API_KEY=your_qweather_api_key_here
QWEATHER_BASE_URL=https://devapi.qweather.com/v7
```

> 💡 **获取 API 密钥**:
> - DeepSeek API Key: 访问 [https://platform.deepseek.com](https://platform.deepseek.com) 注册并获取
> - 和风天气 API Key: 访问 [https://dev.qweather.com](https://dev.qweather.com) 注册并获取

### 3. 运行项目

#### 运行 MCP 服务器

```bash
npm run server
```

#### 运行 MCP 客户端（测试）

```bash
npm run client
```

#### 运行 MCP Inspector（调试工具）

```bash
npm run inspector
```

这将启动一个可视化界面，用于调试和测试 MCP 服务器。

#### 运行 Agent（完整功能）

```bash
npm run agent
```

这将启动完整的天气查询 Agent，支持自然语言交互。

## 使用示例

### 使用 Agent 进行天气查询

```javascript
import WeatherAgent from './agent/index.js';
import dotenv from 'dotenv';

dotenv.config();

const agent = new WeatherAgent();

// 初始化 Agent
await agent.initialize();

// 查询天气
const response = await agent.query('北京今天天气怎么样？');
console.log(response);

// 关闭 Agent
await agent.close();
```

### 直接使用 MCP 客户端

```javascript
import MCPWeatherClient from './client/index.js';

const client = new MCPWeatherClient();

// 连接服务器
await client.connect();

// 调用工具
const weather = await client.callTool('get_current_weather', {
  location: '北京'
});

console.log(weather);

// 断开连接
await client.disconnect();
```

## 项目结构

```
01-mcp-weather/
├── server/                 # MCP 服务器
│   ├── index.js           # 服务器主文件
│   └── weather-api.js     # 和风天气 API 客户端
├── client/                 # MCP 客户端
│   └── index.js           # 客户端主文件
├── agent/                  # Agent 实现
│   └── index.js           # Agent 主文件（集成 LangChain 和 DeepSeek）
├── package.json           # 项目配置
├── env.example            # 环境变量示例
├── .gitignore            # Git 忽略文件
└── README.md             # 项目文档
```

## API 参考

### MCP 工具

#### 1. get_current_weather

获取指定城市的实时天气信息。

**参数**:
- `location` (string, 必需): 城市名称或经纬度坐标

**示例**:
```javascript
await client.callTool('get_current_weather', {
  location: '北京'
});
```

#### 2. get_weather_forecast

获取指定城市的7天天气预报。

**参数**:
- `location` (string, 必需): 城市名称或经纬度坐标

**示例**:
```javascript
await client.callTool('get_weather_forecast', {
  location: '上海'
});
```

#### 3. get_weather_alerts

获取指定城市的天气预警信息。

**参数**:
- `location` (string, 必需): 城市名称或经纬度坐标

**示例**:
```javascript
await client.callTool('get_weather_alerts', {
  location: '深圳'
});
```

## 开发模式

使用开发模式可以自动重启服务：

```bash
# 开发模式 - 服务器
npm run dev:server

# 开发模式 - 客户端
npm run dev:client

# 开发模式 - Agent
npm run dev:agent
```

## 技术栈

- **MCP SDK**: `@modelcontextprotocol/sdk` - Model Context Protocol 官方 SDK
- **LangChain**: `langchain` - 用于构建 LLM 应用
- **DeepSeek**: 通过 OpenAI 兼容 API 使用 DeepSeek 模型
- **和风天气 API**: 提供天气数据服务
- **Node.js**: 运行环境

## 注意事项

1. 需要有效的 DeepSeek API Key 和和风天气 API Key
2. 和风天气 API 有调用频率限制，请合理使用
3. MCP Inspector 需要单独安装：`npm install -g @modelcontextprotocol/inspector` 或使用 `npx`
4. 确保 Node.js 版本 >= 18.0.0

## 许可证

ISC

