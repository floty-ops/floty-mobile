// Mirrors floty-frontend-new/lib/services/files.service.ts. The server describes each upload
// "kind" (allowed types, size limit, transport); uploads go through the API ("proxy") or straight
// to storage with a signed ticket ("direct"), then resolve to a fileId that records reference.
import {apiService} from './api.service';
import {formatBytes} from '../utils/format';

export type FileTransport = 'proxy' | 'direct';

export interface FileKindInfo {
  key: string;
  label: string;
  ownerType: string;
  mimeTypes: string[];
  maxBytes: number;
  maxFilesPerOwner: number | null;
  replace: boolean;
  transport: FileTransport;
}

export interface FileAttachment {
  fileId: string;
  originalName: string;
  mimeType: string;
  size: number;
  url?: string | null;
}

/** A file picked on the device (e.g. from expo-image-picker). */
export interface LocalFile {
  uri: string;
  name: string;
  type: string;
  size?: number;
}

interface DirectTicket {
  fileId: string;
  uploadUrl: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresIn: number;
}

const TYPE_LABELS: Record<string, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/gif': 'GIF',
  'image/webp': 'WEBP',
  'application/pdf': 'PDF',
  'video/mp4': 'MP4',
  'video/quicktime': 'MOV',
};

export function describeKindLimits(kind: FileKindInfo): string {
  const types = kind.mimeTypes.map(type => TYPE_LABELS[type] ?? type).join(', ');
  return `${types} up to ${formatBytes(kind.maxBytes)}`;
}

export function validateFile(kind: FileKindInfo, file: LocalFile): string | null {
  if (file.size === 0) return 'The file is empty.';
  if (file.size && file.size > kind.maxBytes) return `The file is too large. The limit is ${formatBytes(kind.maxBytes)}.`;
  if (!kind.mimeTypes.includes(file.type)) {
    return `This type of file is not allowed. Allowed: ${kind.mimeTypes.map(type => TYPE_LABELS[type] ?? type).join(', ')}.`;
  }
  return null;
}

class FilesService {
  private kinds: Promise<FileKindInfo[]> | null = null;

  getKinds(): Promise<FileKindInfo[]> {
    if (!this.kinds) {
      this.kinds = apiService
        .get<FileKindInfo[]>('/files/kinds')
        .then(response => response.data)
        .catch(error => {
          this.kinds = null;
          throw error;
        });
    }
    return this.kinds;
  }

  async getKind(key: string): Promise<FileKindInfo> {
    const kind = (await this.getKinds()).find(item => item.key === key);
    if (!kind) throw {message: 'This kind of file is not available.', status: 0};
    return kind;
  }

  async upload(kindKey: string, file: LocalFile, ownerId?: number): Promise<FileAttachment> {
    const kind = await this.getKind(kindKey);
    const problem = validateFile(kind, file);
    if (problem) throw {message: problem, status: 0};

    if (kind.transport === 'direct') {
      const blob = await (await fetch(file.uri)).blob();
      const ticket = (
        await apiService.post<DirectTicket>('/files/direct', {
          kind: kind.key,
          ownerId,
          fileName: file.name,
          mimeType: file.type,
          size: file.size ?? blob.size,
        })
      ).data;
      const stored = await fetch(ticket.uploadUrl, {method: ticket.method, headers: ticket.headers, body: blob});
      if (!stored.ok) throw {message: 'The upload failed. Please try again.', status: stored.status};
      return (await apiService.post<FileAttachment>(`/files/${ticket.fileId}/confirm`, {})).data;
    }

    const form = new FormData();
    form.append('file', {uri: file.uri, name: file.name, type: file.type} as any);
    form.append('kind', kind.key);
    if (ownerId !== undefined) form.append('ownerId', String(ownerId));
    return (await apiService.upload<FileAttachment>('/files/upload', form)).data;
  }

  async getUrl(fileId: string): Promise<string> {
    const response = await apiService.get<{url: string}>(`/files/${fileId}/url`);
    return response.data.url;
  }
}

export const filesService = new FilesService();
export default filesService;
