// Analytics 工具类
// 用于处理用户行为数据分析和记录

export interface AnalyticsEvent {
  timestamp: number;
  event_type: string;
  user_id?: string;
  session_id?: string;
  ip_address?: string;
  user_agent?: string;
  country?: string;
  region?: string;
  city?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  [key: string]: any; // 允许其他自定义字段
}

export interface FormSubmissionEvent extends AnalyticsEvent {
  event_type: 'form_submission';
  form_data: {
    name: string;
    phone: string;
    current_phone: string;
    preferred_model: string;
    budget: string;
    purchase_time: string;
    features: string[];
    additional_info?: string;
  };
  submission_duration?: number; // 表单填写耗时（毫秒）
  error_count?: number; // 表单验证错误次数
}

export interface PageViewEvent extends AnalyticsEvent {
  event_type: 'page_view';
  page_url: string;
  referrer?: string;
  load_time?: number; // 页面加载时间
}

export interface ErrorEvent extends AnalyticsEvent {
  event_type: 'error';
  error_type: string;
  error_message: string;
  error_stack?: string;
  page_url?: string;
}

export class Analytics {
  private analytics: AnalyticsEngineDataset;

  constructor(analytics: AnalyticsEngineDataset) {
    this.analytics = analytics;
  }

  // 记录表单提交事件
  async recordFormSubmission(
    formData: any,
    metadata: {
      ip?: string;
      userAgent?: string;
      telegramUser?: any;
      submissionDuration?: number;
      errorCount?: number;
    }
  ): Promise<void> {
    const event: FormSubmissionEvent = {
      timestamp: Date.now(),
      event_type: 'form_submission',
      user_id: metadata.telegramUser?.id?.toString(),
      ip_address: metadata.ip,
      user_agent: metadata.userAgent,
      submission_duration: metadata.submissionDuration,
      error_count: metadata.errorCount,
      form_data: {
        name: formData.name,
        phone: formData.phone,
        current_phone: formData.currentPhone,
        preferred_model: formData.preferredModel,
        budget: formData.budget,
        purchase_time: formData.purchaseTime,
        features: formData.features,
        additional_info: formData.additionalInfo
      }
    };

    await this.analytics.writeDataPoint({
      blobs: [
        event.event_type,
        event.user_id || 'anonymous',
        event.ip_address || 'unknown',
        event.form_data.preferred_model,
        event.form_data.budget,
        event.form_data.purchase_time,
        event.form_data.features.join(','),
        event.user_agent || 'unknown'
      ],
      doubles: [
        event.timestamp,
        event.submission_duration || 0,
        event.error_count || 0
      ],
      indexes: ['event_type']
    });
  }

  // 记录页面访问事件
  async recordPageView(
    pageUrl: string,
    metadata: {
      ip?: string;
      userAgent?: string;
      referrer?: string;
      loadTime?: number;
      telegramUser?: any;
    }
  ): Promise<void> {
    const event: PageViewEvent = {
      timestamp: Date.now(),
      event_type: 'page_view',
      user_id: metadata.telegramUser?.id?.toString(),
      ip_address: metadata.ip,
      user_agent: metadata.userAgent,
      page_url: pageUrl,
      referrer: metadata.referrer,
      load_time: metadata.loadTime
    };

    await this.analytics.writeDataPoint({
      blobs: [
        event.event_type,
        event.user_id || 'anonymous',
        event.ip_address || 'unknown',
        event.page_url,
        event.referrer || 'direct',
        event.user_agent || 'unknown'
      ],
      doubles: [
        event.timestamp,
        event.load_time || 0
      ],
      indexes: ['event_type']
    });
  }

  // 记录错误事件
  async recordError(
    error: Error,
    metadata: {
      ip?: string;
      userAgent?: string;
      pageUrl?: string;
      telegramUser?: any;
    }
  ): Promise<void> {
    const event: ErrorEvent = {
      timestamp: Date.now(),
      event_type: 'error',
      user_id: metadata.telegramUser?.id?.toString(),
      ip_address: metadata.ip,
      user_agent: metadata.userAgent,
      page_url: metadata.pageUrl,
      error_type: error.name,
      error_message: error.message,
      error_stack: error.stack
    };

    await this.analytics.writeDataPoint({
      blobs: [
        event.event_type,
        event.user_id || 'anonymous',
        event.ip_address || 'unknown',
        event.error_type,
        event.error_message,
        event.page_url || 'unknown',
        event.user_agent || 'unknown'
      ],
      doubles: [
        event.timestamp
      ],
      indexes: ['event_type']
    });
  }

  // 记录用户交互事件
  async recordUserInteraction(
    interactionType: string,
    metadata: {
      ip?: string;
      userAgent?: string;
      telegramUser?: any;
      interactionData?: any;
    }
  ): Promise<void> {
    const event: AnalyticsEvent = {
      timestamp: Date.now(),
      event_type: 'user_interaction',
      user_id: metadata.telegramUser?.id?.toString(),
      ip_address: metadata.ip,
      user_agent: metadata.userAgent,
      interaction_type: interactionType,
      ...metadata.interactionData
    };

    await this.analytics.writeDataPoint({
      blobs: [
        event.event_type,
        event.user_id || 'anonymous',
        event.ip_address || 'unknown',
        interactionType,
        event.user_agent || 'unknown'
      ],
      doubles: [
        event.timestamp
      ],
      indexes: ['event_type']
    });
  }
}

// 地理位置解析工具
export async function getGeoLocation(ip: string): Promise<{
  country?: string;
  region?: string;
  city?: string;
}> {
  try {
    // 使用 Cloudflare 的地理位置信息
    // 在实际部署中，你可以使用第三方服务如 MaxMind 或 ipapi.co
    const response = await fetch(`https://ipapi.co/${ip}/json/`);
    if (response.ok) {
      const data = await response.json();
      return {
        country: data.country_name,
        region: data.region,
        city: data.city
      };
    }
  } catch (error) {
    console.error('获取地理位置信息失败:', error);
  }
  
  return {};
}

// 设备信息解析工具
export function parseUserAgent(userAgent: string): {
  deviceType: string;
  browser: string;
  os: string;
} {
  const ua = userAgent.toLowerCase();
  
  // 设备类型检测
  let deviceType = 'desktop';
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    deviceType = 'mobile';
  } else if (ua.includes('tablet') || ua.includes('ipad')) {
    deviceType = 'tablet';
  }
  
  // 浏览器检测
  let browser = 'unknown';
  if (ua.includes('chrome')) browser = 'chrome';
  else if (ua.includes('firefox')) browser = 'firefox';
  else if (ua.includes('safari')) browser = 'safari';
  else if (ua.includes('edge')) browser = 'edge';
  else if (ua.includes('opera')) browser = 'opera';
  
  // 操作系统检测
  let os = 'unknown';
  if (ua.includes('windows')) os = 'windows';
  else if (ua.includes('mac')) os = 'macos';
  else if (ua.includes('linux')) os = 'linux';
  else if (ua.includes('android')) os = 'android';
  else if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) os = 'ios';
  
  return { deviceType, browser, os };
}
