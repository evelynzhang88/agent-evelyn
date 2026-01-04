/**
 * 和风天气 API 客户端
 * 提供天气查询和预警功能
 * 
 * API 调用格式：
 * curl --compressed \
 * -H "X-QW-Api-Key: YOUR_API_KEY" \
 * 'https://YOUR_API_HOST/v7/weather/now?location=LOCATION_ID'
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const QWEATHER_API_KEY = process.env.QWEATHER_API_KEY;
// Base URL 配置说明：
// - 如果使用自定义 API Host（如 https://nt7bygqdjf.re.qweatherapi.com），Base URL 应该包含 /v7
// - 如果使用默认 devapi.qweather.com，Base URL 不包含 /v7
// 示例：
//   - 自定义: https://nt7bygqdjf.re.qweatherapi.com/v7
//   - 默认: https://devapi.qweather.com
const QWEATHER_BASE_URL = process.env.QWEATHER_BASE_URL || 'https://devapi.qweather.com';

// 判断 Base URL 是否已包含 /v7
const BASE_URL_HAS_V7 = QWEATHER_BASE_URL.includes('/v7');

// 验证配置
if (!QWEATHER_API_KEY) {
  console.error('⚠️  警告: 未设置 QWEATHER_API_KEY 环境变量');
  console.error('请在 .env 文件中设置 QWEATHER_API_KEY');
}

/**
 * 创建 axios 请求配置，包含 API Key Header
 * 和风天气 API 默认使用 Gzip 压缩，axios 会自动解压缩
 */
function createRequestConfig() {
  return {
    headers: {
      'X-QW-Api-Key': QWEATHER_API_KEY,
      'Accept-Encoding': 'gzip, deflate', // 明确支持 Gzip 压缩
      'Accept': 'application/json',
    },
    timeout: 10000, // 10秒超时
    decompress: true, // 确保自动解压缩（axios 默认就是 true）
    // axios 默认 responseType 就是 'json'，所以不需要显式设置
  };
}

/**
 * 获取城市位置信息（LocationID）
 * @param {string} location - 城市名称或坐标
 * @returns {Promise<object>} 位置信息，包含 id (LocationID)
 */
async function getLocation(location) {
  if (!QWEATHER_API_KEY) {
    throw new Error('未设置 QWEATHER_API_KEY 环境变量');
  }

  if (!QWEATHER_BASE_URL) {
    throw new Error('未设置 QWEATHER_BASE_URL 环境变量');
  }

  try {
    // 和风天气 GeoAPI 城市查询端点
    // 注意：城市查询使用 GeoAPI，端点路径是 /geo/v2/city/lookup
    // 如果 Base URL 已包含 /v7，需要替换为 /geo/v2
    let cityLookupPath;
    if (BASE_URL_HAS_V7) {
      // 如果 Base URL 是 https://xxx.re.qweatherapi.com/v7
      // 需要替换为 https://xxx.re.qweatherapi.com/geo/v2
      const baseWithoutV7 = QWEATHER_BASE_URL.replace('/v7', '');
      cityLookupPath = `${baseWithoutV7}/geo/v2/city/lookup`;
    } else {
      // 如果 Base URL 是 https://devapi.qweather.com
      cityLookupPath = `${QWEATHER_BASE_URL}/geo/v2/city/lookup`;
    }
    
    // 验证 URL 格式
    try {
      new URL(cityLookupPath);
    } catch (urlError) {
      throw new Error(`无效的 API URL: ${cityLookupPath}`);
    }
    
    // 使用 Header 传递 API Key，而不是 query parameter
    const response = await axios.get(cityLookupPath, {
      ...createRequestConfig(),
      params: {
        location: location,
        number: 1
      },
    });

    if (response.data.code === '200' && response.data.location && response.data.location.length > 0) {
      return response.data.location[0];
    }
    
    // 如果返回错误码，提供更详细的错误信息
    if (response.data.code && response.data.code !== '200') {
      throw new Error(`API 返回错误: ${response.data.code} - ${response.data.refer?.sources || response.data.refer || '未知错误'}`);
    }
    
    throw new Error('未找到该城市');
  } catch (error) {
    // 如果是 axios 错误，提供更详细的信息
    if (error.response) {
      throw new Error(`获取位置信息失败: HTTP ${error.response.status} - ${error.response.data?.msg || error.message}`);
    } else if (error.request) {
      throw new Error(`获取位置信息失败: 网络请求失败 - ${error.message}`);
    } else {
      throw new Error(`获取位置信息失败: ${error.message}`);
    }
  }
}

