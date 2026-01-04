/**
 * 测试配置文件
 * 用于验证环境变量和 API 配置是否正确
 */

import dotenv from 'dotenv';

dotenv.config();

console.log('🔍 检查环境变量配置...\n');

// 检查 DeepSeek 配置
console.log('📋 DeepSeek 配置:');
console.log(`  DEEPSEEK_API_KEY: ${process.env.DEEPSEEK_API_KEY ? '✅ 已设置' : '❌ 未设置'}`);
console.log(`  DEEPSEEK_MODEL: ${process.env.DEEPSEEK_MODEL || 'deepseek-chat (默认)'}\n`);

// 检查和风天气配置
console.log('📋 和风天气配置:');
console.log(`  QWEATHER_API_KEY: ${process.env.QWEATHER_API_KEY ? '✅ 已设置' : '❌ 未设置'}`);
if (process.env.QWEATHER_API_KEY) {
  const key = process.env.QWEATHER_API_KEY;
  console.log(`  API Key 长度: ${key.length} 字符`);
  console.log(`  API Key 前缀: ${key.substring(0, 4)}...`);
}
console.log(`  QWEATHER_BASE_URL: ${process.env.QWEATHER_BASE_URL || 'https://devapi.qweather.com/v7 (默认)'}\n`);

// 验证 URL
if (process.env.QWEATHER_BASE_URL) {
  try {
    const url = new URL(process.env.QWEATHER_BASE_URL);
    console.log(`  URL 验证: ✅ 有效 (${url.protocol}//${url.host})`);
  } catch (error) {
    console.log(`  URL 验证: ❌ 无效 - ${error.message}`);
  }
}

console.log('\n' + '='.repeat(60));
console.log('💡 提示:');
if (!process.env.QWEATHER_API_KEY) {
  console.log('  ❌ 请设置 QWEATHER_API_KEY 环境变量');
  console.log('     1. 访问 https://dev.qweather.com 注册账号');
  console.log('     2. 创建应用并获取 API Key');
  console.log('     3. 在 .env 文件中设置 QWEATHER_API_KEY=your_api_key');
}
if (!process.env.DEEPSEEK_API_KEY) {
  console.log('  ❌ 请设置 DEEPSEEK_API_KEY 环境变量');
  console.log('     1. 访问 https://platform.deepseek.com 注册账号');
  console.log('     2. 获取 API Key');
  console.log('     3. 在 .env 文件中设置 DEEPSEEK_API_KEY=your_api_key');
}
if (process.env.QWEATHER_API_KEY && process.env.DEEPSEEK_API_KEY) {
  console.log('  ✅ 所有必需的配置都已设置！');
  console.log('     可以运行 npm run client 测试工具调用');
  console.log('     或运行 npm run agent 启动交互式 Agent');
}
console.log('='.repeat(60));

