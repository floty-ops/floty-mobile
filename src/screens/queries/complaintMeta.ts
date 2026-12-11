// Ported from floty-frontend-new/components/complaints/complaint-badges.tsx (labels, hints, tones).
import type {Complaint, ComplaintComment, ComplaintCommentType, ComplaintPriority, ComplaintStatus} from '../../services/complaint.service';
import type {Tone} from '../../components/ui';
import {titleCase} from '../../utils/format';
import {standardRoleLabel} from '../../access/standard-roles';

export const COMPLAINT_STATUSES: ComplaintStatus[] = ['open', 'in_progress', 'pending', 'resolved', 'closed'];
export const COMPLAINT_PRIORITIES: ComplaintPriority[] = ['low', 'medium', 'high', 'critical'];

export const COMPLAINT_STATUS_LABEL: Record<ComplaintStatus, string> = {
  open: 'Open',
  in_progress: 'In progress',
  pending: 'Pending',
  resolved: 'Resolved',
  closed: 'Closed',
};

export const COMPLAINT_STATUS_HINT: Record<ComplaintStatus, string> = {
  open: 'Raised and waiting for the support team to pick it up',
  in_progress: 'The support team is working on it',
  pending: 'Waiting on more information or a third party',
  resolved: 'The issue is fixed and waiting to be closed',
  closed: 'Finished. It can be reopened if the issue comes back',
};

export const COMPLAINT_PRIORITY_HINT: Record<ComplaintPriority, string> = {
  low: 'No rush. Handle when there is time',
  medium: 'Normal priority',
  high: 'Affects daily work. Handle soon',
  critical: 'Operations are blocked. Handle right away',
};

export const STATUS_TONE: Record<ComplaintStatus, Tone> = {
  open: 'info',
  in_progress: 'violet',
  pending: 'warning',
  resolved: 'success',
  closed: 'neutral',
};

export const PRIORITY_TONE: Record<ComplaintPriority, Tone> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
};

export function routedToLabel(routedToRoleKey?: string): string | null {
  if (!routedToRoleKey) return null;
  if (routedToRoleKey === 'floty') return 'Floty Support';
  if (routedToRoleKey.startsWith('role:')) return `${titleCase(routedToRoleKey.slice('role:'.length))} Team`;
  return 'Custom Team';
}

export function complaintHandlerLabel(complaint: Pick<Complaint, 'escalatedToFloty' | 'routedToRoleKey'>): string | null {
  if (complaint.escalatedToFloty) return 'Floty Support';
  return routedToLabel(complaint.routedToRoleKey);
}

export const MESSAGE_TYPES: ComplaintCommentType[] = ['client_comment', 'admin_reply', 'internal_note'];

export function isTicketCreatedEntry(entry: ComplaintComment) {
  return entry.type === 'status_change' && entry.message.trim().toLowerCase() === 'ticket created';
}

export function senderTeam(entry: ComplaintComment, clientName?: string) {
  if (entry.type !== 'client_comment') return 'Floty Support';
  const role = entry.author?.role ? standardRoleLabel(entry.author.role) : null;
  return [clientName, role].filter(Boolean).join(' · ') || 'Client team';
}

/** Timeline text for non-message entries (status/priority/assignment changes). */
export function activityText(entry: ComplaintComment, viewerId?: number | string) {
  const actor = !entry.author ? 'System' : String(entry.author.id) === String(viewerId) ? 'You' : entry.author.name;
  const meta = entry.metadata ?? {};
  if (isTicketCreatedEntry(entry)) return `${actor} created this request`;
  if (entry.type === 'status_change' && meta.escalatedBy !== undefined) return `${actor} escalated this request to Floty Support`;
  if (entry.type === 'status_change' && meta.from && meta.to) {
    return `${actor} changed the status from ${titleCase(meta.from)} to ${titleCase(meta.to)}`;
  }
  if (entry.type === 'priority_change' && meta.from && meta.to) {
    return `${actor} changed the priority from ${titleCase(meta.from)} to ${titleCase(meta.to)}`;
  }
  if (entry.type === 'assignment_change') return `${actor} assigned this request to ${meta.assignedToName ?? 'a team member'}`;
  return `${actor} · ${entry.message}`;
}
