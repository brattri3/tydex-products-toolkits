export interface ApiRequestOptions {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
}

export class ApiError extends Error {
  public status: number;
  public code?: string;
  public details?: Record<string, any>;

  constructor(message: string, status: number, code?: string, details?: Record<string, any>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest<T>(
  url: string,
  options: Omit<RequestInit, 'body'> & { body?: any },
  apiOptions: ApiRequestOptions = {}
): Promise<T> {
  const { timeout = 60000, retries = 2, retryDelay = 1000 } = apiOptions;
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      const onAbort = () => controller.abort();
      if (options.signal) {
        if (options.signal.aborted) {
          throw new Error('AbortError');
        }
        options.signal.addEventListener('abort', onAbort);
      }
      
      const fullUrl = url.startsWith('/api') && !url.startsWith('/api/v1') 
        ? url.replace('/api', '/api/v1') 
        : url;
        
      const response = await fetch(fullUrl, {
        ...options,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      if (options.signal) {
        options.signal.removeEventListener('abort', onAbort);
      }
      
      if (!response.ok) {
        // Handle parsing error in case API returns invalid JSON
        const errorData = await response.json().catch(async () => {
          const text = await response.text();
          try {
            return JSON.parse(text);
          } catch {
            return { error: text || `HTTP ${response.status}` };
          }
        });
        
        throw new ApiError(
          errorData.error || errorData.detail || `HTTP ${response.status}`,
          response.status,
          errorData.code,
          errorData.details
        );
      }
      
      const result = await response.json().catch(() => {
        throw new Error('Invalid JSON response from server');
      });
      
      return result as T;
    } catch (error: any) {
      lastError = error;
      
      if (error.name === 'AbortError' || error.message === 'AbortError') {
        throw error;
      }
      
      // Do not retry on client errors (4xx) except 429 Too Many Requests
      if (error.status && error.status >= 400 && error.status < 500 && error.status !== 429) {
        throw error;
      }
      
      // Retry for network errors and 5xx
      if (attempt < retries) {
        // Exponential backoff
        await new Promise(resolve => setTimeout(resolve, retryDelay * Math.pow(2, attempt)));
      }
    }
  }
  
  throw lastError;
}
