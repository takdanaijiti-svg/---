import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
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
import { generateNextRequestCode } from '../utils/borrowLogic';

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
  if (lower.includes('duplicate key') && lower.includes('code')) {
    return 'รหัสครุภัณฑ์นี้มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น';
  }
  return msg || fallbackMessage;
}

interface RawCategoryRow {
  id: string;
  name: string;
  description?: string | null;
}

interface RawEquipmentRow {
  id: string;
  code: string;
  name: string;
  category_id: string;
  location: string;
  status: string;
  description?: string | null;
  accessories?: string | null;
  categories?: RawCategoryRow | RawCategoryRow[] | null;
}

interface RawUserRow {
  id: string;
  name: string;
  email: string;
  department: string;
  phone: string;
  role: string;
}

interface RawBorrowRecordRow {
  id: string;
  request_code: string;
  equipment_id: string;
  borrower_id: string;
  usage_location: string;
  borrow_date: string;
  due_date: string;
  returned_date?: string | null;
  purpose: string;
  status: string;
  user_return_note?: string | null;
  return_condition?: string | null;
  return_note?: string | null;
  approved_by?: string | null;
  equipment?: RawEquipmentRow | RawEquipmentRow[] | null;
  borrower?: RawUserRow | RawUserRow[] | null;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? (val[0] ?? null) : val;
}

function mapUserRow(row: RawUserRow): UserAccount {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    department: row.department,
    phone: row.phone,
    role: row.role === UserRole.ADMIN ? UserRole.ADMIN : UserRole.USER,
  };
}

function mapEquipmentRow(row: RawEquipmentRow): EquipmentItem {
  const categoryRel = unwrapSingle(row.categories);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    categoryId: row.category_id,
    category: categoryRel?.name ?? EquipmentCategory.CONFERENCE,
    location: row.location,
    status: (Object.values(EquipmentStatus).includes(row.status as EquipmentStatus)
      ? row.status
      : EquipmentStatus.AVAILABLE) as EquipmentStatus,
    description: row.description ?? '',
    accessories: row.accessories ?? '',
  };
}

function mapBorrowRecordRow(row: RawBorrowRecordRow): BorrowRecord {
  const eq = unwrapSingle(row.equipment);
  const cat = eq ? unwrapSingle(eq.categories) : null;
  const borrower = unwrapSingle(row.borrower);

  return {
    id: row.id,
    requestCode: row.request_code,
    equipmentId: row.equipment_id,
    equipmentCode: eq?.code ?? '-',
    equipmentName: eq?.name ?? 'อุปกรณ์โสตทัศนศึกษา',
    equipmentCategory: cat?.name ?? EquipmentCategory.CONFERENCE,
    equipmentLocation: eq?.location ?? '-',
    borrowerId: row.borrower_id,
    borrowerName: borrower?.name ?? '-',
    department: borrower?.department ?? '-',
    phone: borrower?.phone ?? '-',
    usageLocation: row.usage_location,
    borrowDate: row.borrow_date,
    dueDate: row.due_date,
    returnedDate: row.returned_date ?? undefined,
    purpose: row.purpose,
    status: (Object.values(BorrowStatus).includes(row.status as BorrowStatus)
      ? row.status
      : BorrowStatus.PENDING) as BorrowStatus,
    userReturnNote: row.user_return_note ?? undefined,
    returnCondition: row.return_condition
      ? (row.return_condition as ReturnCondition)
      : undefined,
    returnNote: row.return_note ?? undefined,
    approvedBy: row.approved_by ?? undefined,
  };
}

export async function fetchUserProfile(authUserId: string): Promise<UserAccount | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('users')
    .select('id, name, email, department, phone, role')
    .eq('id', authUserId)
    .maybeSingle();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดข้อมูลบัญชีผู้ใช้ได้'));
  }
  return data ? mapUserRow(data as RawUserRow) : null;
}

