import {apiService} from './api.service';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'on_leave';
export interface AttendanceRecord {
  id: number | string; vehicleId: number | string; driverId?: number | string; shiftId?: number | string;
  date: string; status: AttendanceStatus; checkInTime?: string; checkOutTime?: string;
  geofence?: string; lateBy?: string; duration?: string; regularHours?: string;
  overtimeHours?: string; overtimeType?: string; overtimeRate?: number; notes?: string;
  vehicle?: {id:number|string; name?:string; plateNumber?:string; licensePlate?:string};
  driver?: {id:number|string; name:string; email?:string};
  shift?: {id:number|string; name:string; startTime:string; endTime:string};
}
export interface AttendanceShift {id:number|string; name:string; startTime:string; endTime:string; active?:boolean;}
export interface AttendanceStats {total:number;present:number;absent:number;late:number;attendanceRate:number;totalOvertimeHours:number;weekendOvertimeHours:number;}

class AttendanceService {
  async getByDate(date:string, clientId?:string|null) {
    const response=await apiService.get<AttendanceRecord[]>('/attendance/by-date',{date,...(clientId?{clientId}: {})});
    return Array.isArray(response.data)?response.data:[];
  }
  async getStats(date:string, clientId?:string|null) {
    const response=await apiService.get<AttendanceStats>('/attendance/stats',{startDate:date,endDate:date,...(clientId?{clientId}: {})});
    return response.data;
  }
  async getShifts(clientId?:string|null) {
    const response=await apiService.get<AttendanceShift[]>('/attendance/shifts',clientId?{clientId}:undefined);
    return Array.isArray(response.data)?response.data:[];
  }
}
export const attendanceService=new AttendanceService();
export default attendanceService;
