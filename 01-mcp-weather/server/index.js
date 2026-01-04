#!/usr/bin/env node

/**
 * MCP 天气服务器
 * 提供天气查询和预警功能的 MCP 服务器
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import {
  getCurrentWeather,
  getWeatherForecast,
  getWeatherAlerts,
} from './weather-api.js';

/**
 * 创建 MCP 服务器
 */
const server = new Server(
  {
    name: 'weather-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * 列出可用工具
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_current_weather',
        description: '获取指定城市的实时天气信息，包括温度、天气状况、湿度、风速等',
        inputSchema: {
          type: 'object',
          properties: {
            location: {
              type: 'string',
              description: '城市名称，例如：北京、上海、New York，或经纬度坐标（格式：经度,纬度）',
            },
          },
          required: ['location'],
        },
      },
      {
        name: 'get_weather_forecast',
        description: '获取指定城市的7天天气预报，包括每天的最高温度、最低温度、天气状况等',
        inputSchema: {
          type: 'object',
          properties: {
            location: {
              type: 'string',
              description: '城市名称，例如：北京、上海、New York，或经纬度坐标（格式：经度,纬度）',
            },
          },
          required: ['location'],
        },
      },
      {
        name: 'get_weather_alerts',
        description: '获取指定城市的天气预警信息，包括预警类型、级别、发布时间等',
        inputSchema: {
          type: 'object',
          properties: {
            location: {
              type: 'string',
              description: '城市名称，例如：北京、上海、New York，或经纬度坐标（格式：经度,纬度）',
            },
          },
          required: ['location'],
        },
      },
    ],
  };
});

/**
 * 处理工具调用
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_current_weather': {
        const { location } = args;
        const result = await getCurrentWeather(location);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'get_weather_forecast': {
        const { location } = args;
        const result = await getWeatherForecast(location);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      case 'get_weather_alerts': {
        const { location } = args;
        const result = await getWeatherAlerts(location);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`未知工具: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              error: error.message,
              success: false,
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

/**
 * 启动服务器
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP 天气服务器已启动');
}

main().catch((error) => {
  console.error('服务器启动失败:', error);
  process.exit(1);
});

