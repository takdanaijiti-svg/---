import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseConfigured, normalizeSupabaseUrl } from '../lib/supabase';
import { BorrowStatus, EquipmentStatus, ReturnCondition, UserRole } from '../types/equipment';
import {
  BORROW_RECORD_SELECT,
  buildBorrowRecordInsertRow,
  buildFallbackUserRowFromAuth,
  buildRegisterUserRow,
  isGoogleAuthUser,
  isIncompleteUserProfile,
  mapBorrowRecordRow,
  mapCategoryRow,
  mapEquipmentRow,
  mapUserRow,
  normalizeBorrowStatus,
  normalizeEquipmentStatus,
  parseDbId,
  translateSupabaseError,
} from './supabaseService';

test('isSupabaseConfigured is false when VITE_SUPABASE env vars are unset', () => {
  assert.equal(isSupabaseConfigured, false);
});

test('normalizeSupabaseUrl strips trailing slashes and /rest/v1 suffixes', () => {
  assert.equal(
    normalizeSupabaseUrl('https://demo.supabase.co'),
    'https://demo.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://demo.supabase.co/'),
    'https://demo.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://demo.supabase.co///'),
    'https://demo.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://demo.supabase.co/rest/v1'),
    'https://demo.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('  https://demo.supabase.co/rest/v1/  '),
    'https://demo.supabase.co'
  );
  assert.equal(
    normalizeSupabaseUrl('https://demo.supabase.co/REST/V1/'),
    'https://demo.supabase.co'
  );
});

test('buildRegisterUserRow formats public.users payload with full_name and role user', () => {
  assert.deepEqual(
    buildRegisterUserRow({
      id: 'uid-123',
      email: ' somchai@hospital.go.th ',
      name: ' สมชาย ใจดี ',
      department: ' กลุ่มงานประชาสัมพันธ์ ',
      phone: ' 1234 ',
    }),
    {
      id: 'uid-123',
      email: 'somchai@hospital.go.th',
      full_name: 'สมชาย ใจดี',
      department: 'กลุ่มงานประชาสัมพันธ์',
      phone: '1234',
      role: UserRole.USER,
    }
  );
});

test('buildFallbackUserRowFromAuth auto-creates user row with role user from auth metadata or email', () => {
  assert.deepEqual(
    buildFallbackUserRowFromAuth({
      id: 'uid-456',
      email: 'napa@hospital.go.th',
      user_metadata: {},
    }),
    {
      id: 'uid-456',
      email: 'napa@hospital.go.th',
      full_name: 'napa',
      department: 'ไม่ระบุหน่วยงาน',
      phone: '-',
      role: UserRole.USER,
    }
  );

  assert.deepEqual(
    buildFallbackUserRowFromAuth({
      id: 'uid-789',
      email: 'somying@hospital.go.th',
      user_metadata: {
        full_name: 'สมหญิง รักดี',
        department: 'กลุ่มงานโสตทัศนศึกษา',
        phone: '1240',
      },
    }),
    {
      id: 'uid-789',
      email: 'somying@hospital.go.th',
      full_name: 'สมหญิง รักดี',
      department: 'กลุ่มงานโสตทัศนศึกษา',
      phone: '1240',
      role: UserRole.USER,
    }
  );
});

test('mapUserRow supports full_name and legacy name columns and resolves role', () => {
  assert.deepEqual(
    mapUserRow({
      id: 'u1',
      email: 'admin@hospital.go.th',
      full_name: 'เจ้าหน้าที่ โสตฯ',
      department: 'งานโสตทัศนศึกษา',
      phone: '1240',
      role: 'admin',
    }),
    {
      id: 'u1',
      email: 'admin@hospital.go.th',
      name: 'เจ้าหน้าที่ โสตฯ',
      department: 'งานโสตทัศนศึกษา',
      phone: '1240',
      role: UserRole.ADMIN,
    }
  );

  assert.deepEqual(
    mapUserRow({
      id: 'u2',
      email: 'staff@hospital.go.th',
      name: 'บุคลากร ทดสอบ',
      department: 'งานพัสดุ',
      phone: '1102',
      role: 'user',
    }),
    {
      id: 'u2',
      email: 'staff@hospital.go.th',
      name: 'บุคลากร ทดสอบ',
      department: 'งานพัสดุ',
      phone: '1102',
      role: UserRole.USER,
    }
  );
});

