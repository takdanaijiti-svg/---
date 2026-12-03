import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../data/seedData';
import {
  BorrowStatus,
  EquipmentCategory,
  EquipmentStatus,
  ReturnCondition,
  UserRole,
} from '../types/equipment';
import {
  approveBorrowRecord,
  cancelBorrowRecord,
  computeAdminStats,
  computeDashboardAnalytics,
  computeUserStats,
  createBorrowSubmission,
  evaluatePasswordStrength,
  filterEquipment,
  filterRecords,
  filterUsers,
  formatThaiDate,
  getUserHistoryRecords,
  recordsToCsv,
  rejectBorrowRecord,
  requestReturnRecord,
  resolveDepartmentValue,
  returnEquipmentRecord,
  updateUserRole,
  validateBorrowForm,
  validateLoginInput,
  validateRegisterInput,
} from './borrowLogic';

test('formatThaiDate converts ISO date into Thai Buddhist short format', () => {
  assert.equal(formatThaiDate('2026-12-03'), '3 ธ.ค. 2569');
  assert.equal(formatThaiDate('2026-01-15'), '15 ม.ค. 2569');
  assert.equal(formatThaiDate(''), '-');
});

test('validateLoginInput enforces non-empty valid email and password', () => {
  const empty = validateLoginInput('', '');
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.email);
  assert.ok(empty.errors.password);

  const badEmail = validateLoginInput('not-an-email', '1234');
  assert.equal(badEmail.valid, false);
  assert.ok(badEmail.errors.email);

  const valid = validateLoginInput('somchai@hospital.go.th', 'password123');
  assert.equal(valid.valid, true);
});

