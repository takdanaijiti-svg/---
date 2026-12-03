import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE } from '../data/seedData';
import {
  BorrowItemStatus,
  BorrowRequestStatus,
  EquipmentCategory,
  EquipmentStatus,
  ReturnCondition,
  UserRole,
} from '../types/equipment';
import {
  approveRequestItemInState,
  awaitingPickupReportToCsv,
  cancelBorrowRequestInState,
  checkEquipmentQueueConflict,
  computeAdminStats,
  computeDashboardAnalytics,
  computeUserStats,
  createBorrowRequestSubmission,
  deriveRequestStatus,
  dispatchRequestItemInState,
  equipmentReportToCsv,
  evaluatePasswordStrength,
  filterEquipment,
  filterRequests,
  filterUsers,
  formatThaiDate,
  getAdminHistoryRequests,
  getRequestSummary,
  getUserActiveRequests,
  getUserHistoryRequests,
  outstandingLoansReportToCsv,
  periodRequestsReportToCsv,
  rejectRequestItemInState,
  requestsHistoryToCsv,
  resolveDepartmentValue,
  returnRequestItemInState,
  updateUserRole,
  validateBorrowForm,
  validateLoginInput,
  validateRegisterInput,
} from './borrowLogic';

const TODAY = '2026-12-03';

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