test('isGoogleAuthUser detects Google OAuth provider accurately', () => {
  assert.equal(
    isGoogleAuthUser({ app_metadata: { provider: 'google' }, identities: [] }),
    true
  );
  assert.equal(
    isGoogleAuthUser({ app_metadata: { provider: 'email' }, identities: [] }),
    false
  );
});

test('isIncompleteUserProfile flags placeholder departments and missing phone numbers', () => {
  assert.equal(
    isIncompleteUserProfile({ department: 'รอระบุหน่วยงาน', phone: '1234' }),
    true
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'ไม่ระบุหน่วยงาน', phone: '1234' }),
    true
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'กลุ่มงานเภสัชกรรม', phone: '-' }),
    true
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'กลุ่มงานเภสัชกรรม', phone: '12' }),
    true
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'กลุ่มงานเภสัชกรรม', phone: '1240' }),
    false
  );
});

test('mapCategoryRow and mapEquipmentRow map real Supabase columns accurately', () => {
  assert.deepEqual(
    mapCategoryRow({ id: 3, category_name: 'กล้องและอุปกรณ์บันทึกภาพ' }),
    { id: '3', name: 'กล้องและอุปกรณ์บันทึกภาพ', description: undefined }
  );

  assert.deepEqual(
    mapEquipmentRow({
      id: 12,
      asset_code: 'AV-012',
      name: 'กล้อง Sony Alpha',
      serial_number: 'SN-889900',
      category_id: 3,
      storage_location: 'ห้องโสตฯ ตู้ B',
      status: 'available',
      borrow_count: 7,
      categories: { id: 3, category_name: 'กล้องและอุปกรณ์บันทึกภาพ' },
    }),
    {
      id: '12',
      code: 'AV-012',
      name: 'กล้อง Sony Alpha',
      serialNumber: 'SN-889900',
      categoryId: '3',
      category: 'กล้องและอุปกรณ์บันทึกภาพ',
      location: 'ห้องโสตฯ ตู้ B',
      status: EquipmentStatus.AVAILABLE,
      borrowCount: 7,
      description: '',
      accessories: '',
    }
  );
});

test('normalizeEquipmentStatus maps English and Thai status variants safely', () => {
  assert.equal(normalizeEquipmentStatus('available'), EquipmentStatus.AVAILABLE);
  assert.equal(normalizeEquipmentStatus('ว่าง'), EquipmentStatus.AVAILABLE);
  assert.equal(normalizeEquipmentStatus('borrowed'), EquipmentStatus.BORROWED);
  assert.equal(normalizeEquipmentStatus('ถูกยืม'), EquipmentStatus.BORROWED);
  assert.equal(normalizeEquipmentStatus('maintenance'), EquipmentStatus.MAINTENANCE);
  assert.equal(normalizeEquipmentStatus('damaged'), EquipmentStatus.DAMAGED);
});

test('translateSupabaseError translates Supabase Auth, RLS, and distinct duplicate errors to Thai', () => {
  assert.equal(
    translateSupabaseError(new Error('Invalid login credentials'), 'fallback'),
    'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
  );
  assert.equal(
    translateSupabaseError(new Error('Email not confirmed'), 'fallback'),
    'กรุณายืนยันอีเมลในกล่องจดหมายของคุณก่อนเข้าสู่ระบบ'
  );
  assert.equal(
    translateSupabaseError(new Error('User already registered'), 'fallback'),
    'อีเมลนี้ถูกใช้งานในระบบแล้ว กรุณาเข้าสู่ระบบ'
  );
  assert.equal(
    translateSupabaseError(
      new Error('new row violates row-level security policy'),
      'fallback'
    ),
    'บัญชีของคุณไม่มีสิทธิ์ดำเนินการนี้ กรุณาติดต่อผู้ดูแลระบบ'
  );
  assert.equal(
    translateSupabaseError(
      new Error('duplicate key value violates unique constraint "equipment_asset_code_key"'),
      'fallback'
    ),
    'รหัสครุภัณฑ์นี้มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น'
  );
  assert.equal(
    translateSupabaseError(
      new Error('duplicate key value violates unique constraint "borrow_records_request_code_key"'),
      'fallback'
    ),
    'รหัสคำขอยืมซ้ำในระบบ กรุณาลองส่งคำขอใหม่อีกครั้ง'
  );
});

