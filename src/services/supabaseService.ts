import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  BorrowItemStatus,
  BorrowRequest,
  BorrowRequestItem,
  BorrowRequestStatus,
  CategoryItem,
  EquipmentItem,
  EquipmentStatus,
  ReturnCondition,
  UserAccount,
  UserRole,
} from '../types/equipment';
import {
  datesOverlap,
  deriveRequestStatus,
  normalizeIsoDate,
} from '../utils/borrowLogic';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      'ยังไม่ได้ตั้งค่าการเชื่อมต่อ Supabase (กรุณากำหนด VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY)'
    );
  }
  return supabase;
}

export function translateSupabaseError(error: unknown, fallbackMessage: string): string {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';

  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง';
  }
  if (lower.includes('email not confirmed')) {
    return 'กรุณายืนยันอีเมลในกล่องจดหมายของคุณก่อนเข้าสู่ระบบ';
  }
  if (lower.includes('user already registered') || lower.includes('already exists')) {
    return 'อีเมลนี้ถูกใช้งานในระบบแล้ว กรุณาเข้าสู่ระบบ';
  }
  if (lower.includes('password should be at least')) {
    return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'บัญชีของคุณไม่มีสิทธิ์ดำเนินการนี้ กรุณาติดต่อผู้ดูแลระบบ';
  }
  if (
    (lower.includes('borrow_requests') || lower.includes('borrow_request_items')) &&
    (lower.includes('does not exist') || lower.includes('schema cache'))
  ) {
    return 'โครงสร้างตาราง borrow_requests / borrow_request_items ในฐานข้อมูลยังไม่เป็นเวอร์ชันล่าสุด กรุณารันไฟล์ supabase_schema.sql ใน Supabase SQL Editor';
  }
  if (lower.includes('duplicate key')) {
    if (
      lower.includes('asset_code') ||
      lower.includes('equipment_code') ||
      lower.includes('equipment_asset')
    ) {
      return 'รหัสครุภัณฑ์นี้มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น';
    }
    if (lower.includes('request_code')) {
      return 'รหัสคำขอยืมซ้ำในระบบ กรุณาลองส่งคำขอใหม่อีกครั้ง';
    }
    if (lower.includes('email')) {
      return 'อีเมลนี้ถูกใช้งานในระบบแล้ว กรุณาใช้อีเมลอื่น';
    }
    if (lower.includes('code')) {
      return 'รหัสข้อมูลนี้มีอยู่ในระบบแล้ว กรุณาตรวจสอบอีกครั้ง';
    }
  }
  return msg || fallbackMessage;
}

interface RawCategoryRow {
  id: string | number;
  category_name?: string | null;
  name?: string | null;
  description?: string | null;
}

interface RawEquipmentRow {
  id: string | number;
  asset_code?: string | null;
  code?: string | null;
  name?: string | null;
  serial_number?: string | null;
  category_id?: string | number | null;
  storage_location?: string | null;
  location?: string | null;
  status?: string | null;
  borrow_count?: number | null;
  description?: string | null;
  accessories?: string | null;
  categories?: RawCategoryRow | RawCategoryRow[] | null;
}

interface RawUserRow {
  id: string;
  full_name?: string | null;
  name?: string | null;
  email?: string | null;
  department?: string | null;
  phone?: string | null;
  role?: string | null;
}

interface RawBorrowRequestItemRow {
  id: string | number;
  request_id: string | number;
  equipment_id: string | number;
  status: string;
  approved_at?: string | null;
  approved_by?: string | null;
  reject_reason?: string | null;
  dispatched_at?: string | null;
  dispatched_by?: string | null;
  actual_return_date?: string | null;
  return_condition?: string | null;
  admin_return_note?: string | null;
  equipment?: RawEquipmentRow | RawEquipmentRow[] | null;
}

interface RawBorrowRequestRow {
  id: string | number;
  request_code?: string | null;
  user_id?: string | null;
  location?: string | null;
  usage_location?: string | null;
  purpose?: string | null;
  borrow_date: string;
  return_due_date?: string | null;
  due_date?: string | null;
  status?: string | null;
  approved_at?: string | null;
  approved_by?: string | null;
  dispatched_at?: string | null;
  dispatched_by?: string | null;
  actual_return_date?: string | null;
  reject_reason?: string | null;
  created_at?: string | null;
  users?: RawUserRow | RawUserRow[] | null;
  borrow_request_items?: RawBorrowRequestItemRow[] | null;
}

interface RawLegacyBorrowRecordRow {
  id: string | number;
  request_code?: string | null;
  user_id?: string | null;
  equipment_id: string | number;
  location?: string | null;
  purpose?: string | null;
  borrow_date: string;
  return_due_date?: string | null;
  actual_return_date?: string | null;
  status: string;
  return_condition?: string | null;
  admin_return_note?: string | null;
  created_at?: string | null;
  equipment?: RawEquipmentRow | RawEquipmentRow[] | null;
  users?: RawUserRow | RawUserRow[] | null;
}

