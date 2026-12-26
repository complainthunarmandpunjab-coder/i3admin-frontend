const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    // Localhost or Local Network Wi-Fi IP (for phone scanning)
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)
    ) {
      return `http://${host}:5430/api/v1`;
    }
    return 'https://adminbackend.i3consultant.com/api/v1';
  }
  return 'https://adminbackend.i3consultant.com/api/v1';
};

const API_BASE_URL = getApiBaseUrl();

const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 12000): Promise<Response> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeoutMs / 1000}s. Backend server might be busy or unreachable.`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
};

const handleUnauthorized = (status: number, endpoint: string) => {
  if (status === 401 && !endpoint.includes('/auth/login') && typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('i3_user');
    localStorage.removeItem('i3_role');
    if (window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }
};

export const apiClient = {
  get: async <T>(endpoint: string): Promise<T | null> => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        }
      });
      if (!response.ok) {
        handleUnauthorized(response.status, endpoint);
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Request failed`);
      }
      const json = await response.json();
      return json.data !== undefined ? (json.data as T) : (json as T);
    } catch (error: any) {
      console.error(`API GET ${endpoint} Error:`, error.message);
      throw error;
    }
  },

  post: async <T>(endpoint: string, body?: any): Promise<T | null> => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body ? JSON.stringify(body) : undefined
      });
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Request failed`);
      }
      const json = await response.json();
      return json.data !== undefined ? (json.data as T) : (json as T);
    } catch (error: any) {
      console.error(`API POST ${endpoint} Error:`, error.message);
      throw error;
    }
  },

  patch: async <T>(endpoint: string, body?: any): Promise<T | null> => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body ? JSON.stringify(body) : undefined
      });
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Request failed`);
      }
      const json = await response.json();
      return json.data !== undefined ? (json.data as T) : (json as T);
    } catch (error: any) {
      console.error(`API PATCH ${endpoint} Error:`, error.message);
      throw error;
    }
  },

  put: async <T>(endpoint: string, body?: any): Promise<T | null> => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body ? JSON.stringify(body) : undefined
      });
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Request failed`);
      }
      const json = await response.json();
      return json.data !== undefined ? (json.data as T) : (json as T);
    } catch (error: any) {
      console.error(`API PUT ${endpoint} Error:`, error.message);
      throw error;
    }
  },

  delete: async <T>(endpoint: string): Promise<T | null> => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` })
        }
      });
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Request failed`);
      }
      const json = await response.json();
      return json.data !== undefined ? (json.data as T) : (json as T);
    } catch (error: any) {
      console.error(`API DELETE ${endpoint} Error:`, error.message);
      throw error;
    }
  },

  uploadFile: async (file: File): Promise<{ url: string; public_id?: string }> => {
    try {
      const token = localStorage.getItem('accessToken');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('image', file);

      const response = await fetchWithTimeout(`${API_BASE_URL}/media/upload`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` })
        },
        body: formData
      }, 30000);
      if (!response.ok) {
        const errJson = await response.json().catch(() => null);
        throw new Error(errJson?.message || `HTTP ${response.status} Upload failed`);
      }
      const json = await response.json();
      const payload = json.data !== undefined ? json.data : json;
      return payload;
    } catch (error: any) {
      console.error('API uploadFile Error:', error.message);
      throw error;
    }
  }
};
