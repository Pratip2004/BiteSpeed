import axios from 'axios';
import { IdentifyRequest, IdentifyResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || '';
console.log('Using API URL:', BASE_URL);
export const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

export async function identifyContact(data: IdentifyRequest): Promise<IdentifyResponse> {
  const response = await api.post<IdentifyResponse>('/identify', data);
  return response.data;
}

export async function checkHealth(): Promise<boolean> {
  try {
    await api.get('/health');
    return true;
  } catch {
    return false;
  }
}