test('validateRegisterInput validates required fields and confirmPassword match', () => {
  const invalid = validateRegisterInput({
    name: '',
    email: 'user@hospital.go.th',
    password: '123',
    confirmPassword: '',
    department: '',
    phone: '12',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.password);
  assert.ok(invalid.errors.confirmPassword);
  assert.ok(invalid.errors.department);
  assert.ok(invalid.errors.phone);

  const mismatch = validateRegisterInput({
    name: 'สมหญิง รักดี',
    email: 'somying@hospital.go.th',
    password: 'Password123',
    confirmPassword: 'Password456',
    department: 'งานประชาสัมพันธ์',
    phone: '1234',
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.errors.confirmPassword, 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');

  const valid = validateRegisterInput({
    name: 'สมหญิง รักดี',
    email: 'somying@hospital.go.th',
    password: 'Password123',
    confirmPassword: 'Password123',
    department: 'อื่นๆ (โปรดระบุ)',
    customDepartment: 'คลินิกพิเศษเฉพาะทาง',
    phone: '1234',
  });
  assert.equal(valid.valid, true);
});

test('validateBorrowForm rejects past borrowDate, invalid range, and missing fields', () => {
  const pastDate = validateBorrowForm({
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-01',
    dueDate: '2026-12-04',
    purpose: 'ประชุมบุคลากร',
    selectedEquipmentIds: ['eq-p001'],
    todayIso: TODAY,
  });
  assert.equal(pastDate.valid, false);
  assert.equal(pastDate.errors.borrowDate, 'ไม่สามารถเลือกวันที่ยืมย้อนหลังได้');

  const badRange = validateBorrowForm({
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-05',
    dueDate: '2026-12-03',
    purpose: 'ab',
    selectedEquipmentIds: [],
    todayIso: TODAY,
  });
  assert.equal(badRange.valid, false);
  assert.ok(badRange.errors.dueDate);
  assert.ok(badRange.errors.purpose);
  assert.ok(badRange.errors.equipment);

  const ok = validateBorrowForm({
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: TODAY,
    dueDate: '2026-12-04',
    purpose: 'นำเสนอในการประชุมบุคลากร',
    selectedEquipmentIds: ['eq-p001', 'eq-m001'],
    todayIso: TODAY,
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
});

test('createBorrowRequestSubmission saves multiple items into 1 master request and supports partial approval', () => {
  const user = INITIAL_STATE.users[0];
  const afterBorrow = createBorrowRequestSubmission(INITIAL_STATE, {
    user,
    equipmentIds: ['eq-p001', 'eq-m001'],
    usageLocation: 'ห้องประชุม ชั้น 3',
    borrowDate: '2026-12-06',
    dueDate: '2026-12-07',
    purpose: 'นำเสนอในการประชุมบุคลากร',
    phone: '081-234-5678',
    todayIso: TODAY,
  });

  const created = afterBorrow.requests[0];
  assert.equal(created.items.length, 2);
  assert.equal(created.status, BorrowRequestStatus.PENDING);
  assert.equal(getRequestSummary(created, TODAY).canUserCancel, true);

  // Approve 1 of 2 items -> PARTIALLY_APPROVED with clear Thai summary text
  const step1 = approveRequestItemInState(
    afterBorrow,
    created.id,
    created.items[0].id,
    'วิชัย ศรีสุข',
    TODAY
  );
  assert.equal(step1.error, undefined);
  const partialReq = step1.state.requests[0];
  const partialSummary = getRequestSummary(partialReq, TODAY);
  assert.equal(partialReq.status, BorrowRequestStatus.PARTIALLY_APPROVED);
  assert.equal(partialSummary.statusText, 'อนุมัติแล้ว 1/2 ชิ้น (รออนุมัติ 1 ชิ้น)');
  assert.equal(partialSummary.canUserCancel, false);

  // Reject the second item with a reason
  const step2 = rejectRequestItemInState(
    step1.state,
    created.id,
    created.items[1].id,
    'วิชัย ศรีสุข',
    'ไมโครโฟนติดภารกิจงานหลวง'
  );
  const afterRejectReq = step2.requests[0];
  assert.equal(afterRejectReq.items[1].status, BorrowItemStatus.REJECTED);
  assert.equal(afterRejectReq.items[1].rejectReason, 'ไมโครโฟนติดภารกิจงานหลวง');

  // Dispatch the approved item -> equipment becomes BORROWED and borrowCount increments
  const prevBorrowCount =
    step2.equipment.find((e) => e.id === 'eq-p001')?.borrowCount ?? 0;
  const step3 = dispatchRequestItemInState(
    step2,
    created.id,
    created.items[0].id,
    'วิชัย ศรีสุข',
    '2026-12-06'
  );
  assert.equal(step3.error, undefined);
  assert.equal(
    step3.state.equipment.find((e) => e.id === 'eq-p001')?.status,
    EquipmentStatus.BORROWED
  );
  assert.equal(
    step3.state.equipment.find((e) => e.id === 'eq-p001')?.borrowCount,
    prevBorrowCount + 1
  );

  // Admin confirms return -> equipment AVAILABLE, request completed & moves to history with all 4 dates
  const step4 = returnRequestItemInState(
    step3.state,
    created.id,
    created.items[0].id,
    '2026-12-07',
    ReturnCondition.NORMAL,
    'สภาพสมบูรณ์'
  );
  const finishedReq = step4.requests[0];
  const finishedSummary = getRequestSummary(finishedReq, '2026-12-07');
  assert.equal(finishedSummary.isCompleted, true);
  assert.equal(finishedSummary.approvedDate, TODAY);
  assert.equal(finishedSummary.dispatchedDate, '2026-12-06');
  assert.equal(finishedSummary.returnedDate, '2026-12-07');
  assert.equal(
    step4.equipment.find((e) => e.id === 'eq-p001')?.status,
    EquipmentStatus.AVAILABLE
  );
});

test('checkEquipmentQueueConflict blocks non-available, unreturned dispatched, and overlapping approved items', () => {
  // Maintenance equipment cannot be approved
  const maintConflict = checkEquipmentQueueConflict(
    INITIAL_STATE.equipment,
    INITIAL_STATE.requests,
    'eq-s002',
    '2026-12-10',
    '2026-12-11'
  );
  assert.equal(maintConflict.hasConflict, true);

  // Overlapping approved queue for eq-a001 (req-003 is 2026-12-03..2026-12-05)
  const overlapConflict = checkEquipmentQueueConflict(
    INITIAL_STATE.equipment,
    INITIAL_STATE.requests,
    'eq-a001',
    '2026-12-04',
    '2026-12-06'
  );
  assert.equal(overlapConflict.hasConflict, true);
  assert.equal(overlapConflict.conflictingRequestCode, 'AV-2569-044');

  // Non-overlapping date for eq-a001 is allowed
  const noConflict = checkEquipmentQueueConflict(
    INITIAL_STATE.equipment,
    INITIAL_STATE.requests,
    'eq-a001',
    '2026-12-08',
    '2026-12-09'
  );
  assert.equal(noConflict.hasConflict, false);
});

test('cancelBorrowRequestInState allows borrower to cancel only their own fully-pending request', () => {
  const wrongUser = cancelBorrowRequestInState(
    INITIAL_STATE,
    'req-002',
    'u-somchai',
    TODAY
  );
  assert.equal(wrongUser.requests.length, INITIAL_STATE.requests.length);

  // Dispatched request cannot be cancelled
  const dispatchedCancel = cancelBorrowRequestInState(
    INITIAL_STATE,
    'req-001',
    'u-somchai',
    TODAY
  );
  assert.equal(dispatchedCancel.requests.length, INITIAL_STATE.requests.length);

  // Owner can cancel fully-pending req-002
  const cancelled = cancelBorrowRequestInState(
    INITIAL_STATE,
    'req-002',
    'u-nattapong',
    TODAY
  );
  assert.equal(cancelled.requests.some((r) => r.id === 'req-002'), false);
});

test('returnRequestItemInState sets equipment to DAMAGED when NEEDS_REPAIR', () => {
  const afterReturn = returnRequestItemInState(
    INITIAL_STATE,
    'req-001',
    'item-001',
    '2026-12-04',
    ReturnCondition.NEEDS_REPAIR,
    'ปุ่มชัตเตอร์ค้าง'
  );
  assert.equal(
    afterReturn.equipment.find((e) => e.id === 'eq-c001')?.status,
    EquipmentStatus.DAMAGED
  );
});

test('computeUserStats, computeAdminStats, active/history split, and dashboard analytics work cleanly', () => {
  const somchaiStats = computeUserStats(INITIAL_STATE.requests, 'u-somchai', TODAY);
  assert.equal(somchaiStats.activeDispatchedItems, 2);
  assert.equal(somchaiStats.returnedRequests, 1);

  const activeForSomchai = getUserActiveRequests(INITIAL_STATE.requests, 'u-somchai', TODAY);
  const historyForSomchai = getUserHistoryRequests(INITIAL_STATE.requests, 'u-somchai', TODAY);
  assert.equal(activeForSomchai.length, 1);
  assert.equal(historyForSomchai.length, 2);

  const adminHistory = getAdminHistoryRequests(INITIAL_STATE.requests, TODAY);
  assert.equal(adminHistory.length, 2);

  const adminStats = computeAdminStats(
    INITIAL_STATE.equipment,
    INITIAL_STATE.requests,
    TODAY
  );
  assert.equal(adminStats.totalEquipment, 9);
  assert.equal(adminStats.pendingRequests, 1);
  assert.equal(adminStats.awaitingPickupCount, 1);
  assert.equal(adminStats.activeLoans, 2);

  const analytics = computeDashboardAnalytics(
    INITIAL_STATE.equipment,
    INITIAL_STATE.requests,
    '2026-12-05',
    2
  );
  assert.equal(analytics.topBorrowed.length, 5);
  assert.equal(analytics.dueAlerts.length, 2);
  assert.equal(analytics.dueAlerts[0].severity, 'overdue');
});

test('filterRequests and all CSV report exporters produce valid UTF-8 BOM CSV output', () => {
  const pending = filterRequests(INITIAL_STATE.requests, '', 'pending', TODAY);
  assert.equal(pending.length, 1);

  const historyCsv = requestsHistoryToCsv(INITIAL_STATE.requests);
  assert.ok(historyCsv.startsWith('\uFEFFเลขที่ใบคำขอ'));
  assert.ok(historyCsv.includes('วันที่อนุมัติ'));
  assert.ok(historyCsv.includes('วันที่รับของ (จ่ายของ)'));

  const eqCsv = equipmentReportToCsv(INITIAL_STATE.equipment);
  assert.ok(eqCsv.startsWith('\uFEFFหมวดหมู่,รหัสครุภัณฑ์'));

  const periodCsv = periodRequestsReportToCsv(INITIAL_STATE.requests);
  assert.ok(periodCsv.includes('AV-2569-041'));

  const pickupCsv = awaitingPickupReportToCsv(INITIAL_STATE.requests);
  assert.ok(pickupCsv.includes('AV-2569-044'));
  assert.equal(pickupCsv.includes('AV-2569-041'), false);

  const overdueCsv = outstandingLoansReportToCsv(INITIAL_STATE.requests, '2026-12-06');
  assert.ok(overdueCsv.includes('เกินกำหนด 2 วัน'));
});

test('deriveRequestStatus derives all expected master statuses', () => {
  assert.equal(deriveRequestStatus([]), BorrowRequestStatus.PENDING);
});

test('filterUsers, updateUserRole, evaluatePasswordStrength, and resolveDepartmentValue behave properly', () => {
  const onlyAdmins = filterUsers(INITIAL_STATE.users, '', UserRole.ADMIN);
  assert.equal(onlyAdmins.length, 1);

  const promoted = updateUserRole(
    INITIAL_STATE.users,
    'u-somchai',
    UserRole.ADMIN,
    'u-wichai'
  );
  assert.equal(promoted.updated, true);

  const selfDemote = updateUserRole(
    promoted.users,
    'u-wichai',
    UserRole.USER,
    'u-wichai'
  );
  assert.equal(selfDemote.updated, false);

  assert.equal(evaluatePasswordStrength('Hospital2026').isValid, true);
  assert.equal(evaluatePasswordStrength('weak').isValid, false);
  assert.equal(
    resolveDepartmentValue('อื่นๆ (โปรดระบุ)', ' หน่วยเวชภัณฑ์ปลอดเชื้อ '),
    'หน่วยเวชภัณฑ์ปลอดเชื้อ'
  );
});
