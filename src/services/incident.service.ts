import {apiService} from './api.service';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentType = 'accident' | 'breakdown' | 'maintenance' | 'violation' | 'other';
export type IncidentStatus = 'open' | 'investigating' | 'resolved' | 'closed';

export interface IncidentPerson {
  id: number;
  name: string;
  email?: string;
}

export interface IncidentVehicle {
  id: number;
  name?: string;
  licensePlate?: string;
  makeModel?: string;
}

export interface IncidentUpdateEntry {
  id: number;
  message: string;
  createdAt: string;
  author?: IncidentPerson;
}

export interface IncidentAttachment {
  fileId?: string;
  fileName?: string;
  originalName: string;
  mimeType: string;
  size: number;
  /** Signed URL (current API). */
  url?: string | null;
  /** Inline data URL (older API responses). */
  dataUrl?: string;
}

export interface Incident {
  id: number;
  incidentID: string;
  title: string;
  description?: string;
  incidentType: IncidentType;
  severity: IncidentSeverity;
  dateTime: string;
  location: string;
  actionTaken?: string;
  status: IncidentStatus;
  attachments?: IncidentAttachment[];
  vehicle?: IncidentVehicle;
  associatedTo?: IncidentPerson;
  createdBy?: IncidentPerson;
  assignedTo?: IncidentPerson;
  updates?: IncidentUpdateEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface ListIncidentsParams {
  pageNo: number;
  rowsPerPage: number;
  severity?: IncidentSeverity;
  incidentType?: IncidentType;
  status?: IncidentStatus;
  vehicleId?: number;
  search?: string;
}

export interface IncidentListResponse {
  total: number;
  incidents: Incident[];
  pageNo: number;
  rowsPerPage: number;
}

export interface CreateIncidentDto {
  title: string;
  description?: string;
  incidentType: IncidentType;
  severity: IncidentSeverity;
  dateTime: string;
  location: string;
  vehicleId?: number;
  actionTaken?: string;
}

export interface UpdateIncidentDto {
  id: number;
  title?: string;
  description?: string;
  incidentType?: IncidentType;
  severity?: IncidentSeverity;
  location?: string;
  vehicleId?: number;
  actionTaken?: string;
  /** Staff only (incident:resolve). */
  status?: IncidentStatus;
}

/** A locally-picked image, shaped for React Native's FormData file upload. */
export interface IncidentImageAsset {
  uri: string;
  name: string;
  type: string;
}

class IncidentService {
  async listIncidents(params: ListIncidentsParams): Promise<IncidentListResponse> {
    const res = await apiService.post<IncidentListResponse>('/incidents/list', params);
    return res.data;
  }

  async getIncidentById(id: number): Promise<Incident> {
    const res = await apiService.post<Incident>('/incidents/get', {id});
    return res.data;
  }

  async createIncident(dto: CreateIncidentDto, attachment?: IncidentImageAsset): Promise<Incident> {
    if (!attachment) {
      const res = await apiService.post<Incident>('/incidents/create', dto);
      return res.data;
    }

    const form = new FormData();
    form.append('title', dto.title);
    if (dto.description) form.append('description', dto.description);
    form.append('incidentType', dto.incidentType);
    form.append('severity', dto.severity);
    form.append('dateTime', dto.dateTime);
    form.append('location', dto.location);
    if (dto.vehicleId !== undefined) form.append('vehicleId', String(dto.vehicleId));
    if (dto.actionTaken) form.append('actionTaken', dto.actionTaken);
    form.append('attachment', attachment as any);

    const res = await apiService.upload<Incident>('/incidents/create', form);
    return res.data;
  }

  /** Drivers may only edit their own report while it is still "open" — enforced server-side. */
  async updateIncident(dto: UpdateIncidentDto): Promise<Incident> {
    const res = await apiService.post<Incident>('/incidents/update', dto);
    return res.data;
  }

  /** Staff only (incident:assign). */
  async assignIncident(id: number, assignedToId: number): Promise<Incident> {
    const res = await apiService.post<Incident>('/incidents/assign', {id, assignedToId});
    return res.data;
  }

  async addUpdate(id: number, message: string): Promise<Incident> {
    const res = await apiService.post<Incident>('/incidents/add-update', {id, message});
    return res.data;
  }
}

export const incidentService = new IncidentService();
export default incidentService;
