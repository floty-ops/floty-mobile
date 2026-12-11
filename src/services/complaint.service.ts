// Mirrors floty-frontend-new/lib/services/complaint.service.ts ("Queries & Requests").
import {apiService} from './api.service';
import type {FileAttachment} from './files.service';

export type ComplaintStatus = 'open' | 'in_progress' | 'pending' | 'resolved' | 'closed';
export type ComplaintPriority = 'low' | 'medium' | 'high' | 'critical';
export type ComplaintCommentType =
  | 'client_comment'
  | 'admin_reply'
  | 'internal_note'
  | 'status_change'
  | 'priority_change'
  | 'assignment_change';

export interface ComplaintComment {
  id: number;
  type: ComplaintCommentType;
  message: string;
  attachments?: FileAttachment[];
  metadata?: Record<string, any>;
  createdAt: string;
  author?: {id: number; name: string; email: string; role: string};
}

export interface Complaint {
  id: number;
  reference: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  category?: string;
  attachments?: FileAttachment[];
  clientId: number;
  createdById: number;
  assignedToId?: number;
  routedToRoleKey?: string;
  escalatedToFloty: boolean;
  escalatedAt?: string;
  createdAt: string;
  updatedAt: string;
  client?: {id: number; name: string; clientId: string; domain: string};
  createdBy?: {id: number; name: string; email: string};
  assignedTo?: {id: number; name: string; email: string};
  comments?: ComplaintComment[];
}

export interface ComplaintListResponse {
  data: Complaint[];
  total: number;
  page: number;
  limit: number;
}

export interface ComplaintStats {
  total: number;
  open: number;
  inProgress: number;
  pending: number;
  resolved: number;
  closed: number;
}

export interface ComplaintListParams {
  search?: string;
  status?: ComplaintStatus;
  priority?: ComplaintPriority;
  page: number;
  limit: number;
}

class ComplaintService {
  async getComplaints(params: ComplaintListParams): Promise<ComplaintListResponse> {
    const response = await apiService.get<ComplaintListResponse>('/complaints', params);
    return response.data;
  }

  async getComplaint(id: number): Promise<Complaint> {
    const response = await apiService.get<Complaint>(`/complaints/${id}`);
    return response.data;
  }

  async getStats(): Promise<ComplaintStats> {
    const response = await apiService.get<ComplaintStats>('/complaints/stats');
    return response.data;
  }

  async createComplaint(data: {
    title: string;
    description: string;
    priority: ComplaintPriority;
    category?: string;
    attachmentFileId?: string;
  }): Promise<Complaint> {
    const response = await apiService.post<Complaint>('/complaints', data);
    return response.data;
  }

  async updateStatus(id: number, status: ComplaintStatus): Promise<Complaint> {
    const response = await apiService.patch<Complaint>(`/complaints/${id}/status`, {status});
    return response.data;
  }

  async updatePriority(id: number, priority: ComplaintPriority): Promise<Complaint> {
    const response = await apiService.patch<Complaint>(`/complaints/${id}/priority`, {priority});
    return response.data;
  }

  async escalate(id: number): Promise<Complaint> {
    const response = await apiService.patch<Complaint>(`/complaints/${id}/escalate`, {});
    return response.data;
  }

  async addComment(id: number, message: string, type?: ComplaintCommentType, attachmentFileId?: string): Promise<Complaint> {
    const response = await apiService.post<Complaint>(`/complaints/${id}/comments`, {message, type, attachmentFileId});
    return response.data;
  }
}

export const complaintService = new ComplaintService();
export default complaintService;