export function parseDbId(id: string | number): string | number {
  const str = String(id).trim();
  return /^\d+$/.test(str) ? Number(str) : str;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

export function normalizeEquipmentStatus(raw: unknown): EquipmentStatus {
  const value = String(raw ?? '').trim().toLowerCase();
  if (
    value === EquipmentStatus.AVAILABLE ||
    value === 'ว่าง' ||
    value === 'พร้อมใช้งาน' ||
    value === 'ready'
  ) {
    return EquipmentStatus.AVAILABLE;
  }
  if (
    value === EquipmentStatus.BORROWED ||
    value === 'in_use' ||
    value === 'ถูกยืม' ||
    value === 'กำลังถูกยืม' ||
    value === 'ใช้งานอยู่'
  ) {
    return EquipmentStatus.BORROWED;
  }
  if (
    value === EquipmentStatus.MAINTENANCE ||
    value === 'ซ่อมบำรุง' ||
    value === 'ส่งซ่อม'
  ) {
    return EquipmentStatus.MAINTENANCE;
  }
  if (value === EquipmentStatus.DAMAGED || value === 'ชำรุด') {
    return EquipmentStatus.DAMAGED;
  }
  return EquipmentStatus.AVAILABLE;
}

export function normalizeBorrowItemStatus(raw: unknown): BorrowItemStatus {
  const value = String(raw ?? '').trim().toLowerCase();
  if (value === BorrowItemStatus.PENDING || value === 'รออนุมัติ') {
    return BorrowItemStatus.PENDING;
  }
  if (value === BorrowItemStatus.APPROVED || value === 'อนุมัติแล้ว') {
    return BorrowItemStatus.APPROVED;
  }
  if (
    value === BorrowItemStatus.DISPATCHED ||
    value === 'active' ||
    value === 'return_pending' ||
    value === 'borrowed' ||
    value === 'จ่ายของแล้ว' ||
    value === 'กำลังยืม'
  ) {
    return BorrowItemStatus.DISPATCHED;
  }
  if (value === BorrowItemStatus.RETURNED || value === 'คืนแล้ว') {
    return BorrowItemStatus.RETURNED;
  }
  if (value === BorrowItemStatus.REJECTED || value === 'ไม่อนุมัติ') {
    return BorrowItemStatus.REJECTED;
  }
  return BorrowItemStatus.PENDING;
}

export function mapCategoryRow(row: RawCategoryRow): CategoryItem {
  const categoryName = String(row.category_name ?? row.name ?? '').trim();
  return {
    id: String(row.id),
    name: categoryName || `หมวดหมู่ ${String(row.id)}`,
    description: row.description ? String(row.description) : undefined,
  };
}

export function mapUserRow(row: RawUserRow): UserAccount {
  const displayName = (row.full_name ?? row.name ?? '').trim();
  return {
    id: row.id,
    name: displayName || (row.email ?? 'ผู้ใช้งาน'),
    email: row.email ?? '',
    department: row.department ?? '',
    phone: row.phone ?? '',
    role: row.role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.USER,
  };
}

export function mapEquipmentRow(row: RawEquipmentRow): EquipmentItem {
  const categoryRel = unwrapSingle(row.categories);
  const categoryName = String(
    categoryRel?.category_name ?? categoryRel?.name ?? ''
  ).trim();
  return {
    id: String(row.id),
    code: String(row.asset_code ?? row.code ?? '').trim() || '-',
    name: String(row.name ?? '').trim() || '-',
    serialNumber: row.serial_number ? String(row.serial_number).trim() : '',
    categoryId:
      row.category_id !== null && row.category_id !== undefined
        ? String(row.category_id)
        : undefined,
    category: categoryName || 'ไม่ระบุหมวดหมู่',
    location: String(row.storage_location ?? row.location ?? '').trim() || '-',
    status: normalizeEquipmentStatus(row.status),
    borrowCount: typeof row.borrow_count === 'number' ? row.borrow_count : 0,
    description: row.description ? String(row.description) : '',
    accessories: row.accessories ? String(row.accessories) : '',
  };
}

export function mapBorrowRequestItemRow(
  row: RawBorrowRequestItemRow
): BorrowRequestItem {
  const eq = unwrapSingle(row.equipment);
  const cat = eq ? unwrapSingle(eq.categories) : null;
  const categoryName = String(cat?.category_name ?? cat?.name ?? '').trim();

  return {
    id: String(row.id),
    requestId: String(row.request_id),
    equipmentId: String(row.equipment_id),
    equipmentCode: String(eq?.asset_code ?? eq?.code ?? '').trim() || '-',
    equipmentName: String(eq?.name ?? '').trim() || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentCategory: categoryName || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentLocation: String(eq?.storage_location ?? eq?.location ?? '').trim() || '-',
    status: normalizeBorrowItemStatus(row.status),
    approvedDate: normalizeIsoDate(row.approved_at),
    approvedBy: row.approved_by ? String(row.approved_by).trim() || undefined : undefined,
    rejectReason: row.reject_reason
      ? String(row.reject_reason).trim() || undefined
      : undefined,
    dispatchedDate: normalizeIsoDate(row.dispatched_at),
    dispatchedBy: row.dispatched_by
      ? String(row.dispatched_by).trim() || undefined
      : undefined,
    returnedDate: normalizeIsoDate(row.actual_return_date),
    returnCondition: row.return_condition
      ? (row.return_condition as ReturnCondition)
      : undefined,
    returnNote: row.admin_return_note
      ? String(row.admin_return_note).trim() || undefined
      : undefined,
  };
}

export function mapBorrowRequestRow(row: RawBorrowRequestRow): BorrowRequest {
  const borrower = unwrapSingle(row.users);
  const borrowerName = (borrower?.full_name ?? borrower?.name ?? '').trim() || '-';
  const items = (row.borrow_request_items ?? []).map(mapBorrowRequestItemRow);
  const derivedStatus =
    items.length > 0
      ? deriveRequestStatus(items)
      : ((row.status as BorrowRequestStatus) || BorrowRequestStatus.PENDING);

  return {
    id: String(row.id),
    requestCode: String(row.request_code ?? ''),
    borrowerId: String(row.user_id ?? ''),
    borrowerName,
    department: borrower?.department ?? '-',
    phone: borrower?.phone ?? '-',
    usageLocation: String(row.location ?? row.usage_location ?? '').trim() || '-',
    borrowDate: normalizeIsoDate(row.borrow_date) ?? String(row.borrow_date ?? ''),
    dueDate:
      normalizeIsoDate(row.return_due_date ?? row.due_date) ??
      String(row.return_due_date ?? row.due_date ?? ''),
    purpose: String(row.purpose ?? ''),
    status: derivedStatus,
    createdAt: normalizeIsoDate(row.created_at),
    approvedDate: normalizeIsoDate(row.approved_at),
    approvedBy: row.approved_by ? String(row.approved_by).trim() || undefined : undefined,
    dispatchedDate: normalizeIsoDate(row.dispatched_at),
    dispatchedBy: row.dispatched_by
      ? String(row.dispatched_by).trim() || undefined
      : undefined,
    returnedDate: normalizeIsoDate(row.actual_return_date),
    rejectReason: row.reject_reason
      ? String(row.reject_reason).trim() || undefined
      : undefined,
    items,
  };
}

function mapLegacyRecordToRequest(row: RawLegacyBorrowRecordRow): BorrowRequest {
  const eq = unwrapSingle(row.equipment);
  const cat = eq ? unwrapSingle(eq.categories) : null;
  const borrower = unwrapSingle(row.users);
  const status = normalizeBorrowItemStatus(row.status);
  const item: BorrowRequestItem = {
    id: String(row.id),
    requestId: String(row.id),
    equipmentId: String(row.equipment_id),
    equipmentCode: String(eq?.asset_code ?? eq?.code ?? '').trim() || '-',
    equipmentName: String(eq?.name ?? '').trim() || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentCategory:
      String(cat?.category_name ?? cat?.name ?? '').trim() || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentLocation: String(eq?.storage_location ?? eq?.location ?? '').trim() || '-',
    status,
    returnedDate: normalizeIsoDate(row.actual_return_date),
    returnCondition: row.return_condition
      ? (row.return_condition as ReturnCondition)
      : undefined,
    returnNote:
      status !== BorrowItemStatus.REJECTED && row.admin_return_note
        ? String(row.admin_return_note).trim()
        : undefined,
    rejectReason:
      status === BorrowItemStatus.REJECTED && row.admin_return_note
        ? String(row.admin_return_note).trim()
        : undefined,
  };
  return {
    id: String(row.id),
    requestCode: String(row.request_code ?? ''),
    borrowerId: String(row.user_id ?? ''),
    borrowerName: (borrower?.full_name ?? borrower?.name ?? '').trim() || '-',
    department: borrower?.department ?? '-',
    phone: borrower?.phone ?? '-',
    usageLocation: String(row.location ?? '').trim() || '-',
    borrowDate: normalizeIsoDate(row.borrow_date) ?? String(row.borrow_date ?? ''),
    dueDate:
      normalizeIsoDate(row.return_due_date) ?? String(row.return_due_date ?? ''),
    purpose: String(row.purpose ?? ''),
    status: deriveRequestStatus([item]),
    createdAt: normalizeIsoDate(row.created_at),
    returnedDate: item.returnedDate,
    items: [item],
  };
}

export function buildBorrowRequestInsertPayload(params: {
  userId: string;
  location: string;
  purpose: string;
  borrowDate: string;
  dueDate: string;
}) {
  return {
    request_code: null,
    user_id: params.userId,
    location: params.location.trim(),
    purpose: params.purpose.trim(),
    borrow_date: params.borrowDate,
    return_due_date: params.dueDate,
    status: BorrowRequestStatus.PENDING,
  };
}

export function buildBorrowRequestItemInsertRows(
  requestId: string,
  equipmentIds: string[]
) {
  const uniqueIds = Array.from(new Set(equipmentIds));
  return uniqueIds.map((eqId) => ({
    request_id: requestId,
    equipment_id: parseDbId(eqId),
    status: BorrowItemStatus.PENDING,
  }));
}

export function buildRegisterUserRow(payload: {
  id: string;
  email: string;
  name: string;
  department: string;
  phone: string;
}) {
  return {
    id: payload.id,
    email: payload.email.trim(),
    full_name: payload.name.trim(),
    department: payload.department.trim(),
    phone: payload.phone.trim(),
    role: UserRole.USER,
  };
}

export function buildFallbackUserRowFromAuth(
  authUser: Pick<User, 'id' | 'email' | 'user_metadata'>,
  fallbackEmail = ''
) {
  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const resolvedEmail = (authUser.email ?? fallbackEmail).trim();
  const metaFullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : typeof meta.name === 'string' && meta.name.trim()
        ? meta.name.trim()
        : '';
  const emailPrefix = resolvedEmail.includes('@')
    ? resolvedEmail.split('@')[0].trim()
    : '';
  const resolvedDept =
    typeof meta.department === 'string' && meta.department.trim()
      ? meta.department.trim()
      : 'ไม่ระบุหน่วยงาน';
  const resolvedPhone =
    typeof meta.phone === 'string' && meta.phone.trim()
      ? meta.phone.trim()
      : '-';

  return {
    id: authUser.id,
    email: resolvedEmail,
    full_name: metaFullName || emailPrefix || 'ผู้ใช้งานระบบ',
    department: resolvedDept,
    phone: resolvedPhone,
    role: UserRole.USER,
  };
}

export function isGoogleAuthUser(
  authUser: Pick<User, 'app_metadata' | 'identities'>
): boolean {
  const provider = authUser.app_metadata?.provider;
  if (provider === 'google') return true;
  if (Array.isArray(authUser.identities)) {
    return authUser.identities.some((identity) => identity.provider === 'google');
  }
  return false;
}

function isMissingColumnError(error: unknown, columnName: string): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  const lower = msg.toLowerCase();
  return (
    lower.includes(columnName.toLowerCase()) &&
    (lower.includes('column') || lower.includes('schema cache'))
  );
}

