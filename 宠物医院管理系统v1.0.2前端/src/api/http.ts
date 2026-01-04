import axios from 'axios';

const http = axios.create({
  timeout: 10000,
  withCredentials: true, // Important for Shiro session cookies
  headers: {
    // 指定 UTF-8，避免中文参数在后端被按 ISO-8859-1 解码成 "??"
    'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8'
  }
});

// Request interceptor
http.interceptors.request.use(
  (config) => {
    // Convert object to URLSearchParams for form data
    // Skip if already a string, FormData, or URLSearchParams
    if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
      // If it's already URLSearchParams, convert to string
      if (config.data instanceof URLSearchParams) {
        config.data = config.data.toString();
      } else {
        // Convert object to URLSearchParams
        const params = new URLSearchParams();
        for (const key in config.data) {
          if (config.data[key] !== undefined && config.data[key] !== null) {
            // Handle arrays by appending multiple values with the same key
            if (Array.isArray(config.data[key])) {
              config.data[key].forEach((value: any) => {
                params.append(key, String(value));
              });
            } else {
              params.append(key, String(config.data[key]));
            }
          }
        }
        config.data = params.toString();
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
http.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API请求错误:', error);
    // Handle 401/403 - redirect to login
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default http;
