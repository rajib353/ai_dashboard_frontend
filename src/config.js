//export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://helpful-nurturing-production-cbf1adea.up.railway.app/';
export const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '');
