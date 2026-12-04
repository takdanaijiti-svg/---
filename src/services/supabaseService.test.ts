import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseConfigured, normalizeSupabaseUrl } from '../lib/supabase';
import {
  BorrowItemStatus,
  BorrowRequestStatus,
  EquipmentStatus,
  ReturnCondition,
  UserRole,
} from '../types/equipment';
import {
  BORROW_REQUEST_SELECT,
  buildBorrowRequestInsertPayload,
  buildBorrowRequestItemInsertRows,
  buildFallbackUserRowFromAuth,
  buildRegisterUserRow,
  isGoogleAuthUser,
  isIncompleteUserProfile,
  isUuidTypeSyntaxError,
  mapBorrowRequestRow,
  mapCategoryRow,
  mapEquipmentRow,
  mapUserRow,
  normalizeBorrowItemStatus,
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
    normalizeSupabaseUrl('https://demo.supabase.co/rest/v1/'),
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
});

test('isGoogleAuthUser and isIncompleteUserProfile work accurately', () => {
  assert.equal(
    isGoogleAuthUser({ app_metadata: { provider: 'google' }, identities: [] }),
    true
  );
  assert.equal(
    isGoogleAuthUser({ app_metadata: { provider: 'email' }, identities: [] }),
    false
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'รอระบุหน่วยงาน', phone: '1234' }),
    true
  );
  assert.equal(
    isIncompleteUserProfile({ department: 'กลุ่มงานเภสัชกรรม', phone: '1240' }),
    false
  );
});

test('mapCategoryRow and mapEquipmentRow map Supabase columns including description/accessories', () => {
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
      description: 'Full-frame 24MP',
      accessories: 'แบต 2 ก้อน',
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
      description: 'Full-frame 24MP',
      accessories: 'แบต 2 ก้อน',
    }
  );
});

test('normalizeEquipmentStatus and translateSupabaseError map variants cleanly', () => {
  assert.equal(normalizeEquipmentStatus('available'), EquipmentStatus.AVAILABLE);
  assert.equal(normalizeEquipmentStatus('ว่าง'), EquipmentStatus.AVAILABLE);
  assert.equal(normalizeEquipmentStatus('borrowed'), EquipmentStatus.BORROWED);
  assert.equal(normalizeEquipmentStatus('maintenance'), EquipmentStatus.MAINTENANCE);
  assert.equal(normalizeEquipmentStatus('damaged'), EquipmentStatus.DAMAGED);

  assert.equal(
    translateSupabaseError(new Error('Invalid login credentials'), 'fallback'),
    'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง'
  );
  assert.equal(
    translateSupabaseError(
      new Error('relation "public.borrow_requests" does not exist'),
      'fallback'
    ),
    'โครงสร้างตาราง borrow_requests / borrow_request_items ในฐานข้อมูลยังไม่เป็นเวอร์ชันล่าสุด กรุณารันไฟล์ supabase_schema.sql ใน Supabase SQL Editor'
  );
  assert.equal(
    translateSupabaseError(
      new Error('column borrow_request_items_1.dispatched_at does not exist'),
      'fallback'
    ),
    'โครงสร้างตาราง borrow_requests / borrow_request_items ในฐานข้อมูลยังไม่เป็นเวอร์ชันล่าสุด กรุณารันไฟล์ supabase_schema.sql ใน Supabase SQL Editor'
  );
  assert.equal(
    isUuidTypeSyntaxError(new Error('invalid input syntax for type uuid: "โอ๊ต จิติ"')),
    true
  );
  assert.equal(isUuidTypeSyntaxError(new Error('permission denied')), false);
});

test('parseDbId converts numeric strings to numbers and preserves UUIDs', () => {
  assert.equal(parseDbId('42'), 42);
  assert.equal(
    parseDbId('550e8400-e29b-41d4-a716-446655440000'),
    '550e8400-e29b-41d4-a716-446655440000'
  );
});

