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

interface RawBorrowRecordRow {
  id: string;
  request_code: string;
  equipment_id: string | number;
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

function mapBorrowRecordRow(row: RawBorrowRecordRow): BorrowRecord {
  const eq = unwrapSingle(row.equipment);
  const cat = eq ? unwrapSingle(eq.categories) : null;
  const borrower = unwrapSingle(row.borrower);
  const borrowerName = (borrower?.full_name ?? borrower?.name ?? '').trim() || '-';
  const categoryName = String(cat?.category_name ?? cat?.name ?? '').trim();

  return {
    id: row.id,
    requestCode: row.request_code,
    equipmentId: String(row.equipment_id),
    equipmentCode: String(eq?.asset_code ?? eq?.code ?? '').trim() || '-',
    equipmentName: String(eq?.name ?? '').trim() || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentCategory: categoryName || 'อุปกรณ์โสตทัศนศึกษา',
    equipmentLocation: String(eq?.storage_location ?? eq?.location ?? '').trim() || '-',
    borrowerId: row.borrower_id,
    borrowerName,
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

function isMissingFullNameColumnError(error: unknown): boolean {
  return isMissingColumnError(error, 'full_name');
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

export async function ensureUserProfileFromAuth(
  authUser: User
): Promise<UserAccount | null> {
  const existing = await fetchUserProfile(authUser.id, authUser.email);
  if (existing) {
    if (
      isGoogleAuthUser(authUser) &&
      (!existing.department.trim() || !existing.phone.trim())
    ) {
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

  // Try immediate upsert first (succeeds when RLS permits), otherwise sign in automatically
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

export async function fetchBorrowRecords(user: UserAccount): Promise<BorrowRecord[]> {
  const client = requireSupabase();
  let query = client
    .from('borrow_records')
    .select(
      'id, request_code, equipment_id, borrower_id, usage_location, borrow_date, due_date, returned_date, purpose, status, user_return_note, return_condition, return_note, approved_by, equipment:equipment_id(*, categories(*)), borrower:borrower_id(*)'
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
    })
    .select('*, categories(*)')
    .single();

  if (!primary.error && primary.data) {
    return mapEquipmentRow(primary.data as unknown as RawEquipmentRow);
  }

  if (
    primary.error &&
    (isMissingColumnError(primary.error, 'asset_code') ||
      isMissingColumnError(primary.error, 'storage_location'))
  ) {
    const legacy = await client
      .from('equipment')
      .insert({
        code: item.code.trim().toUpperCase(),
        name: item.name.trim(),
        category_id: parsedCategoryId,
        location: item.location.trim(),
        status: item.status,
        description: item.description.trim(),
        accessories: item.accessories.trim(),
      })
      .select('*, categories(*)')
      .single();

    if (!legacy.error && legacy.data) {
      return mapEquipmentRow(legacy.data as unknown as RawEquipmentRow);
    }
    throw new Error(
      translateSupabaseError(legacy.error, 'ไม่สามารถเพิ่มอุปกรณ์ลงฐานข้อมูลได้')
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
  const parsedCategoryId = /^\d+$/.test(categoryId) ? Number(categoryId) : categoryId;

  const primary = await client
    .from('equipment')
    .update({
      asset_code: item.code.trim().toUpperCase(),
      name: item.name.trim(),
      serial_number: (item.serialNumber ?? '').trim() || null,
      category_id: parsedCategoryId,
      storage_location: item.location.trim(),
      status: item.status,
    })
    .eq('id', item.id)
    .select('*, categories(*)')
    .single();

  if (!primary.error && primary.data) {
    return mapEquipmentRow(primary.data as unknown as RawEquipmentRow);
  }

  if (
    primary.error &&
    (isMissingColumnError(primary.error, 'asset_code') ||
      isMissingColumnError(primary.error, 'storage_location'))
  ) {
    const legacy = await client
      .from('equipment')
      .update({
        code: item.code.trim().toUpperCase(),
        name: item.name.trim(),
        category_id: parsedCategoryId,
        location: item.location.trim(),
        status: item.status,
        description: item.description.trim(),
        accessories: item.accessories.trim(),
      })
      .eq('id', item.id)
      .select('*, categories(*)')
      .single();

    if (!legacy.error && legacy.data) {
      return mapEquipmentRow(legacy.data as unknown as RawEquipmentRow);
    }
    throw new Error(
      translateSupabaseError(legacy.error, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้')
    );
  }

  throw new Error(
    translateSupabaseError(primary.error, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้')
  );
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