function isMissingTableError(error: unknown, tableName: string): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  const lower = msg.toLowerCase();
  return (
    lower.includes(tableName.toLowerCase()) &&
    (lower.includes('does not exist') ||
      lower.includes('schema cache') ||
      lower.includes('could not find the table'))
  );
}

function isMissingFullNameColumnError(error: unknown): boolean {
  return isMissingColumnError(error, 'full_name');
}

export function isUuidTypeSyntaxError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  return msg.toLowerCase().includes('invalid input syntax for type uuid');
}

async function upsertUserRow(row: {
  id: string;
  email: string;
  full_name: string;
  department: string;
  phone: string;
  role: UserRole;
}): Promise<UserAccount> {
  const client = requireSupabase();
  const primary = await client
    .from('users')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single();

  if (!primary.error && primary.data) {
    return mapUserRow(primary.data as RawUserRow);
  }

  if (primary.error && isMissingFullNameColumnError(primary.error)) {
    const legacyFallback = await client
      .from('users')
      .upsert(
        {
          id: row.id,
          email: row.email,
          name: row.full_name,
          department: row.department,
          phone: row.phone,
          role: row.role,
        },
        { onConflict: 'id' }
      )
      .select('*')
      .single();

    if (!legacyFallback.error && legacyFallback.data) {
      return mapUserRow(legacyFallback.data as RawUserRow);
    }
    throw new Error(
      translateSupabaseError(legacyFallback.error, 'ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้')
    );
  }

  throw new Error(
    translateSupabaseError(primary.error, 'ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้')
  );
}

export async function fetchUserProfile(
  authUserId: string,
  email?: string
): Promise<UserAccount | null> {
  const client = requireSupabase();
  const { data: byId, error: byIdError } = await client
    .from('users')
    .select('*')
    .eq('id', authUserId)
    .maybeSingle();

  if (byIdError) {
    throw new Error(translateSupabaseError(byIdError, 'ไม่สามารถโหลดข้อมูลบัญชีผู้ใช้ได้'));
  }
  if (byId) {
    return mapUserRow(byId as RawUserRow);
  }

  const cleanEmail = email?.trim();
  if (cleanEmail) {
    const { data: byEmail, error: byEmailError } = await client
      .from('users')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (byEmailError) {
      throw new Error(
        translateSupabaseError(byEmailError, 'ไม่สามารถโหลดข้อมูลบัญชีผู้ใช้ได้')
      );
    }
    if (byEmail) {
      return mapUserRow(byEmail as RawUserRow);
    }
  }

  return null;
}