export async function ensureUserProfileFromAuth(
  authUser: User
): Promise<UserAccount | null> {
  const existing = await fetchUserProfile(authUser.id);
  if (existing && existing.department.trim() && existing.phone.trim()) {
    return existing;
  }

  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const metaName =
    typeof meta.name === 'string' && meta.name.trim()
      ? meta.name.trim()
      : typeof meta.full_name === 'string' && meta.full_name.trim()
        ? meta.full_name.trim()
        : '';
  const metaDept = typeof meta.department === 'string' ? meta.department.trim() : '';
  const metaPhone = typeof meta.phone === 'string' ? meta.phone.trim() : '';

  if (metaName && metaDept && metaPhone && authUser.email) {
    return upsertOwnUserProfile({
      id: authUser.id,
      email: authUser.email,
      name: metaName,
      department: metaDept,
      phone: metaPhone,
    });
  }

  return null;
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
    const { data, error } = await client
      .from('users')
      .update({
        email: payload.email.trim(),
        name: payload.name.trim(),
        department: payload.department.trim(),
        phone: payload.phone.trim(),
      })
      .eq('id', payload.id)
      .select('id, name, email, department, phone, role')
      .single();

    if (error) {
      throw new Error(translateSupabaseError(error, 'ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้'));
    }
    return mapUserRow(data as RawUserRow);
  }

  const { data, error } = await client
    .from('users')
    .insert({
      id: payload.id,
      email: payload.email.trim(),
      name: payload.name.trim(),
      department: payload.department.trim(),
      phone: payload.phone.trim(),
      role: UserRole.USER,
    })
    .select('id, name, email, department, phone, role')
    .single();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถสร้างข้อมูลโปรไฟล์ผู้ใช้ได้'));
  }
  return mapUserRow(data as RawUserRow);
}

export async function signInWithEmail(email: string, password: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถเข้าสู่ระบบได้'));
  }
  return data;
}

export async function signUpWithEmail(payload: {
  name: string;
  email: string;
  password: string;
  department: string;
  phone: string;
}): Promise<{ needsEmailConfirmation: boolean; userProfile: UserAccount | null }> {
  const client = requireSupabase();
  const { data, error } = await client.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        name: payload.name.trim(),
        department: payload.department.trim(),
        phone: payload.phone.trim(),
      },
    },
  });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถสมัครสมาชิกได้'));
  }

  if (data.session && data.user) {
    const profile = await upsertOwnUserProfile({
      id: data.user.id,
      email: data.user.email ?? payload.email.trim(),
      name: payload.name.trim(),
      department: payload.department.trim(),
      phone: payload.phone.trim(),
    });
    return { needsEmailConfirmation: false, userProfile: profile };
  }

  return { needsEmailConfirmation: true, userProfile: null };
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
    .select('id, name, description')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดหมวดหมู่อุปกรณ์ได้'));
  }
  return (data ?? []).map((row) => ({
    id: String(row.id),
    name: String(row.name),
    description: row.description ? String(row.description) : undefined,
  }));
}

export async function fetchEquipment(): Promise<EquipmentItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('equipment')
    .select('id, code, name, category_id, location, status, description, accessories, categories(id, name)')
    .order('code', { ascending: true });

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดรายการอุปกรณ์ได้'));
  }
  return (data ?? []).map((row) => mapEquipmentRow(row as unknown as RawEquipmentRow));
}

export async function fetchAllUsers(): Promise<UserAccount[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('users')
    .select('id, name, email, department, phone, role')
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
    .select('id, name, email, department, phone, role')
    .single();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถอัปเดตสิทธิ์ผู้ใช้งานได้'));
  }
  return mapUserRow(data as RawUserRow);
}

export async function fetchBorrowRecords(user: UserAccount): Promise<BorrowRecord[]> {
  const client = requireSupabase();
  let query = client
    .from('borrow_records')
    .select(
      'id, request_code, equipment_id, borrower_id, usage_location, borrow_date, due_date, returned_date, purpose, status, user_return_note, return_condition, return_note, approved_by, equipment:equipment_id(id, code, name, location, category_id, categories(id, name)), borrower:borrower_id(id, name, department, phone)'
    )
    .order('created_at', { ascending: false });

  if (user.role !== UserRole.ADMIN) {
    query = query.eq('borrower_id', user.id);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถโหลดประวัติคำขอยืม-คืนได้'));
  }
  return (data ?? []).map((row) => mapBorrowRecordRow(row as unknown as RawBorrowRecordRow));
}

