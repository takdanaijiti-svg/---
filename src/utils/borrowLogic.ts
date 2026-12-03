import {
  AppState,
  BorrowItemStatus,
  BorrowRequest,
  BorrowRequestItem,
  BorrowRequestStatus,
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

export function normalizeIsoDate(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = String(raw).trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : undefined;
}

export function formatThaiDate(isoDate?: string | null): string {
  const clean = normalizeIsoDate(isoDate);
  if (!clean) return '-';
  const [yearStr, monthStr, dayStr] = clean.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  const day = Number(dayStr);

  if (monthIdx < 0 || monthIdx > 11 || Number.isNaN(day) || Number.isNaN(year)) {
    return clean;
  }

  const buddhistYear = year + 543;
  return `${day} ${THAI_MONTHS_SHORT[monthIdx]} ${buddhistYear}`;
}

export function isItemOverdue(
  dueDate: string,
  status: BorrowItemStatus,
  todayIso: string
): boolean {
  if (status !== BorrowItemStatus.DISPATCHED) return false;
  const cleanDue = normalizeIsoDate(dueDate);
  const cleanToday = normalizeIsoDate(todayIso);
  if (!cleanDue || !cleanToday) return false;
  return cleanDue < cleanToday;
}

export function diffIsoDays(dueDateIso: string, todayIso: string): number | null {
  const cleanDue = normalizeIsoDate(dueDateIso);
  const cleanToday = normalizeIsoDate(todayIso);
  if (!cleanDue || !cleanToday) return null;
  const dueMs = Date.parse(`${cleanDue}T00:00:00Z`);
  const todayMs = Date.parse(`${cleanToday}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return null;
  return Math.round((dueMs - todayMs) / 86400000);
}

export function datesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a1 = normalizeIsoDate(startA);
  const a2 = normalizeIsoDate(endA);
  const b1 = normalizeIsoDate(startB);
  const b2 = normalizeIsoDate(endB);
  if (!a1 || !a2 || !b1 || !b2) return false;
  return a1 <= b2 && a2 >= b1;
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
  confirmPassword: string;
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

  if (!input.confirmPassword) {
    errors.confirmPassword = 'กรุณายืนยันรหัสผ่านอีกครั้ง';
  } else if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน';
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
  todayIso?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.usageLocation.trim()) {
    errors.usageLocation = 'กรุณาระบุสถานที่ใช้งาน';
  }
  if (!input.borrowDate) {
    errors.borrowDate = 'กรุณาระบุวันที่ยืม';
  } else if (input.todayIso && input.borrowDate < input.todayIso) {
    errors.borrowDate = 'ไม่สามารถเลือกวันที่ยืมย้อนหลังได้';
  }
  if (!input.dueDate) {
    errors.dueDate = 'กรุณาระบุกำหนดวันคืน';
  }
  if (input.borrowDate && input.dueDate && input.dueDate < input.borrowDate) {
    errors.dueDate = 'กำหนดวันคืนต้องไม่เร็วกว่าวันที่ยืม';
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

export function deriveRequestStatus(items: BorrowRequestItem[]): BorrowRequestStatus {
  if (items.length === 0) return BorrowRequestStatus.PENDING;

  const total = items.length;
  const pending = items.filter((i) => i.status === BorrowItemStatus.PENDING).length;
  const approved = items.filter((i) => i.status === BorrowItemStatus.APPROVED).length;
  const dispatched = items.filter((i) => i.status === BorrowItemStatus.DISPATCHED).length;
  const returned = items.filter((i) => i.status === BorrowItemStatus.RETURNED).length;
  const rejected = items.filter((i) => i.status === BorrowItemStatus.REJECTED).length;

  if (rejected === total) return BorrowRequestStatus.REJECTED;
  if (pending === 0 && approved === 0 && dispatched === 0 && returned > 0) {
    return BorrowRequestStatus.RETURNED;
  }
  if (dispatched > 0) return BorrowRequestStatus.DISPATCHED;
  if (approved > 0 && (pending > 0 || rejected > 0 || returned > 0)) {
    return BorrowRequestStatus.PARTIALLY_APPROVED;
  }
  if (approved === total) return BorrowRequestStatus.APPROVED;
  if (pending > 0 && (rejected > 0 || returned > 0)) {
    return BorrowRequestStatus.PARTIALLY_APPROVED;
  }
  return BorrowRequestStatus.PENDING;
}

export interface RequestSummary {
  total: number;
  pending: number;
  approved: number;
  dispatched: number;
  returned: number;
  rejected: number;
  approvedOrFurther: number;
  status: BorrowRequestStatus;
  statusText: string;
  isCompleted: boolean;
  canUserCancel: boolean;
  hasOverdue: boolean;
  approvedDate?: string;
  dispatchedDate?: string;
  returnedDate?: string;
}

function pickEarliestDate(dates: (string | undefined)[]): string | undefined {
  const valid = dates
    .map((d) => normalizeIsoDate(d))
    .filter((d): d is string => Boolean(d))
    .sort();
  return valid[0];
}

function pickLatestDate(dates: (string | undefined)[]): string | undefined {
  const valid = dates
    .map((d) => normalizeIsoDate(d))
    .filter((d): d is string => Boolean(d))
    .sort();
  return valid[valid.length - 1];
}

export function getRequestSummary(
  request: BorrowRequest,
  todayIso: string
): RequestSummary {
  const items = request.items;
  const total = items.length;
  const pending = items.filter((i) => i.status === BorrowItemStatus.PENDING).length;
  const approved = items.filter((i) => i.status === BorrowItemStatus.APPROVED).length;
  const dispatched = items.filter((i) => i.status === BorrowItemStatus.DISPATCHED).length;
  const returned = items.filter((i) => i.status === BorrowItemStatus.RETURNED).length;
  const rejected = items.filter((i) => i.status === BorrowItemStatus.REJECTED).length;
  const approvedOrFurther = approved + dispatched + returned;

  const status = deriveRequestStatus(items);
  const isCompleted = total > 0 && pending === 0 && approved === 0 && dispatched === 0;
  const canUserCancel = total > 0 && pending === total;
  const hasOverdue = items.some((i) => isItemOverdue(request.dueDate, i.status, todayIso));

  let statusText = 'รออนุมัติ';
  if (total === 0) {
    statusText = 'ไม่มีรายการอุปกรณ์';
  } else if (rejected === total) {
    statusText = 'ไม่อนุมัติทั้งใบ';
  } else if (isCompleted) {
    statusText =
      rejected > 0
        ? `คืนครบแล้ว ${returned}/${total} ชิ้น (ไม่อนุมัติ ${rejected} ชิ้น)`
        : `คืนครบแล้ว (${returned}/${total} ชิ้น)`;
  } else if (dispatched > 0) {
    const parts: string[] = [];
    if (approved > 0) parts.push(`รอรับ ${approved}`);
    if (pending > 0) parts.push(`รออนุมัติ ${pending}`);
    if (returned > 0) parts.push(`คืนแล้ว ${returned}`);
    if (rejected > 0) parts.push(`ไม่อนุมัติ ${rejected}`);
    const prefix = hasOverdue ? 'เกินกำหนดคืน' : 'กำลังยืม';
    statusText =
      parts.length > 0
        ? `${prefix} ${dispatched}/${total} ชิ้น (${parts.join(', ')})`
        : `${prefix} ${dispatched}/${total} ชิ้น`;
  } else if (approved > 0 && pending > 0) {
    statusText = `อนุมัติแล้ว ${approved}/${total} ชิ้น (รออนุมัติ ${pending} ชิ้น)`;
  } else if (approved > 0 && rejected > 0) {
    statusText = `อนุมัติแล้ว ${approved}/${total} ชิ้น (ไม่อนุมัติ ${rejected} ชิ้น) · รอรับของ`;
  } else if (approved === total) {
    statusText = `อนุมัติแล้ว · รอรับของ (${approved}/${total} ชิ้น)`;
  } else if (pending > 0 && rejected > 0) {
    statusText = `รออนุมัติ ${pending}/${total} ชิ้น (ไม่อนุมัติ ${rejected} ชิ้น)`;
  } else {
    statusText = `รออนุมัติ (${pending} ชิ้น)`;
  }

  const approvedDate =
    pickEarliestDate(items.map((i) => i.approvedDate)) ??
    normalizeIsoDate(request.approvedDate);
  const dispatchedDate =
    pickEarliestDate(items.map((i) => i.dispatchedDate)) ??
    normalizeIsoDate(request.dispatchedDate);
  const returnedDate = isCompleted
    ? pickLatestDate(items.map((i) => i.returnedDate)) ??
      normalizeIsoDate(request.returnedDate)
    : undefined;

  return {
    total,
    pending,
    approved,
    dispatched,
    returned,
    rejected,
    approvedOrFurther,
    status,
    statusText,
    isCompleted,
    canUserCancel,
    hasOverdue,
    approvedDate,
    dispatchedDate,
    returnedDate,
  };
}

export interface QueueConflictResult {
  hasConflict: boolean;
  reason?: string;
  conflictingRequestCode?: string;
}

export function checkEquipmentQueueConflict(
  equipmentList: EquipmentItem[],
  allRequests: BorrowRequest[],
  equipmentId: string,
  borrowDate: string,
  dueDate: string,
  excludeItemId?: string
): QueueConflictResult {
  const eq = equipmentList.find((e) => e.id === equipmentId);
  if (!eq) {
    return { hasConflict: true, reason: 'ไม่พบข้อมูลอุปกรณ์นี้ในคลัง' };
  }
  if (eq.status !== EquipmentStatus.AVAILABLE) {
    const statusThai =
      eq.status === EquipmentStatus.BORROWED
        ? 'กำลังถูกยืมอยู่'
        : eq.status === EquipmentStatus.MAINTENANCE
          ? 'อยู่ระหว่างซ่อมบำรุง'
          : 'ชำรุด';
    return {
      hasConflict: true,
      reason: `อุปกรณ์ ${eq.code} ไม่ว่าง (สถานะปัจจุบัน: ${statusThai})`,
    };
  }

  for (const req of allRequests) {
    for (const item of req.items) {
      if (item.id === excludeItemId) continue;
      if (item.equipmentId !== equipmentId) continue;

      if (item.status === BorrowItemStatus.DISPATCHED) {
        return {
          hasConflict: true,
          conflictingRequestCode: req.requestCode,
          reason: `อุปกรณ์ ${eq.code} กำลังถูกยืมและยังไม่คืน (ใบคำขอ ${req.requestCode})`,
        };
      }

      if (
        item.status === BorrowItemStatus.APPROVED &&
        datesOverlap(req.borrowDate, req.dueDate, borrowDate, dueDate)
      ) {
        return {
          hasConflict: true,
          conflictingRequestCode: req.requestCode,
          reason: `อุปกรณ์ ${eq.code} มีคิวอนุมัติคาบเกี่ยวในช่วงวันที่ดังกล่าว (ใบคำขอ ${req.requestCode})`,
        };
      }
    }
  }

  return { hasConflict: false };
}

export type RequestFilterType =
  | 'all'
  | 'pending'
  | 'approved'
  | 'dispatched'
  | 'returned'
  | 'rejected';

export function filterRequests(
  requests: BorrowRequest[],
  query: string,
  statusFilter: RequestFilterType,
  todayIso: string
): BorrowRequest[] {
  const q = query.trim().toLowerCase();
  return requests.filter((req) => {
    const summary = getRequestSummary(req, todayIso);
    if (statusFilter === 'pending' && summary.pending === 0) return false;
    if (statusFilter === 'approved' && summary.approved === 0) return false;
    if (statusFilter === 'dispatched' && summary.dispatched === 0) return false;
    if (statusFilter === 'returned' && !(summary.isCompleted && summary.returned > 0)) {
      return false;
    }
    if (statusFilter === 'rejected' && summary.rejected === 0) return false;

    if (!q) return true;
    const itemMatch = req.items.some(
      (item) =>
        item.equipmentName.toLowerCase().includes(q) ||
        item.equipmentCode.toLowerCase().includes(q) ||
        item.equipmentCategory.toLowerCase().includes(q)
    );
    return (
      req.requestCode.toLowerCase().includes(q) ||
      req.borrowerName.toLowerCase().includes(q) ||
      req.department.toLowerCase().includes(q) ||
      req.usageLocation.toLowerCase().includes(q) ||
      req.purpose.toLowerCase().includes(q) ||
      itemMatch
    );
  });
}

export function getUserActiveRequests(
  requests: BorrowRequest[],
  userId: string,
  todayIso: string
): BorrowRequest[] {
  return requests.filter(
    (req) => req.borrowerId === userId && !getRequestSummary(req, todayIso).isCompleted
  );
}

export function getUserHistoryRequests(
  requests: BorrowRequest[],
  userId: string,
  todayIso: string
): BorrowRequest[] {
  return requests.filter(
    (req) => req.borrowerId === userId && getRequestSummary(req, todayIso).isCompleted
  );
}

export function getAdminHistoryRequests(
  requests: BorrowRequest[],
  todayIso: string
): BorrowRequest[] {
  return requests.filter((req) => getRequestSummary(req, todayIso).isCompleted);
}

export function computeUserStats(
  requests: BorrowRequest[],
  userId: string,
  todayIso: string
) {
  const userRequests = requests.filter((r) => r.borrowerId === userId);
  let pendingItems = 0;
  let awaitingPickupItems = 0;
  let activeDispatchedItems = 0;
  let overdueItems = 0;
  let returnedRequests = 0;

  for (const req of userRequests) {
    const summary = getRequestSummary(req, todayIso);
    pendingItems += summary.pending;
    awaitingPickupItems += summary.approved;
    activeDispatchedItems += summary.dispatched;
    if (summary.hasOverdue) {
      overdueItems += req.items.filter((i) =>
        isItemOverdue(req.dueDate, i.status, todayIso)
      ).length;
    }
    if (summary.isCompleted && summary.returned > 0) {
      returnedRequests += 1;
    }
  }

  return {
    pendingItems,
    awaitingPickupItems,
    activeDispatchedItems,
    overdueItems,
    returnedRequests,
    activeRequestCount: userRequests.filter((r) => !getRequestSummary(r, todayIso).isCompleted)
      .length,
    totalRequestCount: userRequests.length,
  };
}

export function computeAdminStats(
  equipment: EquipmentItem[],
  requests: BorrowRequest[],
  todayIso: string
) {
  const totalEquipment = equipment.length;
  const availableEquipment = equipment.filter(
    (e) => e.status === EquipmentStatus.AVAILABLE
  ).length;
  const borrowedEquipment = equipment.filter(
    (e) => e.status === EquipmentStatus.BORROWED
  ).length;
  const maintenanceEquipment = equipment.filter(
    (e) =>
      e.status === EquipmentStatus.MAINTENANCE || e.status === EquipmentStatus.DAMAGED
  ).length;

  let pendingRequests = 0;
  let awaitingPickupCount = 0;
  let activeLoans = 0;
  let overdueLoans = 0;

  for (const req of requests) {
    const summary = getRequestSummary(req, todayIso);
    if (summary.pending > 0) pendingRequests += 1;
    awaitingPickupCount += summary.approved;
    activeLoans += summary.dispatched;
    overdueLoans += req.items.filter((i) =>
      isItemOverdue(req.dueDate, i.status, todayIso)
    ).length;
  }

  return {
    totalEquipment,
    availableEquipment,
    borrowedEquipment,
    maintenanceEquipment,
    pendingRequests,
    awaitingPickupCount,
    activeLoans,
    overdueLoans,
  };
}

export interface DueAlertItem {
  request: BorrowRequest;
  item: BorrowRequestItem;
  daysDiff: number;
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

export function computeDashboardAnalytics(
  equipment: EquipmentItem[],
  requests: BorrowRequest[],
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

  const dueAlerts: DueAlertItem[] = [];
  for (const request of requests) {
    const daysDiff = diffIsoDays(request.dueDate, todayIso);
    if (daysDiff === null || daysDiff > dueSoonThresholdDays) continue;
    for (const item of request.items) {
      if (item.status !== BorrowItemStatus.DISPATCHED) continue;
      dueAlerts.push({
        request,
        item,
        daysDiff,
        severity: daysDiff < 0 ? 'overdue' : 'due_soon',
      });
    }
  }
  dueAlerts.sort((a, b) => a.daysDiff - b.daysDiff);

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

export function generateNextRequestCode(requests: BorrowRequest[]): string {
  const maxNum = requests.reduce((max, req) => {
    const match = req.requestCode.match(/-(\d+)$/);
    const num = match ? Number(match[1]) : 0;
    return Math.max(max, num);
  }, 0);
  return `AV-2569-${String(maxNum + 1).padStart(3, '0')}`;
}

export function createBorrowRequestSubmission(
  state: AppState,
  payload: {
    user: UserAccount;
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
    todayIso: string;
  }
): AppState {
  const uniqueIds = Array.from(new Set(payload.equipmentIds));
  const selectedEquipment = state.equipment.filter(
    (item) =>
      uniqueIds.includes(item.id) && item.status === EquipmentStatus.AVAILABLE
  );
  if (selectedEquipment.length === 0) return state;

  const requestId = `req-${Date.now()}`;
  const requestCode = generateNextRequestCode(state.requests);
  const items: BorrowRequestItem[] = selectedEquipment.map((eq) => ({
    id: `item-${Date.now()}-${eq.code.toLowerCase()}`,
    requestId,
    equipmentId: eq.id,
    equipmentCode: eq.code,
    equipmentName: eq.name,
    equipmentCategory: eq.category,
    equipmentLocation: eq.location,
    status: BorrowItemStatus.PENDING,
  }));

  const newRequest: BorrowRequest = {
    id: requestId,
    requestCode,
    borrowerId: payload.user.id,
    borrowerName: payload.user.name,
    department: payload.user.department,
    phone: payload.phone || payload.user.phone,
    usageLocation: payload.usageLocation.trim(),
    borrowDate: payload.borrowDate,
    dueDate: payload.dueDate,
    purpose: payload.purpose.trim(),
    status: BorrowRequestStatus.PENDING,
    createdAt: payload.todayIso,
    items,
  };

  return {
    ...state,
    requests: [newRequest, ...state.requests],
  };
}

export function approveRequestItemInState(
  state: AppState,
  requestId: string,
  itemId: string,
  adminName: string,
  todayIso: string
): { state: AppState; error?: string } {
  const req = state.requests.find((r) => r.id === requestId);
  const item = req?.items.find((i) => i.id === itemId);
  if (!req || !item || item.status !== BorrowItemStatus.PENDING) {
    return { state, error: 'รายการนี้ไม่ได้อยู่ในสถานะรออนุมัติ' };
  }

  const conflict = checkEquipmentQueueConflict(
    state.equipment,
    state.requests,
    item.equipmentId,
    req.borrowDate,
    req.dueDate,
    item.id
  );
  if (conflict.hasConflict) {
    return { state, error: conflict.reason };
  }

  const nextRequests = state.requests.map((r) => {
    if (r.id !== requestId) return r;
    const nextItems = r.items.map((i) =>
      i.id === itemId
        ? {
            ...i,
            status: BorrowItemStatus.APPROVED,
            approvedDate: todayIso,
            approvedBy: adminName,
            rejectReason: undefined,
          }
        : i
    );
    return {
      ...r,
      status: deriveRequestStatus(nextItems),
      approvedDate: r.approvedDate ?? todayIso,
      approvedBy: adminName,
      items: nextItems,
    };
  });

  return { state: { ...state, requests: nextRequests } };
}

export function rejectRequestItemInState(
  state: AppState,
  requestId: string,
  itemId: string,
  adminName: string,
  reason: string
): AppState {
  const cleanReason = reason.trim() || 'ไม่อนุมัติโดยเจ้าหน้าที่';
  return {
    ...state,
    requests: state.requests.map((r) => {
      if (r.id !== requestId) return r;
      const nextItems = r.items.map((i) =>
        i.id === itemId && i.status === BorrowItemStatus.PENDING
          ? {
              ...i,
              status: BorrowItemStatus.REJECTED,
              approvedBy: adminName,
              rejectReason: cleanReason,
            }
          : i
      );
      return {
        ...r,
        status: deriveRequestStatus(nextItems),
        items: nextItems,
      };
    }),
  };
}

export function dispatchRequestItemInState(
  state: AppState,
  requestId: string,
  itemId: string,
  adminName: string,
  todayIso: string
): { state: AppState; error?: string } {
  const req = state.requests.find((r) => r.id === requestId);
  const item = req?.items.find((i) => i.id === itemId);
  if (!req || !item || item.status !== BorrowItemStatus.APPROVED) {
    return { state, error: 'รายการนี้ยังไม่ได้รับการอนุมัติหรือจ่ายของไปแล้ว' };
  }

  const conflict = checkEquipmentQueueConflict(
    state.equipment,
    state.requests,
    item.equipmentId,
    req.borrowDate,
    req.dueDate,
    item.id
  );
  if (conflict.hasConflict) {
    return { state, error: conflict.reason };
  }

  const nextEquipment = state.equipment.map((eq) =>
    eq.id === item.equipmentId
      ? {
          ...eq,
          status: EquipmentStatus.BORROWED,
          borrowCount: (eq.borrowCount ?? 0) + 1,
        }
      : eq
  );

  const nextRequests = state.requests.map((r) => {
    if (r.id !== requestId) return r;
    const nextItems = r.items.map((i) =>
      i.id === itemId
        ? {
            ...i,
            status: BorrowItemStatus.DISPATCHED,
            dispatchedDate: todayIso,
            dispatchedBy: adminName,
          }
        : i
    );
    return {
      ...r,
      status: deriveRequestStatus(nextItems),
      dispatchedDate: r.dispatchedDate ?? todayIso,
      dispatchedBy: adminName,
      items: nextItems,
    };
  });

  return { state: { ...state, equipment: nextEquipment, requests: nextRequests } };
}

export function returnRequestItemInState(
  state: AppState,
  requestId: string,
  itemId: string,
  returnedDate: string,
  condition: ReturnCondition,
  note?: string
): AppState {
  const req = state.requests.find((r) => r.id === requestId);
  const item = req?.items.find((i) => i.id === itemId);
  if (!req || !item || item.status !== BorrowItemStatus.DISPATCHED) return state;

  const nextEquipmentStatus =
    condition === ReturnCondition.NEEDS_REPAIR
      ? EquipmentStatus.DAMAGED
      : EquipmentStatus.AVAILABLE;

  const nextEquipment = state.equipment.map((eq) =>
    eq.id === item.equipmentId ? { ...eq, status: nextEquipmentStatus } : eq
  );

  const nextRequests = state.requests.map((r) => {
    if (r.id !== requestId) return r;
    const nextItems = r.items.map((i) =>
      i.id === itemId
        ? {
            ...i,
            status: BorrowItemStatus.RETURNED,
            returnedDate,
            returnCondition: condition,
            returnNote: note?.trim() || undefined,
          }
        : i
    );
    const nextStatus = deriveRequestStatus(nextItems);
    return {
      ...r,
      status: nextStatus,
      returnedDate: nextStatus === BorrowRequestStatus.RETURNED ? returnedDate : r.returnedDate,
      items: nextItems,
    };
  });

  return { ...state, equipment: nextEquipment, requests: nextRequests };
}

export function cancelBorrowRequestInState(
  state: AppState,
  requestId: string,
  userId: string,
  todayIso: string
): AppState {
  const target = state.requests.find((r) => r.id === requestId);
  if (
    !target ||
    target.borrowerId !== userId ||
    !getRequestSummary(target, todayIso).canUserCancel
  ) {
    return state;
  }
  return {
    ...state,
    requests: state.requests.filter((r) => r.id !== requestId),
  };
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const ITEM_STATUS_THAI: Record<BorrowItemStatus, string> = {
  [BorrowItemStatus.PENDING]: 'รออนุมัติ',
  [BorrowItemStatus.APPROVED]: 'อนุมัติแล้ว (รอรับของ)',
  [BorrowItemStatus.DISPATCHED]: 'จ่ายของแล้ว (กำลังยืม)',
  [BorrowItemStatus.RETURNED]: 'คืนแล้ว',
  [BorrowItemStatus.REJECTED]: 'ไม่อนุมัติ',
};

const EQUIPMENT_STATUS_THAI: Record<EquipmentStatus, string> = {
  [EquipmentStatus.AVAILABLE]: 'ว่าง',
  [EquipmentStatus.BORROWED]: 'ถูกยืม',
  [EquipmentStatus.MAINTENANCE]: 'ซ่อมบำรุง',
  [EquipmentStatus.DAMAGED]: 'ชำรุด',
};

export function requestsHistoryToCsv(requests: BorrowRequest[]): string {
  const headers = [
    'เลขที่ใบคำขอ',
    'รหัสครุภัณฑ์',
    'ชื่ออุปกรณ์',
    'ผู้ยืม',
    'หน่วยงาน',
    'เบอร์โทร (ภายใน)',
    'สถานที่ใช้งาน',
    'วันที่ขอยืม',
    'วันที่อนุมัติ',
    'วันที่รับของ (จ่ายของ)',
    'กำหนดคืน',
    'วันที่คืนจริง',
    'สถานะรายการ',
    'สภาพเมื่อคืน',
    'เหตุผลไม่อนุมัติ / หมายเหตุ',
    'วัตถุประสงค์',
  ];

  const rows: string[] = [];
  for (const req of requests) {
    for (const item of req.items) {
      rows.push(
        [
          req.requestCode,
          item.equipmentCode,
          item.equipmentName,
          req.borrowerName,
          req.department,
          req.phone,
          req.usageLocation,
          formatThaiDate(req.borrowDate),
          formatThaiDate(item.approvedDate ?? req.approvedDate),
          formatThaiDate(item.dispatchedDate ?? req.dispatchedDate),
          formatThaiDate(req.dueDate),
          formatThaiDate(item.returnedDate),
          ITEM_STATUS_THAI[item.status],
          item.returnCondition ?? '-',
          item.rejectReason ?? item.returnNote ?? '-',
          req.purpose,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function equipmentReportToCsv(equipment: EquipmentItem[]): string {
  const headers = [
    'หมวดหมู่',
    'รหัสครุภัณฑ์',
    'ชื่ออุปกรณ์',
    'Serial Number',
    'สถานที่จัดเก็บ',
    'สถานะ',
    'จำนวนครั้งที่ถูกยืม',
    'รายละเอียด / สเปกคร่าวๆ',
    'อุปกรณ์ประกอบ',
  ];
  const sorted = [...equipment].sort(
    (a, b) => a.category.localeCompare(b.category) || a.code.localeCompare(b.code)
  );
  const rows = sorted.map((eq) =>
    [
      eq.category,
      eq.code,
      eq.name,
      eq.serialNumber || '-',
      eq.location,
      EQUIPMENT_STATUS_THAI[eq.status],
      String(eq.borrowCount ?? 0),
      eq.description || '-',
      eq.accessories || '-',
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function periodRequestsReportToCsv(requests: BorrowRequest[]): string {
  return requestsHistoryToCsv(requests);
}

export function awaitingPickupReportToCsv(requests: BorrowRequest[]): string {
  const headers = [
    'เลขที่ใบคำขอ',
    'รหัสครุภัณฑ์',
    'ชื่ออุปกรณ์',
    'ผู้ยืม',
    'หน่วยงาน',
    'เบอร์โทร',
    'สถานที่ใช้งาน',
    'วันที่ขอยืม',
    'วันที่อนุมัติ',
    'กำหนดคืน',
  ];
  const rows: string[] = [];
  for (const req of requests) {
    for (const item of req.items) {
      if (item.status !== BorrowItemStatus.APPROVED) continue;
      rows.push(
        [
          req.requestCode,
          item.equipmentCode,
          item.equipmentName,
          req.borrowerName,
          req.department,
          req.phone,
          req.usageLocation,
          formatThaiDate(req.borrowDate),
          formatThaiDate(item.approvedDate ?? req.approvedDate),
          formatThaiDate(req.dueDate),
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function outstandingLoansReportToCsv(
  requests: BorrowRequest[],
  todayIso: string
): string {
  const headers = [
    'เลขที่ใบคำขอ',
    'รหัสครุภัณฑ์',
    'ชื่ออุปกรณ์',
    'ผู้ยืม',
    'หน่วยงาน',
    'เบอร์โทร',
    'สถานที่ใช้งาน',
    'วันที่รับของ (จ่ายของ)',
    'กำหนดคืน',
    'สถานะกำหนดคืน',
  ];
  const rows: string[] = [];
  for (const req of requests) {
    for (const item of req.items) {
      if (item.status !== BorrowItemStatus.DISPATCHED) continue;
      const overdue = isItemOverdue(req.dueDate, item.status, todayIso);
      const diff = diffIsoDays(req.dueDate, todayIso);
      const overdueText =
        overdue && diff !== null
          ? `เกินกำหนด ${Math.abs(diff)} วัน`
          : 'ยังไม่เกินกำหนด';
      rows.push(
        [
          req.requestCode,
          item.equipmentCode,
          item.equipmentName,
          req.borrowerName,
          req.department,
          req.phone,
          req.usageLocation,
          formatThaiDate(item.dispatchedDate ?? req.dispatchedDate),
          formatThaiDate(req.dueDate),
          overdueText,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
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