export function isIncompleteUserProfile(
  profile: Pick<UserAccount, 'department' | 'phone'>
): boolean {
  const dept = (profile.department ?? '').trim();
  const phone = (profile.phone ?? '').trim();
  const invalidDept =
    !dept ||
    dept === '-' ||
    dept === 'รอระบุหน่วยงาน' ||
    dept === 'ไม่ระบุหน่วยงาน';
  const invalidPhone =
    !phone || phone === '-' || phone.replace(/\D/g, '').length < 3;
  return invalidDept || invalidPhone;
}

export async function ensureUserProfileFromAuth(
  authUser: User
): Promise<UserAccount | null> {
  const existing = await fetchUserProfile(authUser.id, authUser.email);
  if (existing) {
    if (isGoogleAuthUser(authUser) && isIncompleteUserProfile(existing)) {
      return null;
    }
    return existing;
  }

  if (isGoogleAuthUser(authUser)) {
    return null;
  }

  const fallbackRow = buildFallbackUserRowFromAuth(authUser);
  return upsertUserRow(fallbackRow);
}

export async function upsertOwnUserProfile(payload: {
  id: string;
  email: string;
  name: string;
  department: string;
  phone: string;
}): Promise<UserAccount> {
  const client = requireSupabase();
  const { data: existing, error: fetchError } = await client
    .from('users')
    .select('id, role')
    .eq('id', payload.id)
    .maybeSingle();

  if (fetchError) {
    throw new Error(translateSupabaseError(fetchError, 'ไม่สามารถตรวจสอบข้อมูลผู้ใช้ได้'));
  }

  if (existing) {
    const updateRes = await client
      .from('users')
      .update({
        email: payload.email.trim(),
        full_name: payload.name.trim(),
        department: payload.department.trim(),
        phone: payload.phone.trim(),
      })
      .eq('id', payload.id)
      .select('*')
      .single();

    if (!updateRes.error && updateRes.data) {
      return mapUserRow(updateRes.data as RawUserRow);
    }

    if (updateRes.error && isMissingFullNameColumnError(updateRes.error)) {
      const legacyRes = await client
        .from('users')
        .update({
          email: payload.email.trim(),
          name: payload.name.trim(),
          department: payload.department.trim(),
          phone: payload.phone.trim(),
        })
        .eq('id', payload.id)
        .select('*')
        .single();

      if (!legacyRes.error && legacyRes.data) {
        return mapUserRow(legacyRes.data as RawUserRow);
      }
      throw new Error(
        translateSupabaseError(legacyRes.error, 'ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้')
      );
    }

    throw new Error(
      translateSupabaseError(updateRes.error, 'ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้')
    );
  }

  return upsertUserRow(buildRegisterUserRow(payload));
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ userProfile: UserAccount }> {
  const client = requireSupabase();
  const cleanEmail = email.trim();
  const { data, error } = await client.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถเข้าสู่ระบบได้'));
  }
  if (!data.user) {
    throw new Error('ไม่พบข้อมูลผู้ใช้งานหลังเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง');
  }

  const existing = await fetchUserProfile(
    data.user.id,
    data.user.email ?? cleanEmail
  );
  if (existing) {
    return { userProfile: existing };
  }

  const created = await upsertUserRow(
    buildFallbackUserRowFromAuth(data.user, cleanEmail)
  );
  return { userProfile: created };
}

export async function signUpWithEmail(payload: {
  name: string;
  email: string;
  password: string;
  department: string;
  phone: string;
}): Promise<UserAccount> {
  const client = requireSupabase();
  const cleanEmail = payload.email.trim();
  const cleanName = payload.name.trim();
  const cleanDepartment = payload.department.trim();
  const cleanPhone = payload.phone.trim();

  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: payload.password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        full_name: cleanName,
        name: cleanName,
        department: cleanDepartment,
        phone: cleanPhone,
      },
    },
  });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถสมัครสมาชิกได้'));
  }
  if (!data.user) {
    throw new Error('ไม่สามารถสร้างบัญชีผู้ใช้งานได้ กรุณาลองใหม่อีกครั้ง');
  }

  const row = buildRegisterUserRow({
    id: data.user.id,
    email: data.user.email ?? cleanEmail,
    name: cleanName,
    department: cleanDepartment,
    phone: cleanPhone,
  });

  if (data.session) {
    return upsertUserRow(row);
  }

  try {
    const profile = await upsertUserRow(row);
    try {
      await client.auth.signInWithPassword({
        email: cleanEmail,
        password: payload.password,
      });
    } catch {
      // Ignore if email confirmation blocks immediate password session
    }
    return profile;
  } catch (upsertErr) {
    const signInAttempt = await client.auth.signInWithPassword({
      email: cleanEmail,
      password: payload.password,
    });
    if (!signInAttempt.error && signInAttempt.data.user) {
      return upsertUserRow(row);
    }
    throw upsertErr instanceof Error
      ? upsertErr
      : new Error('ไม่สามารถบันทึกข้อมูลผู้ใช้งานลงฐานข้อมูลได้');
  }
}

export async function signInWithGoogleOAuth() {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้'));
  }
}

export async function sendPasswordReset(email: string) {
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: window.location.origin,
  });
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้'));
  }
}

export async function signOutSupabase() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถออกจากระบบได้'));
  }
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดหมวดหมู่อุปกรณ์ได้'));
  }
  return (data ?? []).map((row) => mapCategoryRow(row as unknown as RawCategoryRow));
}

export async function fetchEquipment(): Promise<EquipmentItem[]> {
  const client = requireSupabase();
  const primary = await client
    .from('equipment')
    .select('*, categories(category_name)')
    .order('id', { ascending: true });

  if (!primary.error) {
    return (primary.data ?? []).map((row) =>
      mapEquipmentRow(row as unknown as RawEquipmentRow)
    );
  }

  if (isMissingColumnError(primary.error, 'category_name')) {
    const fallback = await client
      .from('equipment')
      .select('*, categories(*)')
      .order('id', { ascending: true });

    if (fallback.error) {
      throw new Error(
        translateSupabaseError(fallback.error, 'ไม่สามารถโหลดรายการอุปกรณ์ได้')
      );
    }
    return (fallback.data ?? []).map((row) =>
      mapEquipmentRow(row as unknown as RawEquipmentRow)
    );
  }

  throw new Error(translateSupabaseError(primary.error, 'ไม่สามารถโหลดรายการอุปกรณ์ได้'));
}