test('BORROW_REQUEST_SELECT includes nested borrow_request_items and all 4 date columns', () => {
  assert.equal(BORROW_REQUEST_SELECT.includes('users!user_id(*)'), true);
  assert.equal(BORROW_REQUEST_SELECT.includes('borrow_request_items('), true);
  assert.equal(BORROW_REQUEST_SELECT.includes('approved_at'), true);
  assert.equal(BORROW_REQUEST_SELECT.includes('dispatched_at'), true);
  assert.equal(BORROW_REQUEST_SELECT.includes('actual_return_date'), true);
  assert.equal(BORROW_REQUEST_SELECT.includes('reject_reason'), true);
});

test('mapBorrowRequestRow and insert payload builders support 1 master request with multiple child items', () => {
  const mapped = mapBorrowRequestRow({
    id: 'req-uuid-1',
    request_code: 'AV-2569-010',
    user_id: 'uid-999',
    location: 'ห้องประชุม ชั้น 3',
    purpose: 'ประชุมประจำเดือน',
    borrow_date: '2026-12-03',
    return_due_date: '2026-12-04',
    status: 'partially_approved',
    approved_at: '2026-12-03',
    approved_by: 'วิชัย ศรีสุข',
    created_at: '2026-12-02T10:00:00Z',
    users: {
      id: 'uid-999',
      full_name: 'สมชาย ใจดี',
      department: 'กลุ่มงานประชาสัมพันธ์',
      phone: '1234',
      role: 'user',
    },
    borrow_request_items: [
      {
        id: 'item-1',
        request_id: 'req-uuid-1',
        equipment_id: 12,
        status: 'approved',
        approved_at: '2026-12-03',
        approved_by: 'วิชัย ศรีสุข',
        equipment: {
          id: 12,
          asset_code: 'AV-012',
          name: 'กล้อง Sony Alpha',
          storage_location: 'ห้องโสตฯ ตู้ B',
          categories: { id: 3, category_name: 'กล้องและอุปกรณ์บันทึกภาพ' },
        },
      },
      {
        id: 'item-2',
        request_id: 'req-uuid-1',
        equipment_id: 15,
        status: 'rejected',
        reject_reason: 'อุปกรณ์ไม่ว่าง',
        equipment: {
          id: 15,
          asset_code: 'AV-015',
          name: 'ไมค์ไร้สาย',
          storage_location: 'ห้องโสตฯ ตู้ A',
          categories: { id: 4, category_name: 'ไมโครโฟน' },
        },
      },
    ],
  });

  assert.equal(mapped.requestCode, 'AV-2569-010');
  assert.equal(mapped.items.length, 2);
  assert.equal(mapped.status, BorrowRequestStatus.PARTIALLY_APPROVED);
  assert.equal(mapped.items[0].status, BorrowItemStatus.APPROVED);
  assert.equal(mapped.items[1].status, BorrowItemStatus.REJECTED);
  assert.equal(mapped.items[1].rejectReason, 'อุปกรณ์ไม่ว่าง');

  const headerPayload = buildBorrowRequestInsertPayload({
    userId: 'uid-999',
    location: ' ห้องประชุม ชั้น 3 ',
    purpose: ' ประชุมวิชาการ ',
    borrowDate: '2026-12-05',
    dueDate: '2026-12-06',
  });
  assert.deepEqual(headerPayload, {
    request_code: null,
    user_id: 'uid-999',
    location: 'ห้องประชุม ชั้น 3',
    purpose: 'ประชุมวิชาการ',
    borrow_date: '2026-12-05',
    return_due_date: '2026-12-06',
    status: BorrowRequestStatus.PENDING,
  });

  const itemRows = buildBorrowRequestItemInsertRows('req-uuid-1', ['12', '15', '12']);
  assert.deepEqual(itemRows, [
    { request_id: 'req-uuid-1', equipment_id: 12, status: BorrowItemStatus.PENDING },
    { request_id: 'req-uuid-1', equipment_id: 15, status: BorrowItemStatus.PENDING },
  ]);

  assert.equal(normalizeBorrowItemStatus('approved'), BorrowItemStatus.APPROVED);
  assert.equal(normalizeBorrowItemStatus('dispatched'), BorrowItemStatus.DISPATCHED);
  assert.equal(normalizeBorrowItemStatus('returned'), BorrowItemStatus.RETURNED);
  assert.equal(normalizeBorrowItemStatus('rejected'), BorrowItemStatus.REJECTED);
  assert.equal(ReturnCondition.NORMAL, 'ปกติสมบูรณ์');
});
