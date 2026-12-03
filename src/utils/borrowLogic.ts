import {
  AppState,
  BorrowRecord,
  BorrowStatus,
  CategoryItem,
  EquipmentCategory,
  EquipmentItem,
  EquipmentStatus,
  ReturnCondition,
  UserAccount,
  UserRole,
} from '../types/equipment';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatThaiDate(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate || '-';
  }
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);

  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day) || Number.isNaN(year)) {
    return isoDate;
  }

  const buddhistYear = year + 543;
  return `${day} ${THAI_MONTHS_SHORT[monthIdx]} ${buddhistYear}`;
}

export function isOverdue(dueDate: string, status: BorrowStatus, todayIso: string): boolean {
  if (status !== BorrowStatus.ACTIVE && status !== BorrowStatus.RETURN_PENDING) return false;
  return dueDate < todayIso;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateLoginInput(email: string, password: string): ValidationResult {
  const errors: Record<string, string> = {};
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'กรุณากรอกอีเมลบุคลากร';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'รูปแบบอีเมลไม่ถูกต้อง';
  }
  if (!password || password.length < 4) {
    errors.password = 'กรุณากรอกรหัสผ่านอย่างน้อย 4 ตัวอักษร';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  level: 'empty' | 'weak' | 'fair' | 'good' | 'strong';
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
  };
  isValid: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
  };

  if (!password) {
    return {
      score: 0,
      label: 'กรุณากรอกรหัสผ่าน',
      level: 'empty',
      checks,
      isValid: false,
    };
  }

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid =
    checks.minLength && checks.hasUpper && checks.hasLower && checks.hasNumber;

  if (passedCount <= 1) {
    return { score: 1, label: 'อ่อนมาก', level: 'weak', checks, isValid: false };
  }
  if (passedCount === 2) {
    return { score: 2, label: 'อ่อน', level: 'fair', checks, isValid: false };
  }
  if (passedCount === 3) {
    return { score: 3, label: 'ปานกลาง', level: 'good', checks, isValid: false };
  }
  return { score: 4, label: 'ปลอดภัยสูง', level: 'strong', checks, isValid };
}

export function resolveDepartmentValue(
  selectedDepartment: string,
  customDepartment: string,
  otherOptionLabel = 'อื่นๆ (โปรดระบุ)'
): string {
  if (selectedDepartment === otherOptionLabel) {
    return customDepartment.trim();
  }
  return selectedDepartment.trim();
}