export async function fetchAllUsers(): Promise<UserAccount[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('users')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดรายชื่อผู้ใช้งานได้'));
  }
  return (data ?? []).map((row) => mapUserRow(row as RawUserRow));
}

export async function updateUserRoleInDb(
  targetUserId: string,
  nextRole: UserRole
): Promise<UserAccount> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('users')
    .update({ role: nextRole })
    .eq('id', targetUserId)
    .select('*')
    .single();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถอัปเดตสิทธิ์ผู้ใช้งานได้'));
  }
  return mapUserRow(data as RawUserRow);
}

export const BORROW_REQUEST_SELECT =
  'id, request_code, user_id, location, purpose, borrow_date, return_due_date, status, approved_at, approved_by, dispatched_at, dispatched_by, actual_return_date, reject_reason, created_at, users!user_id(*), borrow_request_items(id, request_id, equipment_id, status, approved_at, approved_by, reject_reason, dispatched_at, dispatched_by, actual_return_date, return_condition, admin_return_note, equipment!equipment_id(*, categories(*)))';

export async function fetchBorrowRequests(user: UserAccount): Promise<BorrowRequest[]> {
  const client = requireSupabase();
  let query = client
    .from('borrow_requests')
    .select(BORROW_REQUEST_SELECT)
    .order('created_at', { ascending: false });

  if (user.role !== UserRole.ADMIN) {
    query = query.eq('user_id', user.id);
  }

  const { data, error } = await query;
  if (!error) {
    return (data ?? []).map((row) =>
      mapBorrowRequestRow(row as unknown as RawBorrowRequestRow)
    );
  }

  // Graceful read-only fallback if DB migration for borrow_requests hasn't been executed yet
  if (isMissingTableError(error, 'borrow_requests')) {
    let legacyQuery = client
      .from('borrow_records')
      .select(
        'id, request_code, user_id, equipment_id, location, purpose, borrow_date, return_due_date, actual_return_date, status, return_condition, admin_return_note, created_at, equipment!equipment_id(*, categories(*)), users!user_id(*)'
      )
      .order('created_at', { ascending: false });
    if (user.role !== UserRole.ADMIN) {
      legacyQuery = legacyQuery.eq('user_id', user.id);
    }
    const legacy = await legacyQuery;
    if (!legacy.error) {
      return (legacy.data ?? []).map((row) =>
        mapLegacyRecordToRequest(row as unknown as RawLegacyBorrowRecordRow)
      );
    }
  }

  throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดรายการคำขอยืม-คืนได้'));
}

async function resolveCategoryId(
  categoryName: string,
  preferredId?: string,
  categories: CategoryItem[] = []
): Promise<string> {
  if (preferredId && categories.some((c) => String(c.id) === String(preferredId))) {
    return preferredId;
  }
  const matched = categories.find((c) => c.name === categoryName);
  if (matched) return matched.id;

  const client = requireSupabase();
  const { data: existingByCatName, error: errByCatName } = await client
    .from('categories')
    .select('id')
    .eq('category_name', categoryName)
    .maybeSingle();

  if (!errByCatName && existingByCatName?.id !== undefined) {
    return String(existingByCatName.id);
  }

  const { data: existingByName } = await client
    .from('categories')
    .select('id')
    .eq('name', categoryName)
    .maybeSingle();

  if (existingByName?.id !== undefined) return String(existingByName.id);

  const insertPrimary = await client
    .from('categories')
    .insert({ category_name: categoryName })
    .select('id')
    .single();

  if (!insertPrimary.error && insertPrimary.data) {
    return String(insertPrimary.data.id);
  }

  if (insertPrimary.error && isMissingColumnError(insertPrimary.error, 'category_name')) {
    const insertLegacy = await client
      .from('categories')
      .insert({ name: categoryName })
      .select('id')
      .single();

    if (!insertLegacy.error && insertLegacy.data) {
      return String(insertLegacy.data.id);
    }
    throw new Error(
      translateSupabaseError(insertLegacy.error, 'ไม่พบหมวดหมู่อุปกรณ์ในฐานข้อมูล')
    );
  }

  throw new Error(
    translateSupabaseError(insertPrimary.error, 'ไม่พบหมวดหมู่อุปกรณ์ในฐานข้อมูล')
  );
}

export async function createEquipmentInDb(
  item: Omit<EquipmentItem, 'id'>,
  categories: CategoryItem[]
): Promise<EquipmentItem> {
  const client = requireSupabase();
  const categoryId = await resolveCategoryId(item.category, item.categoryId, categories);
  const parsedCategoryId = /^\d+$/.test(categoryId) ? Number(categoryId) : categoryId;

  const primary = await client
    .from('equipment')
    .insert({
      asset_code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      serial_number: (item.serialNumber ?? '').trim() || null,
      category_id: parsedCategoryId,
      storage_location: item.location.trim(),
      status: item.status,
      borrow_count: item.borrowCount ?? 0,
      description: item.description.trim(),
      accessories: item.accessories.trim(),
    })
    .select('*, categories(*)')
    .single();

  if (!primary.error && primary.data) {
    return mapEquipmentRow(primary.data as unknown as RawEquipmentRow);
  }

  if (
    primary.error &&
    (isMissingColumnError(primary.error, 'description') ||
      isMissingColumnError(primary.error, 'accessories'))
  ) {
    const compact = await client
      .from('equipment')
      .insert({
        asset_code: item.code.trim().toUpperCase(),
        name: item.name.trim(),
        serial_number: (item.serialNumber ?? '').trim() || null,
        category_id: parsedCategoryId,
        storage_location: item.location.trim(),
        status: item.status,
        borrow_count: item.borrowCount ?? 0,
      })
      .select('*, categories(*)')
      .single();

    if (!compact.error && compact.data) {
      return mapEquipmentRow(compact.data as unknown as RawEquipmentRow);
    }
    throw new Error(
      translateSupabaseError(compact.error, 'ไม่สามารถเพิ่มอุปกรณ์ลงฐานข้อมูลได้')
    );
  }

  throw new Error(
    translateSupabaseError(primary.error, 'ไม่สามารถเพิ่มอุปกรณ์ลงฐานข้อมูลได้')
  );
}

