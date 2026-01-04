/**
 * 天气查询 Agent
 * 集成 DeepSeek 和 LangChain，通过 MCP 协议调用天气工具
 */

import dotenv from 'dotenv';
import readline from 'readline';
import { ChatOpenAI } from '@langchain/openai';
import { AgentExecutor, createToolCallingAgent } from 'langchain/agents';
import { ChatPromptTemplate, MessagesPlaceholder } from '@langchain/core/prompts';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';
import MCPWeatherClient from '../client/index.js';

// 加载环境变量
dotenv.config();

/**
 * 天气查询 Agent 类
 */
export class WeatherAgent {
  constructor() {
    this.mcpClient = new MCPWeatherClient();
    this.llm = null;
    this.agent = null;
    this.agentExecutor = null;
  }

  /**
   * 初始化 Agent
   */
  async initialize() {
    // 连接 MCP 客户端
    await this.mcpClient.connect();

    // 初始化 LangChain LLM（使用 DeepSeek）
    this.llm = new ChatOpenAI({
      modelName: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      openAIApiKey: process.env.DEEPSEEK_API_KEY,
      configuration: {
        baseURL: 'https://api.deepseek.com',
      },
      temperature: 0.3, // 降低温度，让模型更倾向于调用工具
      maxTokens: 2000,
    });
    
    console.error('[LOG] LLM 初始化完成:', {
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      temperature: 0.3
    });

    // 获取 MCP 工具列表并转换为 LangChain 工具
    console.error('[LOG] 正在获取 MCP 工具列表...');
    const mcpTools = await this.mcpClient.listTools();
    console.error(`[LOG] 获取到 ${mcpTools.length} 个工具:`, mcpTools.map(t => t.name));
    
    const langchainTools = mcpTools.map((tool) => {
      // 将 MCP 工具定义转换为 LangChain DynamicStructuredTool
      const properties = {};

      if (tool.inputSchema && tool.inputSchema.properties) {
        Object.entries(tool.inputSchema.properties).forEach(([key, value]) => {
          const prop = value;
          if (prop && typeof prop === 'object' && 'description' in prop) {
            properties[key] = z.string().describe(
              typeof prop.description === 'string' ? prop.description : ''
            );
          } else {
            properties[key] = z.string();
          }
        });
      }

      // 创建 schema
      // @ts-ignore - properties 在运行时总是有效的对象
      const schema = z.object(properties);

      return new DynamicStructuredTool({
        name: tool.name || 'unknown_tool',
        description: tool.description || '',
        schema,
        func: async (args) => {
          try {
            console.error(`[LOG] 开始调用工具: ${tool.name}`);
            console.error(`[LOG] 工具参数:`, JSON.stringify(args, null, 2));
            
            const result = await this.mcpClient.callTool(tool.name, args);
            
            console.error(`[LOG] 工具 ${tool.name} 返回原始结果:`, JSON.stringify(result, null, 2));
            
            // 如果返回的是错误，抛出异常
            if (result && typeof result === 'object' && result.success === false) {
              const errorMsg = result.error || '工具调用失败';
              console.error(`[工具错误] ${tool.name}: ${errorMsg}`);
              throw new Error(errorMsg);
            }
            
            // 格式化返回结果，让 LLM 更容易理解
            if (result && typeof result === 'object') {
              console.error(`[LOG] 工具 ${tool.name} 返回结果类型:`, {
                hasNow: !!result.now,
                hasDaily: !!result.daily,
                hasWarning: !!result.warning,
                keys: Object.keys(result)
              });
              
              // 如果是天气数据，格式化输出
              if (result.now) {
                // 实时天气
                const formatted = `实时天气信息：
城市：${result.location || '未知'}
更新时间：${result.updateTime || '未知'}
温度：${result.now.temp || '未知'}°C
体感温度：${result.now.feelsLike || '未知'}°C
天气状况：${result.now.text || '未知'}
风向：${result.now.windDir || '未知'}
风力等级：${result.now.windScale || '未知'}级
风速：${result.now.windSpeed || '未知'}km/h
相对湿度：${result.now.humidity || '未知'}%
能见度：${result.now.vis || '未知'}km
气压：${result.now.pressure || '未知'}hPa`;
                console.error(`[LOG] 格式化后的实时天气信息:`, formatted);
                return formatted;
              } else if (result.daily) {
                // 天气预报
                const dailyInfo = result.daily.map((day, index) => {
                  return `第${index + 1}天 (${day.fxDate || '未知日期'})：
  最高温度：${day.tempMax || '未知'}°C
  最低温度：${day.tempMin || '未知'}°C
  白天天气：${day.textDay || '未知'}
  夜间天气：${day.textNight || '未知'}
  风向：${day.windDirDay || '未知'}
  风力等级：${day.windScaleDay || '未知'}级`;
                }).join('\n\n');
                
                const formatted = `天气预报信息：
城市：${result.location || '未知'}
更新时间：${result.updateTime || '未知'}

${dailyInfo}`;
                console.error(`[LOG] 格式化后的天气预报信息:`, formatted);
                return formatted;
              } else if (result.warning) {
                // 天气预警
                if (result.warning.length === 0) {
                  const formatted = `天气预警信息：
城市：${result.location || '未知'}
当前没有天气预警。`;
                  console.error(`[LOG] 格式化后的天气预警信息（无预警）:`, formatted);
                  return formatted;
                } else {
                  const warningInfo = result.warning.map((w, index) => {
                    return `预警${index + 1}：
  类型：${w.type || '未知'}
  级别：${w.level || '未知'}
  标题：${w.title || '未知'}
  内容：${w.text || '未知'}
  发布时间：${w.pubTime || '未知'}`;
                  }).join('\n\n');
                  
                  const formatted = `天气预警信息：
城市：${result.location || '未知'}
更新时间：${result.updateTime || '未知'}

${warningInfo}`;
                  console.error(`[LOG] 格式化后的天气预警信息:`, formatted);
                  return formatted;
                }
              }
            }
            
            // 默认返回 JSON 格式
            const jsonResult = JSON.stringify(result, null, 2);
            console.error(`[LOG] 工具 ${tool.name} 返回 JSON 格式结果:`, jsonResult);
            return jsonResult;
          } catch (error) {
            // 抛出异常，让 Agent 知道工具调用失败
            console.error(`[工具调用异常] ${tool.name}:`, error.message);
            throw new Error(`工具 ${tool.name} 调用失败: ${error.message}`);
          }
        },
      });
    });

    // 创建 Agent 提示词
    // 重要：不要在调用工具时返回文本内容，只调用工具
    const prompt = ChatPromptTemplate.fromMessages([
      [
        'system',
        `你是一个天气查询助手。当用户询问天气时，你必须使用工具获取数据。

可用工具：
${mcpTools.map((t) => `${t.name}: ${t.description}`).join('\n')}

重要规则：
1. 当需要查询天气时，直接调用工具，不要先回复文本
2. 等待工具返回结果后再回答用户
3. 基于工具返回的真实数据回答

示例：
用户："北京天气" -> 直接调用 get_current_weather(location="北京")，不要先回复文本`,
      ],
      ['human', '{input}'],
      new MessagesPlaceholder('agent_scratchpad'),
    ]);

    // 创建 Agent
    console.error(`[LOG] 正在创建 Agent，工具数量: ${langchainTools.length}`);
    console.error(`[LOG] 工具列表:`, langchainTools.map(t => ({
      name: t.name,
      description: t.description?.substring(0, 50) + '...'
    })));
    
    // 确保工具正确绑定到 LLM
    // 对于 DeepSeek，我们需要确保工具格式正确
    console.error(`[LOG] 工具详情检查:`);
    langchainTools.forEach((tool, index) => {
      console.error(`[LOG] 工具 ${index + 1}:`, {
        name: tool.name,
        description: tool.description?.substring(0, 80),
        hasSchema: !!tool.schema,
        schemaType: tool.schema?._def?.typeName || 'unknown'
      });
    });
    
    // 使用 createToolCallingAgent，对 DeepSeek 等非 OpenAI 模型兼容性更好
    this.agent = await createToolCallingAgent({
      llm: this.llm,
      tools: langchainTools,
      prompt,
    });
    
    console.error('[LOG] Agent 创建完成');

    // 创建 Agent 执行器
    // verbose 可以通过环境变量控制，默认在交互模式下为 false
    // 但为了调试，我们可以启用它来查看工具调用过程
    const verbose = process.env.AGENT_VERBOSE === 'true';
    console.error(`[LOG] Agent 执行器配置:`, {
      verbose,
      maxIterations: 10,
      toolsCount: langchainTools.length
    });
    
    this.agentExecutor = new AgentExecutor({
      agent: this.agent,
      tools: langchainTools,
      verbose: verbose, // 可以通过环境变量启用详细日志
      maxIterations: 10, // 增加最大迭代次数，确保能完成工具调用
      returnIntermediateSteps: true, // 改为 true，以便查看中间步骤
    });
    
    console.error('[LOG] Agent 初始化完成');
  }