export function validateRegisterInput(input: {
  name: string;
  email: string;
  password: string;
  department: string;
  customDepartment?: string;
  phone: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) {
    errors.name = 'กรุณากรอกชื่อ-นามสกุล';
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail) {
    errors.email = 'กรุณากรอกอีเมลบุคลากร';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'รูปแบบอีเมลไม่ถูกต้อง';
  }

  const pwCheck = evaluatePasswordStrength(input.password);
  if (!pwCheck.isValid) {
    errors.password =
      'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร ประกอบด้วยตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลข';
  }

  const resolvedDept = resolveDepartmentValue(
    input.department,
    input.customDepartment ?? ''
  );
  if (!resolvedDept) {
    errors.department =
      input.department === 'อื่นๆ (โปรดระบุ)'
        ? 'กรุณาระบุชื่อหน่วยงาน / กลุ่มงานของคุณ'
        : 'กรุณาเลือกหน่วยงาน / แผนก';
  }

  if (!input.phone.trim() || input.phone.replace(/\D/g, '').length < 3) {
    errors.phone = 'กรุณากรอกเบอร์โทร (ภายใน) ที่ติดต่อได้';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateBorrowForm(input: {
  usageLocation: string;
  borrowDate: string;
  dueDate: string;
  purpose: string;
  selectedEquipmentIds: string[];
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.usageLocation.trim()) {
    errors.usageLocation = 'กรุณาเลือกสถานที่ใช้งาน';
  }
  if (!input.borrowDate) {
    errors.borrowDate = 'กรุณาระบุวันที่ยืม';
  }
  if (!input.dueDate) {
    errors.dueDate = 'กรุณาระบุกำหนดคืน';
  }
  if (input.borrowDate && input.dueDate && input.dueDate < input.borrowDate) {
    errors.dueDate = 'กำหนดคืนต้องไม่เร็วกว่าวันที่ยืม';
  }
  if (!input.purpose.trim() || input.purpose.trim().length < 4) {
    errors.purpose = 'กรุณาระบุวัตถุประสงค์การใช้งาน';
  }
  if (input.selectedEquipmentIds.length === 0) {
    errors.equipment = 'กรุณาเลือกอุปกรณ์อย่างน้อย 1 รายการ';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function filterEquipment(
  items: EquipmentItem[],
  query: string,
  categoryFilter: EquipmentCategory | string | 'ทั้งหมด' | 'all',
  onlyAvailable = false,
  categories: CategoryItem[] = []
): EquipmentItem[] {
  const q = query.trim().toLowerCase();
  const isAll = !categoryFilter || categoryFilter === 'ทั้งหมด' || categoryFilter === 'all';
  const matchedCat = isAll
    ? undefined
    : categories.find(
        (c) => String(c.id) === String(categoryFilter) || c.name === categoryFilter
      );

  return items.filter((item) => {
    if (!isAll) {
      const matchesId =
        item.categoryId !== undefined &&
        item.categoryId !== null &&
        (String(item.categoryId) === String(categoryFilter) ||
          (matchedCat ? String(item.categoryId) === String(matchedCat.id) : false));
      const matchesName =
        item.category === categoryFilter ||
        (matchedCat ? item.category === matchedCat.name : false);
      if (!matchesId && !matchesName) return false;
    }
    if (onlyAvailable && item.status !== EquipmentStatus.AVAILABLE) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.code.toLowerCase().includes(q) ||
      (item.serialNumber ?? '').toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
}

export function filterRecords(
  records: BorrowRecord[],
  query: string,
  statusFilter: BorrowStatus | 'all'
): BorrowRecord[] {
  const q = query.trim().toLowerCase();
  return records.filter((rec) => {
    if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
    if (!q) return true;
    return (
      rec.requestCode.toLowerCase().includes(q) ||
      rec.equipmentName.toLowerCase().includes(q) ||
      rec.equipmentCode.toLowerCase().includes(q) ||
      rec.borrowerName.toLowerCase().includes(q) ||
      rec.department.toLowerCase().includes(q) ||
      rec.usageLocation.toLowerCase().includes(q)
    );
  });
}

export function getUserHistoryRecords(
  records: BorrowRecord[],
  userId: string
): BorrowRecord[] {
  return records.filter(
    (rec) =>
      rec.borrowerId === userId &&
      (rec.status === BorrowStatus.RETURNED || rec.status === BorrowStatus.REJECTED)
  );
}

export function computeUserStats(records: BorrowRecord[], userId: string) {
  const userRecords = records.filter((r) => r.borrowerId === userId);
  const active = userRecords.filter(
    (r) => r.status === BorrowStatus.ACTIVE || r.status === BorrowStatus.RETURN_PENDING
  );
  const returnPending = userRecords.filter((r) => r.status === BorrowStatus.RETURN_PENDING);
  const pending = userRecords.filter((r) => r.status === BorrowStatus.PENDING);
  const returned = userRecords.filter((r) => r.status === BorrowStatus.RETURNED);
  return {
    activeCount: active.length,
    returnPendingCount: returnPending.length,
    pendingCount: pending.length,
    returnedCount: returned.length,
    totalCount: userRecords.length,
  };
}

export function computeAdminStats(
  equipment: EquipmentItem[],
  records: BorrowRecord[],
  todayIso: string
) {
  const totalEquipment = equipment.length;
  const availableEquipment = equipment.filter((e) => e.status === EquipmentStatus.AVAILABLE).length;
  const borrowedEquipment = equipment.filter((e) => e.status === EquipmentStatus.BORROWED).length;
  const maintenanceEquipment = equipment.filter(
    (e) =>
      e.status === EquipmentStatus.MAINTENANCE || e.status === EquipmentStatus.DAMAGED
  ).length;
  const pendingRequests = records.filter((r) => r.status === BorrowStatus.PENDING).length;
  const returnPendingCount = records.filter(
    (r) => r.status === BorrowStatus.RETURN_PENDING
  ).length;
  const activeLoans = records.filter(
    (r) => r.status === BorrowStatus.ACTIVE || r.status === BorrowStatus.RETURN_PENDING
  ).length;
  const overdueLoans = records.filter((r) => isOverdue(r.dueDate, r.status, todayIso)).length;

  return {
    totalEquipment,
    availableEquipment,
    borrowedEquipment,
    maintenanceEquipment,
    pendingRequests,
    returnPendingCount,
    activeLoans,
    overdueLoans,
  };
}

export interface DueAlertItem {
  record: BorrowRecord;
  daysDiff: number; // < 0 = overdue, 0 = due today, 1..2 = due soon
  severity: 'overdue' | 'due_soon';
}

export interface DashboardAnalytics {
  statusBreakdown: {
    available: { count: number; percent: number };
    borrowed: { count: number; percent: number };
    unavailable: { count: number; percent: number };
    total: number;
  };
  topBorrowed: EquipmentItem[];
  dueAlerts: DueAlertItem[];
}

function diffIsoDays(dueDateIso: string, todayIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDateIso) || !/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) {
    return null;
  }
  const dueMs = Date.parse(`${dueDateIso}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return null;
  return Math.round((dueMs - todayMs) / 86400000);
}

export function computeDashboardAnalytics(
  equipment: EquipmentItem[],
  records: BorrowRecord[],
  todayIso: string,
  dueSoonThresholdDays = 2
): DashboardAnalytics {
  const total = equipment.length;
  const availableCount = equipment.filter(
    (e) => e.status === EquipmentStatus.AVAILABLE
  ).length;
  const borrowedCount = equipment.filter(
    (e) => e.status === EquipmentStatus.BORROWED
  ).length;
  const unavailableCount = equipment.filter(
    (e) =>
      e.status === EquipmentStatus.MAINTENANCE || e.status === EquipmentStatus.DAMAGED
  ).length;

  const pct = (count: number) => (total > 0 ? Math.round((count / total) * 100) : 0);

  const topBorrowed = [...equipment]
    .sort((a, b) => {
      const diff = (b.borrowCount ?? 0) - (a.borrowCount ?? 0);
      if (diff !== 0) return diff;
      return a.code.localeCompare(b.code);
    })
    .slice(0, 5);

  const dueAlerts: DueAlertItem[] = records
    .filter(
      (rec) =>
        rec.status === BorrowStatus.ACTIVE || rec.status === BorrowStatus.RETURN_PENDING
    )
    .map((rec) => {
      const daysDiff = diffIsoDays(rec.dueDate, todayIso);
      if (daysDiff === null || daysDiff > dueSoonThresholdDays) return null;
      return {
        record: rec,
        daysDiff,
        severity: daysDiff < 0 ? ('overdue' as const) : ('due_soon' as const),
      };
    })
    .filter((item): item is DueAlertItem => item !== null)
    .sort((a, b) => a.daysDiff - b.daysDiff);

  return {
    statusBreakdown: {
      available: { count: availableCount, percent: pct(availableCount) },
      borrowed: { count: borrowedCount, percent: pct(borrowedCount) },
      unavailable: { count: unavailableCount, percent: pct(unavailableCount) },
      total,
    },
    topBorrowed,
    dueAlerts,
  };
}

export function generateNextRequestCode(records: BorrowRecord[]): string {
  const maxNum = records.reduce((max, rec) => {
    const match = rec.requestCode.match(/-(\d+)$/);
    const num = match ? Number(match[1]) : 0;
    return Math.max(max, num);
  }, 44);
  return `AV-2569-${String(maxNum + 1).padStart(3, '0')}`;
}

export function createBorrowSubmission(
  state: AppState,
  payload: {
    user: UserAccount;
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
    initialStatus?: BorrowStatus;
  }
): AppState {
  const targetStatus = payload.initialStatus ?? BorrowStatus.PENDING;
  const newRecords: BorrowRecord[] = [];
  let runningRecords = [...state.records];

  const selectedItems = state.equipment.filter(
    (item) =>
      payload.equipmentIds.includes(item.id) && item.status === EquipmentStatus.AVAILABLE
  );

  for (const item of selectedItems) {
    const code = generateNextRequestCode(runningRecords);
    const record: BorrowRecord = {
      id: `rec-${Date.now()}-${item.code.toLowerCase()}`,
      requestCode: code,
      equipmentId: item.id,
      equipmentCode: item.code,
      equipmentName: item.name,
      equipmentCategory: item.category,
      equipmentLocation: item.location,
      borrowerId: payload.user.id,
      borrowerName: payload.user.name,
      department: payload.user.department,
      phone: payload.phone || payload.user.phone,
      usageLocation: payload.usageLocation,
      borrowDate: payload.borrowDate,
      dueDate: payload.dueDate,
      purpose: payload.purpose.trim(),
      status: targetStatus,
      approvedBy: targetStatus === BorrowStatus.ACTIVE ? 'อนุมัติอัตโนมัติ (บุคลากร รพ.)' : undefined,
    };
    newRecords.push(record);
    runningRecords = [record, ...runningRecords];
  }

  const borrowedIds =
    targetStatus === BorrowStatus.ACTIVE
      ? new Set(selectedItems.map((i) => i.id))
      : new Set<string>();
  const updatedEquipment = state.equipment.map((item) =>
    borrowedIds.has(item.id) ? { ...item, status: EquipmentStatus.BORROWED } : item
  );

  return {
    ...state,
    equipment: updatedEquipment,
    records: runningRecords,
  };
}

export function approveBorrowRecord(
  state: AppState,
  recordId: string,
  adminName: string
): AppState {
  const target = state.records.find((r) => r.id === recordId);
  if (!target || target.status !== BorrowStatus.PENDING) return state;

  return {
    ...state,
    equipment: state.equipment.map((eq) =>
      eq.id === target.equipmentId ? { ...eq, status: EquipmentStatus.BORROWED } : eq
    ),
    records: state.records.map((rec) =>
      rec.id === recordId
        ? { ...rec, status: BorrowStatus.ACTIVE, approvedBy: adminName }
        : rec
    ),
  };
}

export function rejectBorrowRecord(
  state: AppState,
  recordId: string,
  adminName: string,
  reason?: string
): AppState {
  const target = state.records.find((r) => r.id === recordId);
  if (!target || target.status !== BorrowStatus.PENDING) return state;

  return {
    ...state,
    equipment: state.equipment.map((eq) =>
      eq.id === target.equipmentId && eq.status === EquipmentStatus.BORROWED
        ? { ...eq, status: EquipmentStatus.AVAILABLE }
        : eq
    ),
    records: state.records.map((rec) =>
      rec.id === recordId
        ? {
            ...rec,
            status: BorrowStatus.REJECTED,
            approvedBy: adminName,
            returnNote: reason || 'ไม่อนุมัติคำขอ',
          }
        : rec
    ),
  };
}

export function cancelBorrowRecord(
  state: AppState,
  recordId: string,
  userId: string
): AppState {
  const target = state.records.find((r) => r.id === recordId);
  if (
    !target ||
    target.borrowerId !== userId ||
    target.status !== BorrowStatus.PENDING
  ) {
    return state;
  }

  return {
    ...state,
    records: state.records.filter((rec) => rec.id !== recordId),
  };
}

export function requestReturnRecord(
  state: AppState,
  recordId: string,
  note?: string
): AppState {
  const target = state.records.find((r) => r.id === recordId);
  if (!target || target.status !== BorrowStatus.ACTIVE) return state;

  return {
    ...state,
    records: state.records.map((rec) =>
      rec.id === recordId
        ? {
            ...rec,
            status: BorrowStatus.RETURN_PENDING,
            userReturnNote: note?.trim() || undefined,
          }
        : rec
    ),
  };
}

export function returnEquipmentRecord(
  state: AppState,
  recordId: string,
  returnedDate: string,
  condition: ReturnCondition,
  note?: string
): AppState {
  const target = state.records.find((r) => r.id === recordId);
  if (
    !target ||
    (target.status !== BorrowStatus.ACTIVE && target.status !== BorrowStatus.RETURN_PENDING)
  ) {
    return state;
  }

  const nextEquipmentStatus =
    condition === ReturnCondition.NEEDS_REPAIR
      ? EquipmentStatus.DAMAGED
      : EquipmentStatus.AVAILABLE;

  return {
    ...state,
    equipment: state.equipment.map((eq) =>
      eq.id === target.equipmentId ? { ...eq, status: nextEquipmentStatus } : eq
    ),
    records: state.records.map((rec) =>
      rec.id === recordId
        ? {
            ...rec,
            status: BorrowStatus.RETURNED,
            returnedDate,
            returnCondition: condition,
            returnNote: note?.trim() || undefined,
          }
        : rec
    ),
  };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function recordsToCsv(records: BorrowRecord[]): string {
  const headers = [
    'รหัสคำขอ',
    'รหัสครุภัณฑ์',
    'ชื่ออุปกรณ์',
    'ผู้ยืม',
    'หน่วยงาน',
    'เบอร์โทร (ภายใน)',
    'สถานที่ใช้งาน',
    'วันที่ยืม',
    'กำหนดคืน',
    'วันที่คืนจริง',
    'สถานะ',
    'สภาพเมื่อคืน',
    'หมายเหตุเจ้าหน้าที่',
    'หมายเหตุผู้ยืม',
    'วัตถุประสงค์',
  ];

  const statusLabels: Record<BorrowStatus, string> = {
    [BorrowStatus.PENDING]: 'รออนุมัติ',
    [BorrowStatus.ACTIVE]: 'กำลังยืม',
    [BorrowStatus.RETURN_PENDING]: 'รอตรวจรับคืน',
    [BorrowStatus.RETURNED]: 'คืนแล้ว',
    [BorrowStatus.REJECTED]: 'ปฏิเสธ',
  };

  const rows = records.map((r) =>
    [
      r.requestCode,
      r.equipmentCode,
      r.equipmentName,
      r.borrowerName,
      r.department,
      r.phone,
      r.usageLocation,
      formatThaiDate(r.borrowDate),
      formatThaiDate(r.dueDate),
      r.returnedDate ? formatThaiDate(r.returnedDate) : '-',
      statusLabels[r.status],
      r.returnCondition ?? '-',
      r.returnNote ?? '-',
      r.userReturnNote ?? '-',
      r.purpose,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function filterUsers(
  users: UserAccount[],
  query: string,
  roleFilter: UserRole | 'all'
): UserAccount[] {
  const q = query.trim().toLowerCase();
  return users.filter((user) => {
    if (roleFilter !== 'all' && user.role !== roleFilter) return false;
    if (!q) return true;
    return (
      user.name.toLowerCase().includes(q) ||
      user.department.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.phone.toLowerCase().includes(q)
    );
  });
}

export function updateUserRole(
  users: UserAccount[],
  targetUserId: string,
  nextRole: UserRole,
  actingAdminId: string
): { users: UserAccount[]; updated: boolean; error?: string } {
  const target = users.find((u) => u.id === targetUserId);
  if (!target) {
    return { users, updated: false, error: 'ไม่พบข้อมูลผู้ใช้งาน' };
  }
  if (target.role === nextRole) {
    return { users, updated: false };
  }
  if (targetUserId === actingAdminId && nextRole !== UserRole.ADMIN) {
    return {
      users,
      updated: false,
      error: 'ไม่สามารถลดสิทธิ์บัญชีผู้ดูแลระบบของตนเองที่กำลังใช้งานอยู่ได้',
    };
  }
  if (target.role === UserRole.ADMIN && nextRole !== UserRole.ADMIN) {
    const adminCount = users.filter((u) => u.role === UserRole.ADMIN).length;
    if (adminCount <= 1) {
      return {
        users,
        updated: false,
        error: 'ต้องมีบัญชีผู้ดูแลระบบ (Admin) อย่างน้อย 1 บัญชีในระบบ',
      };
    }
  }

  return {
    users: users.map((u) => (u.id === targetUserId ? { ...u, role: nextRole } : u)),
    updated: true,
  };
}
