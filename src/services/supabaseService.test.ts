import test from 'node:test';
import assert from 'node:assert/strict';
import { isSupabaseConfigured, normalizeSupabaseUrl } from '../lib/supabase';
import { translateSupabaseError } from './supabaseService';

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
