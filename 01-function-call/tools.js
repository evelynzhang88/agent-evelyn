/**
 * 工具定义文件
 * 定义智能体可以调用的各种工具函数
 */

/**
 * 获取天气信息
 * @param {string} location - 城市名称
 * @param {string} unit - 温度单位 (celsius 或 fahrenheit)
 * @returns {Promise<object>} 天气信息
 */
export async function getWeather(location, unit = 'celsius') {
  // 模拟天气API调用
  const weatherData = {
    location,
    temperature: Math.floor(Math.random() * 30) + 10,
    unit,
    condition: ['晴天', '多云', '小雨', '阴天'][Math.floor(Math.random() * 4)],
    humidity: Math.floor(Math.random() * 40) + 40,
  };
  
  // 模拟API延迟
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return weatherData;
}

/**
 * 计算数学表达式
 * @param {string} expression - 数学表达式
 * @returns {object} 计算结果
 */
export function calculate(expression) {
  try {
    // 安全地计算数学表达式
    const result = Function(`"use strict"; return (${expression})`)();
    return {
      expression,
      result,
      success: true
    };
  } catch (error) {
    return {
      expression,
      error: error.message,
      success: false
    };
  }
}

/**
 * 获取当前时间
 * @param {string} timezone - 时区（可选）
 * @returns {object} 时间信息
 */
export function getCurrentTime(timezone = 'Asia/Shanghai') {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat('zh-CN', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  
  return {
    time: formatter.format(now),
    timestamp: now.getTime(),
    timezone
  };
}

/**
 * 搜索网络信息（模拟）
 * @param {string} query - 搜索关键词
 * @returns {Promise<object>} 搜索结果
 */
export async function searchWeb(query) {
  // 模拟网络搜索
  await new Promise(resolve => setTimeout(resolve, 800));
  
  return {
    query,
    results: [
      {
        title: `关于"${query}"的搜索结果1`,
        url: `https://example.com/result1`,
        snippet: `这是关于${query}的相关信息...`
      },
      {
        title: `关于"${query}"的搜索结果2`,
        url: `https://example.com/result2`,
        snippet: `更多关于${query}的内容...`
      }
    ],
    total: 2
  };
}

/**
 * 发送邮件（模拟）
 * @param {string} to - 收件人邮箱
 * @param {string} subject - 邮件主题
 * @param {string} body - 邮件内容
 * @returns {Promise<object>} 发送结果
 */
export async function sendEmail(to, subject, body) {
  // 模拟发送邮件
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  return {
    success: true,
    message: '邮件发送成功',
    to,
    subject,
    sentAt: new Date().toISOString()
  };
}

/**
 * 工具函数映射表
 * 用于将函数名映射到实际函数
 */
export const tools = {
  getWeather,
  calculate,
  getCurrentTime,
  searchWeb,
  sendEmail
};

/**
 * OpenAI格式的工具定义
 * 用于传递给OpenAI API
 */
export const toolDefinitions = [
  {
    type: 'function',
    function: {
      name: 'getWeather',
      description: '获取指定城市的天气信息',
      parameters: {
        type: 'object',
        properties: {
          location: {
            type: 'string',
            description: '城市名称，例如：北京、上海、New York'
          },
          unit: {
            type: 'string',
            enum: ['celsius', 'fahrenheit'],
            description: '温度单位，默认为celsius（摄氏度）'
          }
        },
        required: ['location']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculate',
      description: '计算数学表达式的结果',
      parameters: {
        type: 'object',
        properties: {
          expression: {
            type: 'string',
            description: '要计算的数学表达式，例如：2+2, 10*5, (100-50)/2'
          }
        },
        required: ['expression']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'getCurrentTime',
      description: '获取当前时间',
      parameters: {
        type: 'object',
        properties: {
          timezone: {
            type: 'string',
            description: '时区，例如：Asia/Shanghai, America/New_York, UTC'
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'searchWeb',
      description: '在网络上搜索信息',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: '搜索关键词'
          }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'sendEmail',
      description: '发送电子邮件',
      parameters: {
        type: 'object',
        properties: {
          to: {
            type: 'string',
            description: '收件人邮箱地址'
          },
          subject: {
            type: 'string',
            description: '邮件主题'
          },
          body: {
            type: 'string',
            description: '邮件正文内容'
          }
        },
        required: ['to', 'subject', 'body']
      }
    }
  }
];