export async function updateEquipmentInDb(
  item: EquipmentItem,
  categories: CategoryItem[]
): Promise<EquipmentItem> {
  const client = requireSupabase();
  const categoryId = await resolveCategoryId(item.category, item.categoryId, categories);
  const parsedCategoryId = parseDbId(categoryId);
  const parsedEquipmentId = parseDbId(item.id);

  const primary = await client
    .from('equipment')
    .update({
      asset_code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      serial_number: (item.serialNumber ?? '').trim() || null,
      category_id: parsedCategoryId,
      storage_location: item.location.trim(),
      status: item.status,
      description: item.description.trim(),
      accessories: item.accessories.trim(),
    })
    .eq('id', parsedEquipmentId)
    .select('*, categories(*)')
    .single();

  if (!primary.error && primary.data) {
    return mapEquipmentRow(primary.data as unknown as RawEquipmentRow);
  }

  if (
    primary.error &&
    (isMissingColumnError(primary.error, 'description') ||
      isMissingColumnError(primary.error, 'accessories'))
  ) {
    const compact = await client
      .from('equipment')
      .update({
        asset_code: item.code.trim().toUpperCase(),
        name: item.name.trim(),
        serial_number: (item.serialNumber ?? '').trim() || null,
        category_id: parsedCategoryId,
        storage_location: item.location.trim(),
        status: item.status,
      })
      .eq('id', parsedEquipmentId)
      .select('*, categories(*)')
      .single();

    if (!compact.error && compact.data) {
      return mapEquipmentRow(compact.data as unknown as RawEquipmentRow);
    }
    throw new Error(
      translateSupabaseError(compact.error, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้')
    );
  }

  throw new Error(
    translateSupabaseError(primary.error, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้')
  );
}

export async function deleteEquipmentInDb(equipmentId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('equipment')
    .delete()
    .eq('id', parseDbId(equipmentId));
  if (error) {
    throw new Error(
      translateSupabaseError(
        error,
        'ไม่สามารถลบอุปกรณ์ได้ (อาจมีประวัติการยืม-คืนอ้างอิงอยู่)'
      )
    );
  }
}

export async function createBorrowRequestInDb(payload: {
  user: UserAccount;
  equipmentIds: string[];
  usageLocation: string;
  borrowDate: string;
  dueDate: string;
  purpose: string;
}): Promise<string> {
  const client = requireSupabase();
  const headerPayload = buildBorrowRequestInsertPayload({
    userId: payload.user.id,
    location: payload.usageLocation,
    purpose: payload.purpose,
    borrowDate: payload.borrowDate,
    dueDate: payload.dueDate,
  });

  const { data: createdReq, error: reqError } = await client
    .from('borrow_requests')
    .insert(headerPayload)
    .select('id, request_code')
    .single();

  if (reqError || !createdReq) {
    throw new Error(translateSupabaseError(reqError, 'ไม่สามารถสร้างใบคำขอยืมอุปกรณ์ได้'));
  }

  const requestId = String(createdReq.id);
  const childRows = buildBorrowRequestItemInsertRows(requestId, payload.equipmentIds);

  const { error: itemsError } = await client
    .from('borrow_request_items')
    .insert(childRows);

  if (itemsError) {
    // Roll back orphan master request row
    await client.from('borrow_requests').delete().eq('id', requestId);
    throw new Error(
      translateSupabaseError(itemsError, 'ไม่สามารถบันทึกรายการอุปกรณ์ในใบคำขอได้')
    );
  }

  return String(createdReq.request_code ?? '');
}

export async function cancelBorrowRequestInDb(
  requestId: string,
  userId: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('borrow_requests')
    .delete()
    .eq('id', parseDbId(requestId))
    .eq('user_id', userId)
    .eq('status', BorrowRequestStatus.PENDING);

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถยกเลิกใบคำขอยืมได้'));
  }
}

async function verifyEquipmentNoConflictInDb(params: {
  equipmentId: string;
  equipmentCode: string;
  borrowDate: string;
  dueDate: string;
  excludeItemId: string;
}): Promise<string> {
  const client = requireSupabase();
  const parsedEqId = parseDbId(params.equipmentId);

  // 1. Check live equipment status in inventory
  const { data: eqRow, error: eqErr } = await client
    .from('equipment')
    .select('id, status')
    .eq('id', parsedEqId)
    .maybeSingle();

  if (eqErr) {
    throw new Error(translateSupabaseError(eqErr, 'ไม่สามารถตรวจสอบสถานะอุปกรณ์ได้'));
  }
  if (!eqRow || normalizeEquipmentStatus(eqRow.status) !== EquipmentStatus.AVAILABLE) {
    throw new Error(
      `อุปกรณ์ ${params.equipmentCode} ไม่ว่างในคลัง (อาจถูกจ่ายให้ผู้ใช้งานอื่นหรือส่งซ่อมอยู่)`
    );
  }

  // 2. Check overlapping approved or unreturned dispatched items
  const { data: activeItems, error: activeErr } = await client
    .from('borrow_request_items')
    .select('id, status, borrow_requests!request_id(request_code, borrow_date, return_due_date)')
    .eq('equipment_id', parsedEqId)
    .in('status', [BorrowItemStatus.APPROVED, BorrowItemStatus.DISPATCHED]);

  if (activeErr) {
    throw new Error(translateSupabaseError(activeErr, 'ไม่สามารถตรวจสอบคิวอุปกรณ์ได้'));
  }

  for (const row of activeItems ?? []) {
    if (String(row.id) === String(params.excludeItemId)) continue;
    const parent = unwrapSingle(
      row.borrow_requests as
        | { request_code?: string; borrow_date?: string; return_due_date?: string }
        | { request_code?: string; borrow_date?: string; return_due_date?: string }[]
        | null
    );
    const otherCode = parent?.request_code ? ` (${parent.request_code})` : '';

    if (normalizeBorrowItemStatus(row.status) === BorrowItemStatus.DISPATCHED) {
      throw new Error(
        `ไม่สามารถดำเนินการได้: อุปกรณ์ ${params.equipmentCode} กำลังถูกยืมและยังไม่คืน${otherCode}`
      );
    }

    if (
      normalizeBorrowItemStatus(row.status) === BorrowItemStatus.APPROVED &&
      parent?.borrow_date &&
      parent?.return_due_date &&
      datesOverlap(
        parent.borrow_date,
        parent.return_due_date,
        params.borrowDate,
        params.dueDate
      )
    ) {
      throw new Error(
        `ไม่สามารถดำเนินการได้: อุปกรณ์ ${params.equipmentCode} มีคิวอนุมัติคาบเกี่ยวในช่วงวันที่ดังกล่าว${otherCode}`
      );
    }
  }

  return String(eqRow.status);
}

async function syncParentBorrowRequestInDb(
  requestId: string,
  extra?: {
    approvedAt?: string;
    approvedBy?: string;
    approvedById?: string;
    dispatchedAt?: string;
    dispatchedBy?: string;
    dispatchedById?: string;
    actualReturnDate?: string;
    rejectReason?: string;
  }
): Promise<void> {
  const client = requireSupabase();
  const { data: childRows, error } = await client
    .from('borrow_request_items')
    .select('id, request_id, equipment_id, status, approved_at, dispatched_at, actual_return_date')
    .eq('request_id', parseDbId(requestId));

  if (error || !childRows) return;

  const mapped: BorrowRequestItem[] = childRows.map((c) => ({
    id: String(c.id),
    requestId: String(c.request_id),
    equipmentId: String(c.equipment_id),
    equipmentCode: '',
    equipmentName: '',
    equipmentCategory: '',
    equipmentLocation: '',
    status: normalizeBorrowItemStatus(c.status),
    approvedDate: normalizeIsoDate(c.approved_at),
    dispatchedDate: normalizeIsoDate(c.dispatched_at),
    returnedDate: normalizeIsoDate(c.actual_return_date),
  }));

  const nextStatus = deriveRequestStatus(mapped);
  const updatePatch: Record<string, unknown> = { status: nextStatus };

  if (extra?.approvedAt) updatePatch.approved_at = extra.approvedAt;
  if (extra?.approvedBy) updatePatch.approved_by = extra.approvedBy;
  if (extra?.dispatchedAt) updatePatch.dispatched_at = extra.dispatchedAt;
  if (extra?.dispatchedBy) updatePatch.dispatched_by = extra.dispatchedBy;
  if (extra?.rejectReason) updatePatch.reject_reason = extra.rejectReason;
  if (nextStatus === BorrowRequestStatus.RETURNED && extra?.actualReturnDate) {
    updatePatch.actual_return_date = extra.actualReturnDate;
  }

  const primary = await client
    .from('borrow_requests')
    .update(updatePatch)
    .eq('id', parseDbId(requestId));

  if (primary.error && isUuidTypeSyntaxError(primary.error)) {
    const uuidSafePatch: Record<string, unknown> = { ...updatePatch };
    if ('approved_by' in uuidSafePatch) {
      uuidSafePatch.approved_by = extra?.approvedById ?? null;
    }
    if ('dispatched_by' in uuidSafePatch) {
      uuidSafePatch.dispatched_by = extra?.dispatchedById ?? null;
    }
    await client
      .from('borrow_requests')
      .update(uuidSafePatch)
      .eq('id', parseDbId(requestId));
  }
}

export async function approveRequestItemInDb(
  request: BorrowRequest,
  item: BorrowRequestItem,
  adminName: string,
  todayIso: string,
  adminId?: string
): Promise<void> {
  const client = requireSupabase();
  await verifyEquipmentNoConflictInDb({
    equipmentId: item.equipmentId,
    equipmentCode: item.equipmentCode,
    borrowDate: request.borrowDate,
    dueDate: request.dueDate,
    excludeItemId: item.id,
  });

  const runUpdate = (actorValue: string | null) =>
    client
      .from('borrow_request_items')
      .update({
        status: BorrowItemStatus.APPROVED,
        approved_at: todayIso,
        approved_by: actorValue,
        reject_reason: null,
      })
      .eq('id', parseDbId(item.id))
      .eq('status', BorrowItemStatus.PENDING)
      .select('id')
      .maybeSingle();

  let { data, error } = await runUpdate(adminName);
  if (error && isUuidTypeSyntaxError(error)) {
    const retry = await runUpdate(adminId ?? null);
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถอนุมัติรายการอุปกรณ์ได้'));
  }
  if (!data) {
    throw new Error('รายการนี้ถูกดำเนินการไปแล้วหรือถูกยกเลิก');
  }

  await syncParentBorrowRequestInDb(request.id, {
    approvedAt: request.approvedDate ?? todayIso,
    approvedBy: adminName,
    approvedById: adminId,
  });
}

export async function approveEntireRequestInDb(
  request: BorrowRequest,
  adminName: string,
  todayIso: string,
  adminId?: string
): Promise<void> {
  const pendingItems = request.items.filter(
    (item) => item.status === BorrowItemStatus.PENDING
  );
  if (pendingItems.length === 0) {
    throw new Error('ไม่มีรายการที่รออนุมัติในใบคำขอนี้');
  }

  // Validate ALL pending items before approving any item
  for (const item of pendingItems) {
    await verifyEquipmentNoConflictInDb({
      equipmentId: item.equipmentId,
      equipmentCode: item.equipmentCode,
      borrowDate: request.borrowDate,
      dueDate: request.dueDate,
      excludeItemId: item.id,
    });
  }

  const client = requireSupabase();
  const pendingIds = pendingItems.map((i) => parseDbId(i.id));
  const runUpdate = (actorValue: string | null) =>
    client
      .from('borrow_request_items')
      .update({
        status: BorrowItemStatus.APPROVED,
        approved_at: todayIso,
        approved_by: actorValue,
        reject_reason: null,
      })
      .in('id', pendingIds)
      .eq('status', BorrowItemStatus.PENDING);

  let { error } = await runUpdate(adminName);
  if (error && isUuidTypeSyntaxError(error)) {
    const retry = await runUpdate(adminId ?? null);
    error = retry.error;
  }

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถอนุมัติใบคำขอทั้งใบได้'));
  }

  await syncParentBorrowRequestInDb(request.id, {
    approvedAt: request.approvedDate ?? todayIso,
    approvedBy: adminName,
    approvedById: adminId,
  });
}