async function resolveCategoryId(
  categoryName: string,
  preferredId?: string,
  categories: CategoryItem[] = []
): Promise<string> {
  if (preferredId && categories.some((c) => c.id === preferredId)) {
    return preferredId;
  }
  const matched = categories.find((c) => c.name === categoryName);
  if (matched) return matched.id;

  const client = requireSupabase();
  const { data: existing } = await client
    .from('categories')
    .select('id')
    .eq('name', categoryName)
    .maybeSingle();

  if (existing?.id) return String(existing.id);

  const { data: inserted, error } = await client
    .from('categories')
    .insert({ name: categoryName })
    .select('id')
    .single();

  if (error || !inserted) {
    throw new Error(translateSupabaseError(error, 'ไม่พบหมวดหมู่อุปกรณ์ในฐานข้อมูล'));
  }
  return String(inserted.id);
}

export async function createEquipmentInDb(
  item: Omit<EquipmentItem, 'id'>,
  categories: CategoryItem[]
): Promise<EquipmentItem> {
  const client = requireSupabase();
  const categoryId = await resolveCategoryId(item.category, item.categoryId, categories);

  const { data, error } = await client
    .from('equipment')
    .insert({
      code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      category_id: categoryId,
      location: item.location.trim(),
      status: item.status,
      description: item.description.trim(),
      accessories: item.accessories.trim(),
    })
    .select('id, code, name, category_id, location, status, description, accessories, categories(id, name)')
    .single();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถเพิ่มอุปกรณ์ลงฐานข้อมูลได้'));
  }
  return mapEquipmentRow(data as unknown as RawEquipmentRow);
}

export async function updateEquipmentInDb(
  item: EquipmentItem,
  categories: CategoryItem[]
): Promise<EquipmentItem> {
  const client = requireSupabase();
  const categoryId = await resolveCategoryId(item.category, item.categoryId, categories);

  const { data, error } = await client
    .from('equipment')
    .update({
      code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      category_id: categoryId,
      location: item.location.trim(),
      status: item.status,
      description: item.description.trim(),
      accessories: item.accessories.trim(),
    })
    .eq('id', item.id)
    .select('id, code, name, category_id, location, status, description, accessories, categories(id, name)')
    .single();

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้'));
  }
  return mapEquipmentRow(data as unknown as RawEquipmentRow);
}

export async function deleteEquipmentInDb(equipmentId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('equipment').delete().eq('id', equipmentId);
  if (error) {
    throw new Error(
      translateSupabaseError(
        error,
        'ไม่สามารถลบอุปกรณ์ได้ (อาจมีประวัติการยืม-คืนอ้างอิงอยู่)'
      )
    );
  }
}

export async function createBorrowRecordsInDb(payload: {
  user: UserAccount;
  equipmentIds: string[];
  usageLocation: string;
  borrowDate: string;
  dueDate: string;
  purpose: string;
}): Promise<void> {
  const client = requireSupabase();
  const { data: existingCodes } = await client
    .from('borrow_records')
    .select('request_code')
    .order('created_at', { ascending: false })
    .limit(100);

  let pseudoRecords: BorrowRecord[] = (existingCodes ?? []).map((r, idx) => ({
    id: String(idx),
    requestCode: String(r.request_code),
    equipmentId: '',
    equipmentCode: '',
    equipmentName: '',
    equipmentCategory: EquipmentCategory.CONFERENCE,
    equipmentLocation: '',
    borrowerId: '',
    borrowerName: '',
    department: '',
    phone: '',
    usageLocation: '',
    borrowDate: '',
    dueDate: '',
    purpose: '',
    status: BorrowStatus.PENDING,
  }));

  const rowsToInsert = payload.equipmentIds.map((eqId) => {
    const requestCode = generateNextRequestCode(pseudoRecords);
    pseudoRecords = [
      {
        id: requestCode,
        requestCode,
        equipmentId: eqId,
        equipmentCode: '',
        equipmentName: '',
        equipmentCategory: EquipmentCategory.CONFERENCE,
        equipmentLocation: '',
        borrowerId: '',
        borrowerName: '',
        department: '',
        phone: '',
        usageLocation: '',
        borrowDate: '',
        dueDate: '',
        purpose: '',
        status: BorrowStatus.PENDING,
      },
      ...pseudoRecords,
    ];
    return {
      request_code: requestCode,
      equipment_id: eqId,
      borrower_id: payload.user.id,
      usage_location: payload.usageLocation,
      borrow_date: payload.borrowDate,
      due_date: payload.dueDate,
      purpose: payload.purpose.trim(),
      status: BorrowStatus.PENDING,
    };
  });

  const { error } = await client.from('borrow_records').insert(rowsToInsert);
  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถส่งคำขอยืมอุปกรณ์ได้'));
  }
}

