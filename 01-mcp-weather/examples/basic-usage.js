/**
 * 基本使用示例
 * 演示如何使用天气查询 Agent
 */

import WeatherAgent from '../agent/index.js';
import dotenv from 'dotenv';

// 加载环境变量
dotenv.config();

async function main() {
  // 检查 API 密钥
  if (!process.env.DEEPSEEK_API_KEY) {
    console.error('❌ 错误: 未设置 DEEPSEEK_API_KEY 环境变量');
    process.exit(1);
  }

  if (!process.env.QWEATHER_API_KEY) {
    console.error('❌ 错误: 未设置 QWEATHER_API_KEY 环境变量');
    process.exit(1);
  }

  const agent = new WeatherAgent();

  try {
    // 初始化 Agent
    console.log('🚀 正在初始化天气查询 Agent...\n');
    await agent.initialize();
    console.log('✅ Agent 初始化完成\n');
    console.log('='.repeat(60));

    // 示例 1: 查询实时天气
    console.log('\n📝 用户: 北京今天天气怎么样？');
    console.log('\n🤖 Agent:');
    const response1 = await agent.query('北京今天天气怎么样？');
    console.log(response1);
    console.log('\n' + '='.repeat(60));

    // 示例 2: 查询天气预报
    console.log('\n📝 用户: 上海未来7天的天气预报是什么？');
    console.log('\n🤖 Agent:');
    const response2 = await agent.query('上海未来7天的天气预报是什么？');
    console.log(response2);
    console.log('\n' + '='.repeat(60));

    // 示例 3: 查询天气预警
    console.log('\n📝 用户: 深圳有天气预警吗？');
    console.log('\n🤖 Agent:');
    const response3 = await agent.query('深圳有天气预警吗？');
    console.log(response3);
    console.log('\n' + '='.repeat(60));

    // 关闭 Agent
    await agent.close();
    console.log('\n✅ Agent 已关闭');
  } catch (error) {
    console.error('❌ 发生错误:', error);
    await agent.close();
    process.exit(1);
  }
}

main().catch(console.error);

