/**
 * 基本使用示例
 * 演示如何使用 FunctionCallAgent
 */

import FunctionCallAgent from '../index.js';
import dotenv from 'dotenv';

dotenv.config();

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
    `你是一个友好的AI助手，擅长使用各种工具来帮助用户解决问题。
请用简洁、友好的语言回复用户，并在使用工具后解释结果。`
  );

  console.log('🤖 智能体已启动\n');
  console.log('输入 "exit" 或 "quit" 退出\n');
  console.log('='.repeat(50));

  // 交互式对话示例
  const readline = await import('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const askQuestion = () => {
    rl.question('\n📝 你: ', async (userInput) => {
      if (userInput.toLowerCase() === 'exit' || userInput.toLowerCase() === 'quit') {
        console.log('\n👋 再见！');
        rl.close();
        return;
      }

      if (!userInput.trim()) {
        askQuestion();
        return;
      }

      try {
        console.log('\n🤔 思考中...');
        const response = await agent.chat(userInput);
        console.log(`\n🤖 助手: ${response}`);
      } catch (error) {
        console.error(`\n❌ 错误: ${error.message}`);
      }

      askQuestion();
    });
  };

  askQuestion();
}

main().catch(console.error);

