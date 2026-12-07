// Employee Service for React Native - matches the "employee" role's own view.
// Employees are not fleet managers: the backend only authorizes this role on
// GET /employees/my-vehicle and GET /vehicles/live-tracking (see employee.controller.ts
// and vehicle.controller.ts @Roles decorators) - not on the admin vehicle/employee CRUD
// endpoints. Keep this service scoped to what an employee is actually allowed to call.
import { apiService } from './api.service';

export interface MyVehicle {
  id: number;
  name?: string;
  licensePlate: string;
  makeModel?: string;
  color?: string;
  type?: string;
  fuelType?: string;
  year?: number;
  vin?: string;
  status: 'active' | 'inactive' | 'idle' | 'maintenance';
  mileage?: number;
  odometerReading?: number;
}

export interface MyVehicleResponse {
  vehicle: MyVehicle;
  isEnRoute: boolean;
}

class EmployeeService {
  async getMyVehicle(): Promise<MyVehicleResponse | null> {
    const response = await apiService.get<MyVehicleResponse | null>('/employees/my-vehicle');
    return response.data;
  }
}

export const employeeService = new EmployeeService();
export default employeeService;
