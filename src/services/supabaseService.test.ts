import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseConfigured, normalizeSupabaseUrl } from '../lib/supabase';
import { EquipmentStatus, UserRole } from '../types/equipment';
import {
  buildFallbackUserRowFromAuth,
  buildRegisterUserRow,
  isGoogleAuthUser,
  mapCategoryRow,
  mapEquipmentRow,
  mapUserRow,
  normalizeEquipmentStatus,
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

test('translateSupabaseError translates Supabase Auth and RLS errors to Thai', () => {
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
});
