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

export enum BorrowItemStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  DISPATCHED = 'dispatched',
  RETURNED = 'returned',
  REJECTED = 'rejected',
}

export enum BorrowRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  PARTIALLY_APPROVED = 'partially_approved',
  DISPATCHED = 'dispatched',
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

export interface BorrowRequestItem {
  id: string;
  requestId: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  equipmentCategory: EquipmentCategory | string;
  equipmentLocation: string;
  status: BorrowItemStatus;
  approvedDate?: string; // YYYY-MM-DD
  approvedBy?: string;
  rejectReason?: string;
  dispatchedDate?: string; // YYYY-MM-DD
  dispatchedBy?: string;
  returnedDate?: string; // YYYY-MM-DD
  returnCondition?: ReturnCondition;
  returnNote?: string;
}

export interface BorrowRequest {
  id: string;
  requestCode: string;
  borrowerId: string;
  borrowerName: string;
  department: string;
  phone: string;
  usageLocation: string;
  borrowDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  purpose: string;
  status: BorrowRequestStatus;
  createdAt?: string; // YYYY-MM-DD
  approvedDate?: string; // YYYY-MM-DD
  approvedBy?: string;
  dispatchedDate?: string; // YYYY-MM-DD
  dispatchedBy?: string;
  returnedDate?: string; // YYYY-MM-DD
  rejectReason?: string;
  items: BorrowRequestItem[];
}

export type UserTab = 'home' | 'borrow' | 'history' | 'confirm';
export type AdminTab =
  | 'overview'
  | 'requests'
  | 'inventory'
  | 'reports'
  | 'history'
  | 'users';

export interface AppState {
  users: UserAccount[];
  equipment: EquipmentItem[];
  requests: BorrowRequest[];
}