  /**
   * 查询天气
   * @param {string} query - 用户查询
   * @returns {Promise<string>} Agent 回复
   */
  async query(query) {
    if (!this.agentExecutor) {
      throw new Error('Agent 未初始化，请先调用 initialize()');
    }

    console.error(`[LOG] Agent 开始处理查询: "${query}"`);
    
    try {
      const result = await this.agentExecutor.invoke({
        input: query,
      });

      console.error(`[LOG] Agent 执行完成，返回结果:`, {
        output: result.output,
        intermediateSteps: result.intermediateSteps?.length || 0,
        allKeys: Object.keys(result)
      });
      
      // 如果有中间步骤，输出详细信息
      if (result.intermediateSteps && result.intermediateSteps.length > 0) {
        console.error(`[LOG] 中间步骤详情:`);
        result.intermediateSteps.forEach((step, index) => {
          console.error(`[LOG] 步骤 ${index + 1}:`, {
            action: step.action?.tool,
            actionInput: step.action?.toolInput,
            observation: step.observation?.substring(0, 200) + '...'
          });
        });
      } else {
        console.error(`[LOG] ⚠️  警告: 没有中间步骤，Agent 可能没有调用工具！`);
      }

      return result.output;
    } catch (error) {
      console.error(`[LOG] Agent 执行出错:`, {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      throw error;
    }
  }

  /**
   * 关闭 Agent
   */
  async close() {
    await this.mcpClient.disconnect();
  }
}

/**
 * 创建交互式命令行界面
 * @param {WeatherAgent} agent - Agent 实例
 */
function createInteractiveInterface(agent) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '🌤️  请输入您的问题 (输入 exit/quit/q 退出): ',
  });

  // 显示欢迎信息
  console.log('\n' + '='.repeat(60));
  console.log('🤖 天气查询 Agent 已就绪！');
  console.log('='.repeat(60));
  console.log('\n💡 提示:');
  console.log('  - 可以查询任何城市的天气信息');
  console.log('  - 支持实时天气、天气预报、天气预警查询');
  console.log('  - 输入 exit、quit 或 q 退出程序');
  console.log('  - 如果遇到问题，可以设置 AGENT_VERBOSE=true 查看详细日志');
  console.log('\n' + '-'.repeat(60) + '\n');

  // 显示提示符
  rl.prompt();

  // 处理用户输入
  rl.on('line', async (input) => {
    const query = input.trim();

    // 检查退出命令
    if (query === '' || query.toLowerCase() === 'exit' || 
        query.toLowerCase() === 'quit' || query.toLowerCase() === 'q') {
      console.log('\n👋 再见！');
      rl.close();
      await agent.close();
      process.exit(0);
      return;
    }

    // 处理查询
    try {
      console.log('\n🤔 正在处理您的查询...\n');
      const response = await agent.query(query);
      console.log('\n' + '─'.repeat(60));
      console.log('🤖 Agent 回复:');
      console.log('─'.repeat(60));
      console.log(response);
      console.log('─'.repeat(60) + '\n');
    } catch (error) {
      console.error('\n❌ 发生错误:');
      console.error('错误信息:', error.message);
      if (error.stack) {
        console.error('错误堆栈:', error.stack);
      }
      console.error('\n请重试或输入 exit 退出\n');
    }

    // 继续提示
    rl.prompt();
  });

  // 处理 Ctrl+C
  rl.on('SIGINT', async () => {
    console.log('\n\n👋 再见！');
    rl.close();
    await agent.close();
    process.exit(0);
  });
}

/**
 * 主函数 - 交互式 Agent
 */
async function main() {
  // 检查 API 密钥
  if (!process.env.DEEPSEEK_API_KEY) {
    console.error('❌ 错误: 未设置 DEEPSEEK_API_KEY 环境变量');
    console.log('请在 .env 文件中设置 DEEPSEEK_API_KEY');
    process.exit(1);
  }

  if (!process.env.QWEATHER_API_KEY) {
    console.error('❌ 错误: 未设置 QWEATHER_API_KEY 环境变量');
    console.log('请在 .env 文件中设置 QWEATHER_API_KEY');
    process.exit(1);
  }

  const agent = new WeatherAgent();

  try {
    // 初始化 Agent
    console.log('🚀 正在初始化天气查询 Agent...');
    await agent.initialize();
    console.log('✅ Agent 初始化完成');

    // 创建交互式界面
    createInteractiveInterface(agent);
  } catch (error) {
    console.error('❌ 初始化失败:', error);
    await agent.close();
    process.exit(1);
  }
}

// 如果直接运行此文件，执行主函数
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export default WeatherAgent;

