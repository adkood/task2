import axios from 'axios';
import type { Doubt, CreateDoubtRequest, CreateReplyRequest, ResolveDoubtRequest } from '../types/Doubt';

const API_BASE = 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE,
});

export const doubtService = {
  // Get all doubts
  getAllDoubts: async (): Promise<Doubt[]> => {
    const response = await api.get('/doubts');
    return response.data.data;
  },

  // Create new doubt
  createDoubt: async (doubt: CreateDoubtRequest): Promise<Doubt> => {
    const response = await api.post('/doubts', doubt);
    return response.data.data;
  },

  // Add reply to doubt
  addReply: async (doubtId: string, reply: CreateReplyRequest): Promise<Doubt> => {
    const response = await api.post(`/doubts/${doubtId}/reply`, reply);
    return response.data.data;
  },

  // Resolve doubt
  resolveDoubt: async (doubtId: string, resolveData: ResolveDoubtRequest): Promise<Doubt> => {
    const response = await api.patch(`/doubts/${doubtId}/resolve`, resolveData);
    return response.data.data;
  },
};