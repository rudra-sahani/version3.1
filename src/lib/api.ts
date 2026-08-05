export const API_BASE_URL = (((import.meta as any).env?.VITE_API_BASE_URL as string) || '').replace(/\/+$/, '');

/**
 * Builds the full API URL given a path.
 * If path is relative like '/api/v1/auth/login', it prepends API_BASE_URL if set.
 * If path is already a full URL (http/https), returns as is.
 */
export function getApiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${cleanPath}` : cleanPath;
}

/**
 * Centralized API fetch helper that attaches Auth token, sets JSON headers,
 * handles non-JSON / HTML responses gracefully, and parses error messages properly.
 */
export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = getApiUrl(path);
  
  const token = typeof window !== 'undefined' ? localStorage.getItem('verireview_token') : null;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {})
  };

  // Automatically attach JSON Content-Type if body is present and not FormData
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // Automatically attach Bearer token if available and not already set
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const fetchOptions: RequestInit = {
    ...options,
    headers
  };

  try {
    const res = await fetch(url, fetchOptions);

    const contentType = res.headers.get('content-type') || '';
    let responseData: any = null;

    if (contentType.includes('application/json')) {
      responseData = await res.json();
    } else {
      const text = await res.text();
      if (text.startsWith('<') || text.includes('<!DOCTYPE')) {
        throw new Error(
          `Server returned non-JSON response (${res.status} ${res.statusText}). Check API URL configuration.`
        );
      }
      try {
        responseData = JSON.parse(text);
      } catch {
        responseData = { message: text };
      }
    }

    if (!res.ok) {
      const errMsg =
        responseData?.error?.message ||
        responseData?.message ||
        `HTTP Error ${res.status}: ${res.statusText}`;
      const errorObj = new Error(errMsg);
      (errorObj as any).status = res.status;
      (errorObj as any).data = responseData;
      throw errorObj;
    }

    return responseData as T;
  } catch (err: any) {
    if (err.name === 'SyntaxError' && err.message.includes('JSON')) {
      throw new Error('Received invalid response from server. Please verify backend service availability.');
    }
    throw err;
  }
}

/**
 * Convenience methods for HTTP operations
 */
export const apiClient = {
  get: <T = any>(path: string, options?: RequestInit) =>
    apiFetch<T>(path, { ...options, method: 'GET' }),

  post: <T = any>(path: string, body?: any, options?: RequestInit) =>
    apiFetch<T>(path, {
      ...options,
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body)
    }),

  put: <T = any>(path: string, body?: any, options?: RequestInit) =>
    apiFetch<T>(path, {
      ...options,
      method: 'PUT',
      body: body instanceof FormData ? body : JSON.stringify(body)
    }),

  patch: <T = any>(path: string, body?: any, options?: RequestInit) =>
    apiFetch<T>(path, {
      ...options,
      method: 'PATCH',
      body: body instanceof FormData ? body : JSON.stringify(body)
    }),

  delete: <T = any>(path: string, body?: any, options?: RequestInit) =>
    apiFetch<T>(path, { ...options, method: 'DELETE' })
};