test('parseDbId converts numeric strings to numbers and preserves UUIDs', () => {
  assert.equal(parseDbId('42'), 42);
  assert.equal(parseDbId(' 105 '), 105);
  assert.equal(
    parseDbId('550e8400-e29b-41d4-a716-446655440000'),
    '550e8400-e29b-41d4-a716-446655440000'
  );
});

test('BORROW_RECORD_SELECT uses user_id, users!user_id(*), and return note columns', () => {
  assert.equal(BORROW_RECORD_SELECT.includes('borrower_id'), false);
  assert.equal(BORROW_RECORD_SELECT.includes('users!user_id(*)'), true);
  assert.equal(BORROW_RECORD_SELECT.includes('return_due_date'), true);
  assert.equal(BORROW_RECORD_SELECT.includes('actual_return_date'), true);
  assert.equal(BORROW_RECORD_SELECT.includes('location'), true);
  assert.equal(BORROW_RECORD_SELECT.includes('user_return_note'), true);
  assert.equal(BORROW_RECORD_SELECT.includes('admin_return_note'), true);
});

test('mapBorrowRecordRow maps return notes and buildBorrowRecordInsertRow sends request_code: null for DB Trigger', () => {
  const mapped = mapBorrowRecordRow({
    id: 101,
    request_code: 'AV-2569-001',
    user_id: 'uid-999',
    equipment_id: 12,
    location: 'ห้องประชุม ชั้น 3',
    purpose: 'ประชุมประจำเดือน',
    borrow_date: '2026-12-03',
    return_due_date: '2026-12-04',
    actual_return_date: '2026-12-04',
    status: 'returned',
    return_condition: ReturnCondition.NORMAL,
    user_return_note: 'นำมาวางไว้ที่โต๊ะเจ้าหน้าที่ช่วงบ่าย',
    admin_return_note: 'ตรวจเช็กครบชุดพร้อมสายไฟ',
    created_at: '2026-12-02T10:00:00Z',
    equipment: {
      id: 12,
      asset_code: 'AV-012',
      name: 'กล้อง Sony Alpha',
      storage_location: 'ห้องโสตฯ ตู้ B',
      categories: { id: 3, category_name: 'กล้องและอุปกรณ์บันทึกภาพ' },
    },
    users: {
      id: 'uid-999',
      full_name: 'สมชาย ใจดี',
      department: 'กลุ่มงานประชาสัมพันธ์',
      phone: '1234',
      role: 'user',
    },
  });

  assert.equal(mapped.id, '101');
  assert.equal(mapped.borrowerId, 'uid-999');
  assert.equal(mapped.borrowerName, 'สมชาย ใจดี');
  assert.equal(mapped.usageLocation, 'ห้องประชุม ชั้น 3');
  assert.equal(mapped.dueDate, '2026-12-04');
  assert.equal(mapped.returnedDate, '2026-12-04');
  assert.equal(mapped.status, BorrowStatus.RETURNED);
  assert.equal(mapped.returnCondition, ReturnCondition.NORMAL);
  assert.equal(mapped.userReturnNote, 'นำมาวางไว้ที่โต๊ะเจ้าหน้าที่ช่วงบ่าย');
  assert.equal(mapped.returnNote, 'ตรวจเช็กครบชุดพร้อมสายไฟ');
  assert.equal(mapped.equipmentCode, 'AV-012');

  const insertPayload = buildBorrowRecordInsertRow({
    userId: 'uid-999',
    equipmentId: '12',
    location: ' ห้องประชุม ชั้น 3 ',
    purpose: ' ประชุมวิชาการ ',
    borrowDate: '2026-12-05',
    dueDate: '2026-12-06',
  });

  assert.deepEqual(insertPayload, {
    request_code: null,
    user_id: 'uid-999',
    equipment_id: 12,
    location: 'ห้องประชุม ชั้น 3',
    purpose: 'ประชุมวิชาการ',
    borrow_date: '2026-12-05',
    return_due_date: '2026-12-06',
    status: BorrowStatus.PENDING,
  });
  assert.equal(normalizeBorrowStatus('return_pending'), BorrowStatus.RETURN_PENDING);
  assert.equal(normalizeBorrowStatus('รอตรวจรับคืน'), BorrowStatus.RETURN_PENDING);
});