export async function rejectRequestItemInDb(
  request: BorrowRequest,
  itemId: string,
  adminName: string,
  reason: string,
  adminId?: string
): Promise<void> {
  const client = requireSupabase();
  const cleanReason = reason.trim() || 'ไม่อนุมัติโดยเจ้าหน้าที่';
  const runUpdate = (actorValue: string | null) =>
    client
      .from('borrow_request_items')
      .update({
        status: BorrowItemStatus.REJECTED,
        approved_by: actorValue,
        reject_reason: cleanReason,
      })
      .eq('id', parseDbId(itemId))
      .eq('status', BorrowItemStatus.PENDING);

  let { error } = await runUpdate(adminName);
  if (error && isUuidTypeSyntaxError(error)) {
    const retry = await runUpdate(adminId ?? null);
    error = retry.error;
  }

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถปฏิเสธรายการอุปกรณ์ได้'));
  }

  await syncParentBorrowRequestInDb(request.id);
}

export async function rejectEntireRequestInDb(
  request: BorrowRequest,
  adminName: string,
  reason: string,
  adminId?: string
): Promise<void> {
  const pendingItems = request.items.filter(
    (item) => item.status === BorrowItemStatus.PENDING
  );
  if (pendingItems.length === 0) return;

  const client = requireSupabase();
  const cleanReason = reason.trim() || 'ไม่อนุมัติโดยเจ้าหน้าที่';
  const pendingIds = pendingItems.map((i) => parseDbId(i.id));

  const runUpdate = (actorValue: string | null) =>
    client
      .from('borrow_request_items')
      .update({
        status: BorrowItemStatus.REJECTED,
        approved_by: actorValue,
        reject_reason: cleanReason,
      })
      .in('id', pendingIds)
      .eq('status', BorrowItemStatus.PENDING);

  let { error } = await runUpdate(adminName);
  if (error && isUuidTypeSyntaxError(error)) {
    const retry = await runUpdate(adminId ?? null);
    error = retry.error;
  }

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถปฏิเสธใบคำขอได้'));
  }

  await syncParentBorrowRequestInDb(request.id, {
    approvedBy: adminName,
    approvedById: adminId,
    rejectReason: cleanReason,
  });
}

