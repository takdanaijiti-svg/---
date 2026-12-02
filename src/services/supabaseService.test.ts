import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseConfigured } from '../lib/supabase';
import { translateSupabaseError } from './supabaseService';

test('isSupabaseConfigured is false when VITE_SUPABASE env vars are unset', () => {
  assert.equal(isSupabaseConfigured, false);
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
