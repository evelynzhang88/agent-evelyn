/**
 * MCP 客户端
 * 连接 MCP 服务器，发送工具调用请求，处理返回结果
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * MCP 客户端类
 */
export class MCPWeatherClient {
  constructor() {
    this.client = null;
    this.transport = null;
  }

  /**
   * 连接到 MCP 服务器
   */
  async connect() {
    // 获取服务器路径
    const serverPath = join(__dirname, '../server/index.js');

    // 创建传输层（会自动启动服务器进程）
    this.transport = new StdioClientTransport({
      command: 'node',
      args: [serverPath],
      env: process.env,
    });

    // 创建客户端
    this.client = new Client(
      {
        name: 'weather-mcp-client',
        version: '1.0.0',
      },
      {
        capabilities: {},
      }
    );

    // 连接到服务器
    await this.client.connect(this.transport);
    console.log('✅ 已连接到 MCP 服务器');
  }

  /**
   * 列出可用工具
   */
  async listTools() {
    if (!this.client) {
      throw new Error('客户端未连接，请先调用 connect()');
    }

    const response = await this.client.listTools();
    return response.tools;
  }

  /**
   * 调用工具
   * @param {string} toolName - 工具名称
   * @param {object} args - 工具参数
   * @returns {Promise<any>} 工具执行结果
   */
  async callTool(toolName, args) {
    if (!this.client) {
      throw new Error('客户端未连接，请先调用 connect()');
    }

    const response = await this.client.callTool({
      name: toolName,
      arguments: args,
    });

    // 解析返回内容
    if (response.content && response.content.length > 0) {
      const content = response.content[0];
      if (content.type === 'text') {
        try {
          return JSON.parse(content.text);
        } catch (e) {
          return content.text;
        }
      }
    }

    return response;
  }

  /**
   * 断开连接
   */
  async disconnect() {
    if (this.client) {
      await this.client.close();
      this.client = null;
      this.transport = null;
      console.log('✅ 已断开 MCP 服务器连接');
    }
  }
}

/**
 * 主函数 - 测试客户端
 */
async function main() {
  const client = new MCPWeatherClient();

  try {
    // 连接服务器
    await client.connect();

    // 列出可用工具
    console.log('\n📋 可用工具:');
    const tools = await client.listTools();
    tools.forEach((tool) => {
      console.log(`  - ${tool.name}: ${tool.description}`);
    });

    // 测试调用工具
    console.log('\n🔧 测试工具调用:');
    console.log('\n1. 获取北京实时天气:');
    const weather = await client.callTool('get_current_weather', {
      location: '北京',
    });
    console.log(JSON.stringify(weather, null, 2));

    console.log('\n2. 获取北京天气预报:');
    const forecast = await client.callTool('get_weather_forecast', {
      location: '北京',
    });
    console.log(JSON.stringify(forecast, null, 2));

    console.log('\n3. 获取北京天气预警:');
    const alerts = await client.callTool('get_weather_alerts', {
      location: '北京',
    });
    console.log(JSON.stringify(alerts, null, 2));

    // 断开连接
    await client.disconnect();
  } catch (error) {
    console.error('❌ 错误:', error);
    await client.disconnect();
    process.exit(1);
  }
}

// 如果直接运行此文件，执行主函数
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export default MCPWeatherClient;