test('validateRegisterInput validates required registration fields', () => {
  const invalid = validateRegisterInput({
    name: '',
    email: 'user@hospital.go.th',
    password: '123',
    department: '',
    phone: '12',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.password);
  assert.ok(invalid.errors.department);
  assert.ok(invalid.errors.phone);

  const weakPass = validateRegisterInput({
    name: 'สมหญิง รักดี',
    email: 'somying@hospital.go.th',
    password: 'password123',
    department: 'งานประชาสัมพันธ์',
    phone: '1234',
  });
  assert.equal(weakPass.valid, false);
  assert.ok(weakPass.errors.password);

  const missingCustomDept = validateRegisterInput({
    name: 'สมหญิง รักดี',
    email: 'somying@hospital.go.th',
    password: 'Password123',
    department: 'อื่นๆ (โปรดระบุ)',
    customDepartment: '   ',
    phone: '1234',
  });
  assert.equal(missingCustomDept.valid, false);
  assert.ok(missingCustomDept.errors.department);

  const valid = validateRegisterInput({
    name: 'สมหญิง รักดี',
    email: 'somying@hospital.go.th',
    password: 'Password123',
    department: 'อื่นๆ (โปรดระบุ)',
    customDepartment: 'คลินิกพิเศษเฉพาะทาง',
    phone: '1234',
  });
  assert.equal(valid.valid, true);
});

test('validateBorrowForm rejects invalid date range and missing purpose', () => {
  const bad = validateBorrowForm({
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-05',
    dueDate: '2026-12-03',
    purpose: 'ab',
    selectedEquipmentIds: [],
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.dueDate);
  assert.ok(bad.errors.purpose);
  assert.ok(bad.errors.equipment);

  const ok = validateBorrowForm({
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-03',
    dueDate: '2026-12-04',
    purpose: 'นำเสนอในการประชุมบุคลากร',
    selectedEquipmentIds: ['eq-p001'],
  });
  assert.equal(ok.valid, true);
});

test('filterEquipment filters by query, category, categoryId, and availability', () => {
  const onlyProj = filterEquipment(
    INITIAL_STATE.equipment,
    '',
    EquipmentCategory.PROJECTOR,
    false
  );
  assert.equal(onlyProj.length, 2);

  const searchP001 = filterEquipment(INITIAL_STATE.equipment, 'P001', 'ทั้งหมด', true);
  assert.equal(searchP001.length, 1);
  assert.equal(searchP001[0].code, 'P001');

  const onlyAvail = filterEquipment(INITIAL_STATE.equipment, '', 'ทั้งหมด', true);
  assert.ok(onlyAvail.every((e) => e.status === EquipmentStatus.AVAILABLE));

  const dynamicCategories = [
    { id: '1', name: 'กล้องถ่ายภาพ' },
    { id: '2', name: 'อุปกรณ์เสียง' },
  ];
  const fortyItems = Array.from({ length: 40 }, (_, i) => ({
    id: String(i + 1),
    code: `AV-${String(i + 1).padStart(3, '0')}`,
    name: `อุปกรณ์ที่ ${i + 1}`,
    serialNumber: `SN-${1000 + i}`,
    categoryId: i < 20 ? '1' : '2',
    category: i < 20 ? 'กล้องถ่ายภาพ' : 'อุปกรณ์เสียง',
    location: 'ห้องโสตฯ',
    status: EquipmentStatus.AVAILABLE,
    borrowCount: i,
    description: '',
    accessories: '',
  }));

  assert.equal(filterEquipment(fortyItems, '', 'all', false, dynamicCategories).length, 40);
  assert.equal(filterEquipment(fortyItems, '', '1', false, dynamicCategories).length, 20);
  assert.equal(filterEquipment(fortyItems, 'SN-1025', 'all', false, dynamicCategories).length, 1);
});

test('computeUserStats and computeAdminStats match seed data counts', () => {
  const somchaiStats = computeUserStats(INITIAL_STATE.records, 'u-somchai');
  assert.equal(somchaiStats.activeCount, 2);
  assert.equal(somchaiStats.returnedCount, 2);

  const adminStats = computeAdminStats(
    INITIAL_STATE.equipment,
    INITIAL_STATE.records,
    '2026-12-02'
  );
  assert.equal(adminStats.totalEquipment, 9);
  assert.equal(adminStats.availableEquipment, 6);
  assert.equal(adminStats.borrowedEquipment, 2);
  assert.equal(adminStats.maintenanceEquipment, 1);
  assert.equal(adminStats.pendingRequests, 2);
  assert.equal(adminStats.activeLoans, 2);
});

test('createBorrowSubmission defaults to PENDING until Admin approves, then return restores AVAILABLE', () => {
  const user = INITIAL_STATE.users[0];
  const afterBorrow = createBorrowSubmission(INITIAL_STATE, {
    user,
    equipmentIds: ['eq-p001'],
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-03',
    dueDate: '2026-12-04',
    purpose: 'นำเสนอในการประชุมบุคลากร',
    phone: '081-234-5678',
  });

  const newRecord = afterBorrow.records[0];
  assert.equal(newRecord.equipmentCode, 'P001');
  assert.equal(newRecord.status, BorrowStatus.PENDING);

  // Inventory stays AVAILABLE until Admin approves
  const p001WhilePending = afterBorrow.equipment.find((e) => e.id === 'eq-p001');
  assert.equal(p001WhilePending?.status, EquipmentStatus.AVAILABLE);
  assert.equal(computeUserStats(afterBorrow.records, user.id).pendingCount, 1);
  assert.equal(computeUserStats(afterBorrow.records, user.id).activeCount, 2);

  // Admin approves -> ACTIVE & BORROWED
  const afterApprove = approveBorrowRecord(afterBorrow, newRecord.id, 'วิชัย ศรีสุข');
  assert.equal(
    afterApprove.records.find((r) => r.id === newRecord.id)?.status,
    BorrowStatus.ACTIVE
  );
  assert.equal(
    afterApprove.equipment.find((e) => e.id === 'eq-p001')?.status,
    EquipmentStatus.BORROWED
  );
  assert.equal(computeUserStats(afterApprove.records, user.id).activeCount, 3);

  const afterReturn = returnEquipmentRecord(
    afterApprove,
    newRecord.id,
    '2026-12-04',
    ReturnCondition.NORMAL,
    'ใช้งานเรียบร้อย'
  );
  const p001AfterReturn = afterReturn.equipment.find((e) => e.id === 'eq-p001');
  assert.equal(p001AfterReturn?.status, EquipmentStatus.AVAILABLE);
  assert.equal(computeUserStats(afterReturn.records, user.id).activeCount, 2);
});

test('cancelBorrowRecord allows borrower to cancel only their own PENDING request', () => {
  const user = INITIAL_STATE.users[0];
  const afterBorrow = createBorrowSubmission(INITIAL_STATE, {
    user,
    equipmentIds: ['eq-p001'],
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-03',
    dueDate: '2026-12-04',
    purpose: 'นำเสนอในการประชุมบุคลากร',
    phone: '081-234-5678',
  });
  const pendingId = afterBorrow.records[0].id;

  // Another user cannot cancel
  const wrongUser = cancelBorrowRecord(afterBorrow, pendingId, 'u-nattapong');
  assert.equal(wrongUser.records.length, afterBorrow.records.length);

  // Cannot cancel an ACTIVE record
  const activeCancel = cancelBorrowRecord(afterBorrow, 'rec-001', user.id);
  assert.equal(activeCancel.records.length, afterBorrow.records.length);

  // Borrower can cancel their own PENDING request
  const cancelled = cancelBorrowRecord(afterBorrow, pendingId, user.id);
  assert.equal(cancelled.records.some((r) => r.id === pendingId), false);
});

test('Two-Step Return: requestReturnRecord keeps equipment borrowed until Admin confirms', () => {
  const step1 = requestReturnRecord(INITIAL_STATE, 'rec-001', 'วางไว้ที่เคาน์เตอร์โสตฯ');
  const recAfterStep1 = step1.records.find((r) => r.id === 'rec-001');
  const eqAfterStep1 = step1.equipment.find((e) => e.id === 'eq-c001');
  assert.equal(recAfterStep1?.status, BorrowStatus.RETURN_PENDING);
  assert.equal(recAfterStep1?.userReturnNote, 'วางไว้ที่เคาน์เตอร์โสตฯ');
  assert.equal(recAfterStep1?.returnedDate, undefined);
  assert.equal(eqAfterStep1?.status, EquipmentStatus.BORROWED);

  // User cannot request return twice
  const duplicateStep1 = requestReturnRecord(step1, 'rec-001', 'ซ้ำ');
  assert.equal(
    duplicateStep1.records.find((r) => r.id === 'rec-001')?.userReturnNote,
    'วางไว้ที่เคาน์เตอร์โสตฯ'
  );

  // Step 2: Admin confirms physical return as MINOR_DAMAGE -> available
  const step2 = returnEquipmentRecord(
    step1,
    'rec-001',
    '2026-12-03',
    ReturnCondition.MINOR_DAMAGE,
    'มีรอยขีดข่วนเล็กน้อยที่ตัวกล้อง'
  );
  const recAfterStep2 = step2.records.find((r) => r.id === 'rec-001');
  const eqAfterStep2 = step2.equipment.find((e) => e.id === 'eq-c001');
  assert.equal(recAfterStep2?.status, BorrowStatus.RETURNED);
  assert.equal(recAfterStep2?.returnedDate, '2026-12-03');
  assert.equal(recAfterStep2?.returnCondition, ReturnCondition.MINOR_DAMAGE);
  assert.equal(eqAfterStep2?.status, EquipmentStatus.AVAILABLE);
});

test('returnEquipmentRecord sets equipment to damaged when needs repair', () => {
  const afterReturn = returnEquipmentRecord(
    INITIAL_STATE,
    'rec-001',
    '2026-12-03',
    ReturnCondition.NEEDS_REPAIR,
    'ปุ่มชัตเตอร์ค้าง'
  );
  const c001 = afterReturn.equipment.find((e) => e.id === 'eq-c001');
  assert.equal(c001?.status, EquipmentStatus.DAMAGED);
});

test('approveBorrowRecord and rejectBorrowRecord update pending requests', () => {
  const afterApprove = approveBorrowRecord(INITIAL_STATE, 'rec-003', 'วิชัย ศรีสุข');
  const rec3 = afterApprove.records.find((r) => r.id === 'rec-003');
  assert.equal(rec3?.status, BorrowStatus.ACTIVE);
  assert.equal(
    afterApprove.equipment.find((e) => e.id === 'eq-p002')?.status,
    EquipmentStatus.BORROWED
  );

  const afterReject = rejectBorrowRecord(INITIAL_STATE, 'rec-004', 'วิชัย ศรีสุข', 'ติดภารกิจงานหลวง');
  const rec4 = afterReject.records.find((r) => r.id === 'rec-004');
  assert.equal(rec4?.status, BorrowStatus.REJECTED);
});

test('filterRecords and recordsToCsv export escaped UTF-8 CSV', () => {
  const active = filterRecords(INITIAL_STATE.records, '', BorrowStatus.ACTIVE);
  assert.equal(active.length, 2);

  const csv = recordsToCsv(active);
  assert.ok(csv.startsWith('\uFEFFรหัสคำขอ,รหัสครุภัณฑ์'));
  assert.ok(csv.includes('AV-2569-041'));
  assert.ok(csv.includes('สมชาย ใจดี'));
});

test('getUserHistoryRecords returns only returned and rejected records for user', () => {
  const history = getUserHistoryRecords(INITIAL_STATE.records, 'u-somchai');
  assert.equal(history.length, 3);
  assert.ok(
    history.every(
      (r) =>
        r.borrowerId === 'u-somchai' &&
        (r.status === BorrowStatus.RETURNED || r.status === BorrowStatus.REJECTED)
    )
  );
  assert.ok(history.some((r) => r.status === BorrowStatus.RETURNED));
  assert.ok(history.some((r) => r.status === BorrowStatus.REJECTED));
});

test('filterUsers filters by query and roleFilter', () => {
  const onlyAdmins = filterUsers(INITIAL_STATE.users, '', UserRole.ADMIN);
  assert.ok(onlyAdmins.length >= 1);
  assert.ok(onlyAdmins.every((u) => u.role === UserRole.ADMIN));

  const byDept = filterUsers(INITIAL_STATE.users, 'ประชาสัมพันธ์', 'all');
  assert.equal(byDept.length, 1);
  assert.equal(byDept[0].id, 'u-somchai');
});

test('updateUserRole promotes/demotes users while preventing self-demotion and last-admin removal', () => {
  // Promote regular user to admin
  const promoted = updateUserRole(
    INITIAL_STATE.users,
    'u-somchai',
    UserRole.ADMIN,
    'u-admin'
  );
  assert.equal(promoted.updated, true);
  assert.equal(
    promoted.users.find((u) => u.id === 'u-somchai')?.role,
    UserRole.ADMIN
  );

  // Acting admin cannot demote themselves even when another admin exists
  const selfDemote = updateUserRole(
    promoted.users,
    'u-admin',
    UserRole.USER,
    'u-admin'
  );
  assert.equal(selfDemote.updated, false);
  assert.ok(selfDemote.error);

  // Demoting the only remaining admin (acted by another id) is blocked
  const lastAdminBlocked = updateUserRole(
    INITIAL_STATE.users,
    'u-admin',
    UserRole.USER,
    'u-somchai'
  );
  assert.equal(lastAdminBlocked.updated, false);
  assert.ok(lastAdminBlocked.error);

  // When two admins exist, another admin can demote the second admin
  const demotedOther = updateUserRole(
    promoted.users,
    'u-somchai',
    UserRole.USER,
    'u-admin'
  );
  assert.equal(demotedOther.updated, true);
  assert.equal(
    demotedOther.users.find((u) => u.id === 'u-somchai')?.role,
    UserRole.USER
  );
});

test('evaluatePasswordStrength checks length >= 8, uppercase, lowercase, and digit', () => {
  assert.equal(evaluatePasswordStrength('').isValid, false);
  assert.equal(evaluatePasswordStrength('abc12345').isValid, false);
  assert.equal(evaluatePasswordStrength('ABC12345').isValid, false);
  assert.equal(evaluatePasswordStrength('Abcdefgh').isValid, false);
  assert.equal(evaluatePasswordStrength('Ab1').isValid, false);

  const strong = evaluatePasswordStrength('Hospital2026');
  assert.equal(strong.isValid, true);
  assert.equal(strong.score, 4);
  assert.equal(strong.level, 'strong');
});

test('resolveDepartmentValue returns custom department when other option is chosen', () => {
  assert.equal(
    resolveDepartmentValue('กลุ่มงานประชาสัมพันธ์', 'ไม่ใช้'),
    'กลุ่มงานประชาสัมพันธ์'
  );
  assert.equal(
    resolveDepartmentValue('อื่นๆ (โปรดระบุ)', ' หน่วยเวชภัณฑ์ปลอดเชื้อ '),
    'หน่วยเวชภัณฑ์ปลอดเชื้อ'
  );
  assert.equal(resolveDepartmentValue('อื่นๆ (โปรดระบุ)', '   '), '');
});

test('computeDashboardAnalytics computes status proportions, top 5 borrowed, and due alerts', () => {
  const analytics = computeDashboardAnalytics(
    INITIAL_STATE.equipment,
    INITIAL_STATE.records,
    '2026-12-03',
    2
  );
  assert.equal(analytics.statusBreakdown.total, 9);
  assert.equal(analytics.statusBreakdown.available.count, 6);
  assert.equal(analytics.statusBreakdown.borrowed.count, 2);
  assert.equal(analytics.statusBreakdown.unavailable.count, 1);
  assert.equal(analytics.topBorrowed.length, 5);
  assert.ok(
    (analytics.topBorrowed[0].borrowCount ?? 0) >=
      (analytics.topBorrowed[1].borrowCount ?? 0)
  );
  assert.ok(analytics.dueAlerts.length >= 1);
  assert.equal(analytics.dueAlerts[0].severity, 'due_soon');

  const overdueAnalytics = computeDashboardAnalytics(
    INITIAL_STATE.equipment,
    INITIAL_STATE.records,
    '2026-12-05',
    2
  );
  assert.equal(overdueAnalytics.dueAlerts[0].severity, 'overdue');
  assert.equal(overdueAnalytics.dueAlerts[1].severity, 'due_soon');
});

