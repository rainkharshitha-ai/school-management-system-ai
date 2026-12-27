import axios from 'axios';

export const API_URL = 'https://localhost:7137';

const api = axios.create({ baseURL: `${API_URL}/api` });

// Send the login token with every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// If the token has expired, go back to the login page
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const url: string = error.config?.url ?? '';
        if (error.response?.status === 401 && !url.includes('/Auth/login')) {
            localStorage.clear();
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;