export async function dispatchRequestItemInDb(
  request: BorrowRequest,
  item: BorrowRequestItem,
  adminName: string,
  todayIso: string,
  adminId?: string
): Promise<void> {
  const client = requireSupabase();
  const liveEqStatus = await verifyEquipmentNoConflictInDb({
    equipmentId: item.equipmentId,
    equipmentCode: item.equipmentCode,
    borrowDate: request.borrowDate,
    dueDate: request.dueDate,
    excludeItemId: item.id,
  });

  const parsedEqId = parseDbId(item.equipmentId);
  const { data: claimedEq, error: claimErr } = await client
    .from('equipment')
    .update({ status: EquipmentStatus.BORROWED })
    .eq('id', parsedEqId)
    .eq('status', liveEqStatus)
    .select('id')
    .maybeSingle();

  if (claimErr) {
    throw new Error(translateSupabaseError(claimErr, 'ไม่สามารถอัปเดตสถานะอุปกรณ์ได้'));
  }
  if (!claimedEq) {
    throw new Error(`อุปกรณ์ ${item.equipmentCode} ถูกจ่ายให้ผู้อื่นไปแล้ว`);
  }

  const runUpdate = (actorValue: string | null) =>
    client
      .from('borrow_request_items')
      .update({
        status: BorrowItemStatus.DISPATCHED,
        dispatched_at: todayIso,
        dispatched_by: actorValue,
      })
      .eq('id', parseDbId(item.id))
      .eq('status', BorrowItemStatus.APPROVED)
      .select('id')
      .maybeSingle();

  let { data: updatedItem, error: itemErr } = await runUpdate(adminName);
  if (itemErr && isUuidTypeSyntaxError(itemErr)) {
    const retry = await runUpdate(adminId ?? null);
    updatedItem = retry.data;
    itemErr = retry.error;
  }

  if (itemErr || !updatedItem) {
    await client
      .from('equipment')
      .update({ status: liveEqStatus })
      .eq('id', parsedEqId);
    throw new Error(
      itemErr
        ? translateSupabaseError(itemErr, 'ไม่สามารถบันทึกการจ่ายของได้')
        : 'รายการนี้ถูกจ่ายของไปแล้วหรือไม่อยู่ในสถานะรอรับของ'
    );
  }

  await syncParentBorrowRequestInDb(request.id, {
    dispatchedAt: request.dispatchedDate ?? todayIso,
    dispatchedBy: adminName,
    dispatchedById: adminId,
  });
}

export async function dispatchEntireRequestInDb(
  request: BorrowRequest,
  adminName: string,
  todayIso: string,
  adminId?: string
): Promise<void> {
  const approvedItems = request.items.filter(
    (item) => item.status === BorrowItemStatus.APPROVED
  );
  if (approvedItems.length === 0) {
    throw new Error('ไม่มีรายการที่รอจ่ายของในใบคำขอนี้');
  }

  for (const item of approvedItems) {
    await dispatchRequestItemInDb(request, item, adminName, todayIso, adminId);
  }
}

export async function confirmReturnItemInDb(
  request: BorrowRequest,
  item: BorrowRequestItem,
  returnedDate: string,
  condition: ReturnCondition,
  note: string
): Promise<void> {
  const client = requireSupabase();
  const { error: itemError } = await client
    .from('borrow_request_items')
    .update({
      status: BorrowItemStatus.RETURNED,
      actual_return_date: returnedDate,
      return_condition: condition,
      admin_return_note: note.trim() || null,
    })
    .eq('id', parseDbId(item.id))
    .eq('status', BorrowItemStatus.DISPATCHED);

  if (itemError) {
    throw new Error(translateSupabaseError(itemError, 'ไม่สามารถบันทึกการรับคืนอุปกรณ์ได้'));
  }

  const nextEqStatus =
    condition === ReturnCondition.NEEDS_REPAIR
      ? EquipmentStatus.DAMAGED
      : EquipmentStatus.AVAILABLE;

  const { error: eqError } = await client
    .from('equipment')
    .update({ status: nextEqStatus })
    .eq('id', parseDbId(item.equipmentId));

  if (eqError) {
    throw new Error(translateSupabaseError(eqError, 'ไม่สามารถปรับสถานะอุปกรณ์ในคลังได้'));
  }

  await syncParentBorrowRequestInDb(request.id, {
    actualReturnDate: returnedDate,
  });
}
