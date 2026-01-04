# 基于提示词的工具智能体项目

这是一个基于 DeepSeek API Function Calling 实现的工具智能体项目，支持通过自然语言与AI对话，AI可以智能地调用各种工具函数来完成任务。

## 功能特性

- 🤖 **智能对话**: 支持自然语言交互
- 🔧 **函数调用**: AI可以自动调用预定义的工具函数
- 🛠️ **工具扩展**: 轻松添加自定义工具函数
- 📝 **提示词配置**: 可自定义系统提示词
- 🔄 **多轮对话**: 支持上下文记忆的连续对话

## 可用工具

1. **getWeather** - 获取指定城市的天气信息
2. **calculate** - 计算数学表达式
3. **getCurrentTime** - 获取当前时间
4. **searchWeb** - 搜索网络信息（模拟）
5. **sendEmail** - 发送电子邮件（模拟）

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

编辑 `.env` 文件，填入你的 DeepSeek API Key：

```
DEEPSEEK_API_KEY=your_deepseek_api_key_here
```

> 💡 **获取 DeepSeek API Key**: 访问 [https://platform.deepseek.com](https://platform.deepseek.com) 注册并获取 API Key

### 3. 运行项目

```bash
# 运行主程序（包含示例对话）
npm start

# 或者使用开发模式（自动重启）
npm run dev

# 运行自定义示例
npm run example
```

## 使用示例

### 基本使用

```javascript
import FunctionCallAgent from './index.js';
import dotenv from 'dotenv';

dotenv.config();

const agent = new FunctionCallAgent('deepseek-chat');

// 设置系统提示词
agent.setSystemPrompt('你是一个有用的AI助手...');

// 与智能体对话
const response = await agent.chat('北京今天天气怎么样？');
console.log(response);
```

### 自定义工具

在 `tools.js` 文件中添加新的工具函数：

```javascript
// 1. 定义工具函数
export async function myCustomTool(param1, param2) {
  // 实现你的工具逻辑
  return { result: '...' };
}

// 2. 添加到工具映射
export const tools = {
  // ... 其他工具
  myCustomTool
};

// 3. 添加工具定义（兼容 OpenAI 格式）
export const toolDefinitions = [
  // ... 其他定义
  {
    type: 'function',
    function: {
      name: 'myCustomTool',
      description: '工具描述',
      parameters: {
        type: 'object',
        properties: {
          param1: { type: 'string', description: '参数1描述' },
          param2: { type: 'number', description: '参数2描述' }
        },
        required: ['param1']
      }
    }
  }
];
```

## 项目结构

```
01-function-call/
├── index.js          # 主程序文件（智能体核心逻辑）
├── tools.js          # 工具定义文件
├── package.json      # 项目配置
├── env.example       # 环境变量示例
├── README.md         # 项目文档
└── examples/         # 示例代码目录
    └── basic-usage.js
```

## API 参考

### FunctionCallAgent 类

#### 构造函数

```javascript
new FunctionCallAgent(model = 'deepseek-chat')
```

可用模型：
- `deepseek-chat` - 通用对话模型（默认）
- `deepseek-coder` - 代码专用模型

#### 方法

- `setSystemPrompt(systemPrompt)` - 设置系统提示词
- `chat(userMessage, maxIterations = 10)` - 与智能体对话
- `reset()` - 重置对话历史

## 注意事项

1. 需要有效的 DeepSeek API Key（可在 [DeepSeek 平台](https://platform.deepseek.com) 获取）
2. DeepSeek API 兼容 OpenAI API 格式，使用 OpenAI SDK 即可
3. 建议使用 `deepseek-chat` 模型以获得最佳的函数调用效果
4. 工具函数中的模拟API调用会有延迟，实际使用时需要替换为真实的API调用
5. 注意控制 `maxIterations` 参数，防止无限循环
6. DeepSeek 提供更优惠的价格，适合开发和学习使用

## 许可证

ISC

