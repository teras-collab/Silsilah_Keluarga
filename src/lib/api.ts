import axios from 'axios';
import type { FamilyMember, FamilyConnection } from '@/types/database';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      // Token expired or invalid
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location.href = '/auth';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (email: string, password: string, full_name: string) => {
    const { data } = await api.post('/auth/register', { email, password, full_name });
    return data;
  },
  
  login: async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },
  
  getCurrentUser: async () => {
    const { data } = await api.get('/auth/me');
    return data;
  },
};

// Family Lists API
export const familyListsAPI = {
  getAll: async () => {
    const { data } = await api.get('/family-lists');
    return data;
  },
  
  create: async (name: string) => {
    const { data } = await api.post('/family-lists', { name });
    return data;
  },
  update: async (id: string, name: string) => {
    const { data } = await api.put(`/family-lists/${id}`, { name });
    return data;
  },
  
  getMembers: async (listId: string) => {
    const { data } = await api.get(`/family-lists/${listId}/members`);
    return data;
  },
  
  delete: async (listId: string) => {
    const { data } = await api.delete(`/family-lists/${listId}`);
    return data;
  },
};

// Members API
type MemberCreatePayload = Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>;
type MemberUpdatePayload = Partial<MemberCreatePayload>;

export const membersAPI = {
  getAll: async (familyListId?: string) => {
    const params = familyListId ? { family_list_id: familyListId } : {};
    const { data } = await api.get('/members', { params });
    return data;
  },
  
  create: async (memberData: MemberCreatePayload) => {
    const { data } = await api.post('/members', memberData);
    return data;
  },
  
  update: async (id: string, memberData: MemberUpdatePayload) => {
    const { data } = await api.put(`/members/${id}`, memberData);
    return data;
  },
  
  delete: async (id: string) => {
    const { data } = await api.delete(`/members/${id}`);
    return data;
  },
};

// Relationships API
export const relationshipsAPI = {
  getAll: async () => {
    const { data } = await api.get('/relationships');
    return data;
  },
  create: async (payload: { type: string; label: string }) => {
    const { data } = await api.post('/relationships', payload);
    return data;
  },
  update: async (id: string, payload: { type: string; label: string }) => {
    const { data } = await api.put(`/relationships/${id}`, payload);
    return data;
  },
  delete: async (id: string) => {
    const { data } = await api.delete(`/relationships/${id}`);
    return data;
  },
};

// Connections API
type ConnectionCreatePayload = Omit<FamilyConnection, 'id' | 'created_at' | 'updated_at'>;

export const connectionsAPI = {
  getAll: async (familyListId: string) => {
    const { data } = await api.get(`/connections?family_list_id=${familyListId}`);
    return data;
  },
  
  create: async (connectionData: ConnectionCreatePayload) => {
    const { data } = await api.post('/connections', connectionData);
    return data;
  },
  
  delete: async (id: string) => {
    const { data } = await api.delete(`/connections/${id}`);
    return data;
  },
};

export default api;