export async function cancelBorrowRecordInDb(
  recordId: string,
  userId: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('borrow_records')
    .delete()
    .eq('id', recordId)
    .eq('borrower_id', userId)
    .eq('status', BorrowStatus.PENDING);

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถยกเลิกคำขอยืมได้'));
  }
}

export async function requestReturnRecordInDb(
  recordId: string,
  userId: string,
  note: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('borrow_records')
    .update({
      status: BorrowStatus.RETURN_PENDING,
      user_return_note: note.trim() || null,
    })
    .eq('id', recordId)
    .eq('borrower_id', userId)
    .eq('status', BorrowStatus.ACTIVE);

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถแจ้งคืนอุปกรณ์ได้'));
  }
}

export async function approveBorrowRecordInDb(
  record: BorrowRecord,
  adminName: string
): Promise<void> {
  const client = requireSupabase();
  const { error: recError } = await client
    .from('borrow_records')
    .update({
      status: BorrowStatus.ACTIVE,
      approved_by: adminName,
    })
    .eq('id', record.id)
    .eq('status', BorrowStatus.PENDING);

  if (recError) {
    throw new Error(translateSupabaseError(recError, 'ไม่สามารถอนุมัติคำขอยืมได้'));
  }

  const { error: eqError } = await client
    .from('equipment')
    .update({ status: EquipmentStatus.BORROWED })
    .eq('id', record.equipmentId);

  if (eqError) {
    throw new Error(translateSupabaseError(eqError, 'ไม่สามารถอัปเดตสถานะอุปกรณ์ได้'));
  }
}

export async function rejectBorrowRecordInDb(
  recordId: string,
  adminName: string,
  reason?: string
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('borrow_records')
    .update({
      status: BorrowStatus.REJECTED,
      approved_by: adminName,
      return_note: reason || 'ไม่อนุมัติคำขอโดยเจ้าหน้าที่',
    })
    .eq('id', recordId)
    .eq('status', BorrowStatus.PENDING);

  if (error) {
    throw new Error(translateSupabaseError(error, 'ไม่สามารถปฏิเสธคำขอยืมได้'));
  }
}

export async function confirmReturnRecordInDb(
  record: BorrowRecord,
  returnedDate: string,
  condition: ReturnCondition,
  note: string
): Promise<void> {
  const client = requireSupabase();
  const { error: recError } = await client
    .from('borrow_records')
    .update({
      status: BorrowStatus.RETURNED,
      returned_date: returnedDate,
      return_condition: condition,
      return_note: note.trim() || null,
    })
    .eq('id', record.id)
    .in('status', [BorrowStatus.ACTIVE, BorrowStatus.RETURN_PENDING]);

  if (recError) {
    throw new Error(translateSupabaseError(recError, 'ไม่สามารถยืนยันรับคืนอุปกรณ์ได้'));
  }

  const nextEqStatus =
    condition === ReturnCondition.NEEDS_REPAIR
      ? EquipmentStatus.DAMAGED
      : EquipmentStatus.AVAILABLE;

  const { error: eqError } = await client
    .from('equipment')
    .update({ status: nextEqStatus })
    .eq('id', record.equipmentId);

  if (eqError) {
    throw new Error(translateSupabaseError(eqError, 'ไม่สามารถปรับสถานะอุปกรณ์ในคลังได้'));
  }
}
