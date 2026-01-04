/**
 * 基于提示词的工具智能体
 * 支持函数调用（Function Calling）的AI智能体实现
 * 使用 DeepSeek API
 */

import OpenAI from 'openai';
import dotenv from 'dotenv';
import { tools, toolDefinitions } from './tools.js';

// 加载环境变量
dotenv.config();

// 初始化 DeepSeek 客户端（兼容 OpenAI API）
const openai = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: 'https://api.deepseek.com',
});

/**
 * 智能体类
 */
class FunctionCallAgent {
  constructor(model = 'deepseek-chat') {
    this.model = model;
    this.messages = [];
    this.tools = tools;
    this.toolDefinitions = toolDefinitions;
  }

  /**
   * 设置系统提示词
   * @param {string} systemPrompt - 系统提示词
   */
  setSystemPrompt(systemPrompt) {
    this.systemPrompt = systemPrompt;
  }

  /**
   * 执行工具函数
   * @param {string} toolName - 工具名称
   * @param {object} parameters - 工具参数
   * @returns {Promise<any>} 工具执行结果
   */
  async executeTool(toolName, parameters) {
    if (!this.tools[toolName]) {
      throw new Error(`工具 ${toolName} 不存在`);
    }

    console.log(`\n🔧 调用工具: ${toolName}`);
    console.log(`📋 参数:`, parameters);

    try {
      const result = await this.tools[toolName](...Object.values(parameters));
      console.log(`✅ 结果:`, result);
      return result;
    } catch (error) {
      console.error(`❌ 工具执行错误:`, error);
      return {
        error: error.message,
        success: false
      };
    }
  }

  /**
   * 处理函数调用
   * @param {Array} toolCalls - 工具调用列表
   * @returns {Promise<Array>} 工具执行结果
   */
  async handleToolCalls(toolCalls) {
    const toolResults = [];

    for (const toolCall of toolCalls) {
      const { id, function: func } = toolCall;
      const { name, arguments: args } = func;

      // 解析参数
      const parameters = JSON.parse(args);

      // 执行工具
      const result = await this.executeTool(name, parameters);

      // 添加结果到消息列表
      toolResults.push({
        role: 'tool',
        tool_call_id: id,
        content: JSON.stringify(result)
      });
    }

    return toolResults;
  }

  /**
   * 与智能体对话
   * @param {string} userMessage - 用户消息
   * @param {number} maxIterations - 最大迭代次数（防止无限循环）
   * @returns {Promise<string>} 智能体回复
   */
  async chat(userMessage, maxIterations = 10) {
    // 初始化消息列表
    if (this.messages.length === 0 && this.systemPrompt) {
      this.messages.push({
        role: 'system',
        content: this.systemPrompt
      });
    }

    // 添加用户消息
    this.messages.push({
      role: 'user',
      content: userMessage
    });

    let iterations = 0;

    while (iterations < maxIterations) {
      iterations++;

      // 调用 DeepSeek API
      const response = await openai.chat.completions.create({
        model: this.model,
        messages: this.messages,
        tools: this.toolDefinitions,
        tool_choice: 'auto', // 让模型自动决定是否调用工具
      });

      const message = response.choices[0].message;
      console.log('message=', message);

      // 添加助手消息到历史
      this.messages.push(message);

      // 如果模型想要调用工具
      if (message.tool_calls && message.tool_calls.length > 0) {
        // 执行工具调用
        const toolResults = await this.handleToolCalls(message.tool_calls);

        // 将工具结果添加到消息列表
        this.messages.push(...toolResults);

        // 继续循环，让模型基于工具结果生成回复
        continue;
      }

      // 如果模型返回了最终回复
      if (message.content) {
        return message.content;
      }
    }

    throw new Error('达到最大迭代次数，可能存在无限循环');
  }

  /**
   * 重置对话历史
   */
  reset() {
    this.messages = [];
  }
}

/**
 * 主函数
 */
async function main() {
  // 检查API密钥
  if (!process.env.DEEPSEEK_API_KEY) {
    console.error('❌ 错误: 未设置 DEEPSEEK_API_KEY 环境变量');
    console.log('请在 .env 文件中设置 DEEPSEEK_API_KEY');
    process.exit(1);
  }

  // 创建智能体实例
  const agent = new FunctionCallAgent(process.env.DEEPSEEK_MODEL || 'deepseek-chat');

  // 设置系统提示词
  agent.setSystemPrompt(
    `你是一个有用的AI助手，可以通过调用各种工具来帮助用户。
你可以使用的工具包括：
- getWeather: 获取天气信息
- calculate: 计算数学表达式
- getCurrentTime: 获取当前时间
- searchWeb: 搜索网络信息
- sendEmail: 发送电子邮件

请根据用户的需求，智能地选择和使用合适的工具来完成任务。
使用工具后，请用自然语言向用户解释结果。`
  );

  // 示例对话
  console.log('🤖 智能体已启动\n');
  console.log('='.repeat(50));

  try {
    // 示例1: 查询天气
    console.log('\n📝 用户: 北京今天天气怎么样？');
    const response1 = await agent.chat('北京今天天气怎么样？');
    console.log(`\n🤖 助手: ${response1}`);

    console.log('\n' + '='.repeat(50));

    // 示例2: 数学计算
    console.log('\n📝 用户: 帮我计算 (100 + 50) * 2 - 30');
    const response2 = await agent.chat('帮我计算 (100 + 50) * 2 - 30');
    console.log(`\n🤖 助手: ${response2}`);

    console.log('\n' + '='.repeat(50));

    // 示例3: 获取时间
    console.log('\n📝 用户: 现在几点了？');
    const response3 = await agent.chat('现在几点了？');
    console.log(`\n🤖 助手: ${response3}`);

  } catch (error) {
    console.error('❌ 发生错误:', error.message);
  }
}

// 如果直接运行此文件，执行主函数
import { fileURLToPath } from 'url';

// 检查是否是直接运行此文件
if (import.meta.url === `file://${process.argv[1]}` || 
    (process.argv[1] && process.argv[1].endsWith('index.js'))) {
  main().catch(console.error);
}

// 导出智能体类
export default FunctionCallAgent;