/**
 * 获取实时天气
 * @param {string} location - 城市名称或坐标（如果是地区码则直接使用）
 * @returns {Promise<object>} 实时天气信息
 */
export async function getCurrentWeather(location) {
  if (!QWEATHER_API_KEY) {
    throw new Error('未设置 QWEATHER_API_KEY 环境变量');
  }

  try {
    // 判断 location 是否是地区码（纯数字）
    let locationId = location;
    let locationName = location;
    
    // 如果不是纯数字，则先通过城市名称获取 LocationID
    if (!/^\d+$/.test(location)) {
      const locationInfo = await getLocation(location);
      locationId = locationInfo.id;
      locationName = locationInfo.name;
    }

    // 获取实时天气，使用 Header 传递 API Key
    // 如果 Base URL 已包含 /v7，则直接使用 /weather/now
    // 否则使用 /v7/weather/now
    const weatherNowPath = BASE_URL_HAS_V7 ? '/weather/now' : '/v7/weather/now';
    const response = await axios.get(`${QWEATHER_BASE_URL}${weatherNowPath}`, {
      ...createRequestConfig(),
      params: {
        location: locationId
      }
    });

    if (response.data.code === '200') {
      return {
        location: locationName,
        locationId: locationId,
        updateTime: response.data.updateTime,
        now: response.data.now,
        success: true
      };
    }
    throw new Error(`获取天气失败: ${response.data.code} - ${response.data.refer?.sources || '未知错误'}`);
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 获取天气预报（7天）
 * @param {string} location - 城市名称或坐标（如果是地区码则直接使用）
 * @returns {Promise<object>} 天气预报信息
 */
export async function getWeatherForecast(location) {
  if (!QWEATHER_API_KEY) {
    throw new Error('未设置 QWEATHER_API_KEY 环境变量');
  }

  try {
    // 判断 location 是否是地区码（纯数字）
    let locationId = location;
    let locationName = location;
    
    // 如果不是纯数字，则先通过城市名称获取 LocationID
    if (!/^\d+$/.test(location)) {
      const locationInfo = await getLocation(location);
      locationId = locationInfo.id;
      locationName = locationInfo.name;
    }

    // 获取7天天气预报，使用 Header 传递 API Key
    // 如果 Base URL 已包含 /v7，则直接使用 /weather/7d
    // 否则使用 /v7/weather/7d
    const weather7dPath = BASE_URL_HAS_V7 ? '/weather/7d' : '/v7/weather/7d';
    const response = await axios.get(`${QWEATHER_BASE_URL}${weather7dPath}`, {
      ...createRequestConfig(),
      params: {
        location: locationId
      }
    });

    if (response.data.code === '200') {
      return {
        location: locationName,
        locationId: locationId,
        updateTime: response.data.updateTime,
        daily: response.data.daily,
        success: true
      };
    }
    throw new Error(`获取天气预报失败: ${response.data.code} - ${response.data.refer?.sources || '未知错误'}`);
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * 获取天气预警
 * @param {string} location - 城市名称或坐标（如果是地区码则直接使用）
 * @returns {Promise<object>} 天气预警信息
 */
export async function getWeatherAlerts(location) {
  if (!QWEATHER_API_KEY) {
    throw new Error('未设置 QWEATHER_API_KEY 环境变量');
  }

  try {
    // 判断 location 是否是地区码（纯数字）
    let locationId = location;
    let locationName = location;
    
    // 如果不是纯数字，则先通过城市名称获取 LocationID
    if (!/^\d+$/.test(location)) {
      const locationInfo = await getLocation(location);
      locationId = locationInfo.id;
      locationName = locationInfo.name;
    }

    // 获取天气预警，使用 Header 传递 API Key
    // 如果 Base URL 已包含 /v7，则直接使用 /warning/now
    // 否则使用 /v7/warning/now
    const warningNowPath = BASE_URL_HAS_V7 ? '/warning/now' : '/v7/warning/now';
    const response = await axios.get(`${QWEATHER_BASE_URL}${warningNowPath}`, {
      ...createRequestConfig(),
      params: {
        location: locationId
      }
    });

    if (response.data.code === '200') {
      return {
        location: locationName,
        locationId: locationId,
        updateTime: response.data.updateTime,
        warning: response.data.warning || [],
        success: true
      };
    }
    throw new Error(`获取天气预警失败: ${response.data.code} - ${response.data.refer?.sources || '未知错误'}`);
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

