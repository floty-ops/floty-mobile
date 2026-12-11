// Ported from floty-frontend-new/components/incidents/incident-badges.tsx.
import type {IncidentSeverity, IncidentStatus} from '../../services/incident.service';
import type {Tone} from '../../components/ui';

export const INCIDENT_STATUSES: IncidentStatus[] = ['open', 'investigating', 'resolved', 'closed'];
export const INCIDENT_SEVERITIES: IncidentSeverity[] = ['low', 'medium', 'high', 'critical'];

export const INCIDENT_STATUS_TONE: Record<IncidentStatus, Tone> = {
  open: 'warning',
  investigating: 'info',
  resolved: 'success',
  closed: 'neutral',
};

export const INCIDENT_SEVERITY_TONE: Record<IncidentSeverity, Tone> = {
  low: 'neutral',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
};

export function incidentVehicleLabel(vehicle?: {name?: string; makeModel?: string; licensePlate?: string}): string {
  if (!vehicle) return 'Not specified';
  return `${vehicle.name || vehicle.makeModel || ''} (${vehicle.licensePlate || '-'})`.trim();
}
