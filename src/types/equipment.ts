export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export enum EquipmentCategory {
  PROJECTOR = 'โปรเจกเตอร์',
  MICROPHONE = 'ไมโครโฟน',
  CAMERA = 'กล้องถ่ายภาพและวิดีทัศน์',
  AUDIO = 'ชุดเครื่องเสียงเคลื่อนที่',
  CONFERENCE = 'ระบบประชุมทางไกล',
}

export interface CategoryItem {
  id: string;
  name: string;
  description?: string;
}

export enum EquipmentStatus {
  AVAILABLE = 'available',
  BORROWED = 'borrowed',
  MAINTENANCE = 'maintenance',
  DAMAGED = 'damaged',
}

export enum BorrowStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  RETURN_PENDING = 'return_pending',
  RETURNED = 'returned',
  REJECTED = 'rejected',
}

export enum ReturnCondition {
  NORMAL = 'ปกติสมบูรณ์',
  MINOR_DAMAGE = 'ชำรุดเล็กน้อย',
  NEEDS_REPAIR = 'ชำรุดต้องส่งซ่อม',
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password?: string;
  department: string;
  phone: string;
  role: UserRole;
}

export interface EquipmentItem {
  id: string;
  code: string;
  name: string;
  serialNumber?: string;
  categoryId?: string;
  category: EquipmentCategory | string;
  location: string;
  status: EquipmentStatus;
  borrowCount?: number;
  description: string;
  accessories: string;
}

export interface BorrowRecord {
  id: string;
  requestCode: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  equipmentCategory: EquipmentCategory | string;
  equipmentLocation: string;
  borrowerId: string;
  borrowerName: string;
  department: string;
  phone: string;
  usageLocation: string;
  borrowDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  returnedDate?: string; // YYYY-MM-DD
  purpose: string;
  status: BorrowStatus;
  userReturnNote?: string;
  returnCondition?: ReturnCondition;
  returnNote?: string;
  approvedBy?: string;
}

export type UserTab = 'home' | 'borrow' | 'history' | 'confirm';
export type AdminTab = 'overview' | 'requests' | 'inventory' | 'history' | 'users';

export interface AppState {
  users: UserAccount[];
  equipment: EquipmentItem[];
  records: BorrowRecord[];
}
