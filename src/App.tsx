import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminHistoryView } from './components/AdminHistoryView';
import { AdminInventoryView } from './components/AdminInventoryView';
import { AdminLayout } from './components/AdminLayout';
import { AdminRequestsView } from './components/AdminRequestsView';
import { AdminUsersView } from './components/AdminUsersView';
import { AuthView } from './components/AuthView';
import { BorrowCatalogView } from './components/BorrowCatalogView';
import { ReturnModal } from './components/ReturnModal';
import { UserHistoryView } from './components/UserHistoryView';
import { UserHomeView } from './components/UserHomeView';
import { UserNavbar } from './components/UserNavbar';
import { INITIAL_STATE } from './data/seedData';
import {
  AdminTab,
  AppState,
  BorrowRecord,
  BorrowStatus,
  EquipmentCategory,
  EquipmentItem,
  ReturnCondition,
  UserAccount,
  UserRole,
  UserTab,
} from './types/equipment';
import {
  approveBorrowRecord,
  cancelBorrowRecord,
  createBorrowSubmission,
  rejectBorrowRecord,
  requestReturnRecord,
  returnEquipmentRecord,
  updateUserRole,
} from './utils/borrowLogic';

const STORAGE_STATE_KEY = 'av_hospital_state_v2';
const STORAGE_SESSION_KEY = 'av_hospital_session_v1';
const TODAY_ISO = '2026-12-02';
const DEFAULT_BORROW_DATE = '2026-12-03';
const DEFAULT_DUE_DATE = '2026-12-04';

function normalizeCategory(raw: string): EquipmentCategory {
  switch (raw) {
    case 'กล้อง':
      return EquipmentCategory.CAMERA;
    case 'ลำโพงและเสียง':
      return EquipmentCategory.AUDIO;
    case 'อุปกรณ์เสริม':
      return EquipmentCategory.CONFERENCE;
    default:
      return Object.values(EquipmentCategory).includes(raw as EquipmentCategory)
        ? (raw as EquipmentCategory)
        : EquipmentCategory.CONFERENCE;
  }
}

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed?.users?.length && parsed?.equipment?.length && Array.isArray(parsed?.records)) {
        return {
          ...parsed,
          equipment: parsed.equipment.map((eq) => ({
            ...eq,
            category: normalizeCategory(eq.category),
          })),
          records: parsed.records.map((rec) => ({
            ...rec,
            equipmentCategory: normalizeCategory(rec.equipmentCategory),
          })),
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return INITIAL_STATE;
}

interface SessionInfo {
  userId: string;
  viewRole: UserRole;
}

function loadInitialSession(users: UserAccount[]): SessionInfo | null {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const roleParam = params.get('role');
      const targetUser =
        roleParam === 'admin'
          ? users.find((u) => u.role === UserRole.ADMIN) ?? users[1]
          : users.find((u) => u.role === UserRole.USER) ?? users[0];
      return {
        userId: targetUser.id,
        viewRole: targetUser.role,
      };
    }

    const raw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SessionInfo;
      if (parsed?.userId) {
        const matched = users.find((u) => u.id === parsed.userId);
        if (matched) {
          return {
            userId: matched.id,
            viewRole:
              matched.role === UserRole.ADMIN && parsed.viewRole === UserRole.ADMIN
                ? UserRole.ADMIN
                : UserRole.USER,
          };
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => loadInitialState());
  const [session, setSession] = useState<SessionInfo | null>(() =>
    loadInitialSession(loadInitialState().users)
  );
  const [userTab, setUserTab] = useState<UserTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [returnModalState, setReturnModalState] = useState<{
    record: BorrowRecord;
    mode: 'user-request' | 'admin-confirm';
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore quota errors
    }
  }, [appState]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(STORAGE_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [session]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const currentUser = useMemo(() => {
    if (!session) return null;
    return appState.users.find((u) => u.id === session.userId) ?? null;
  }, [appState.users, session]);

  const showToast = (msg: string) => setToastMessage(msg);

  const handleLoginSuccess = (user: UserAccount) => {
    setSession({ userId: user.id, viewRole: user.role });
    setUserTab('home');
    setAdminTab('overview');
    showToast(`ยินดีต้อนรับ, คุณ${user.name}`);
  };

  const handleRegisterSuccess = (newUser: UserAccount) => {
    setAppState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
    setSession({ userId: newUser.id, viewRole: UserRole.USER });
    setUserTab('home');
    showToast(`สมัครสมาชิกและเข้าสู่ระบบสำเร็จ`);
  };

  const handleLogout = () => {
    setSession(null);
    setUserTab('home');
    setAdminTab('overview');
  };

  const handleSwitchToAdmin = () => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    setSession({ userId: currentUser.id, viewRole: UserRole.ADMIN });
    setAdminTab('overview');
    showToast('สลับเป็นมุมมองผู้ดูแลระบบ (Admin)');
  };

  const handleSwitchToUser = () => {
    if (!currentUser) return;
    setSession({ userId: currentUser.id, viewRole: UserRole.USER });
    setUserTab('home');
    showToast('สลับเป็นมุมมองผู้ใช้งาน (User)');
  };

  const handleChangeUserRole = (targetUserId: string, nextRole: UserRole) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    const result = updateUserRole(appState.users, targetUserId, nextRole, currentUser.id);
    if (!result.updated) {
      if (result.error) {
        showToast(result.error);
      }
      return;
    }
    const target = result.users.find((u) => u.id === targetUserId);
    setAppState((prev) => ({
      ...prev,
      users: result.users,
    }));
    if (target) {
      const roleLabel =
        nextRole === UserRole.ADMIN ? 'ผู้ดูแลระบบ (Admin)' : 'ผู้ใช้งานทั่วไป (User)';
      showToast(`เปลี่ยนสิทธิ์ของ ${target.name} เป็น ${roleLabel} แล้ว`);
    }
  };

  const handleSubmitBorrow = (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => {
    if (!currentUser) return;
    setAppState((prev) =>
      createBorrowSubmission(prev, {
        user: currentUser,
        ...payload,
        initialStatus: BorrowStatus.PENDING,
      })
    );
    setUserTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('ส่งคำขอยืมเรียบร้อยแล้ว (รออนุมัติจากเจ้าหน้าที่)');
  };

  const handleCancelRequest = (recordId: string) => {
    if (!currentUser) return;
    setAppState((prev) => cancelBorrowRecord(prev, recordId, currentUser.id));
    showToast('ยกเลิกคำขอยืมเรียบร้อยแล้ว');
  };

  const handleUserRequestReturn = (recordId: string, note: string) => {
    setAppState((prev) => requestReturnRecord(prev, recordId, note));
    setReturnModalState(null);
    showToast(
      'แจ้งคืนแล้ว กรุณานำอุปกรณ์มาส่งคืนที่ห้องงานเวชนิทัศน์และโสตทัศนศึกษา'
    );
  };

  const handleAdminConfirmReturn = (
    recordId: string,
    condition: ReturnCondition,
    note: string
  ) => {
    setAppState((prev) =>
      returnEquipmentRecord(prev, recordId, TODAY_ISO, condition, note)
    );
    setReturnModalState(null);
    showToast('ยืนยันรับคืนอุปกรณ์เรียบร้อยแล้ว');
  };

  const handleApproveRequest = (recordId: string) => {
    if (!currentUser) return;
    setAppState((prev) => approveBorrowRecord(prev, recordId, currentUser.name));
    showToast('อนุมัติคำขอยืมอุปกรณ์เรียบร้อยแล้ว');
  };

  const handleRejectRequest = (recordId: string) => {
    if (!currentUser) return;
    setAppState((prev) =>
      rejectBorrowRecord(prev, recordId, currentUser.name, 'ไม่อนุมัติคำขอโดยเจ้าหน้าที่')
    );
    showToast('ปฏิเสธคำขอยืมเรียบร้อยแล้ว');
  };

  const handleAddEquipment = (item: Omit<EquipmentItem, 'id'>) => {
    const newItem: EquipmentItem = {
      ...item,
      id: `eq-${Date.now()}`,
    };
    setAppState((prev) => ({
      ...prev,
      equipment: [newItem, ...prev.equipment],
    }));
    showToast(`เพิ่มอุปกรณ์ ${newItem.name} (${newItem.code}) แล้ว`);
  };

  const handleUpdateEquipment = (updated: EquipmentItem) => {
    setAppState((prev) => ({
      ...prev,
      equipment: prev.equipment.map((eq) => (eq.id === updated.id ? updated : eq)),
    }));
    showToast(`อัปเดตข้อมูล ${updated.name} แล้ว`);
  };

  const handleDeleteEquipment = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      equipment: prev.equipment.filter((eq) => eq.id !== id),
    }));
    showToast('ลบรายการอุปกรณ์ออกจากคลังแล้ว');
  };

  if (!currentUser || !session) {
    return (
      <AuthView
        users={appState.users}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
      />
    );
  }

  const pendingCount = appState.records.filter(
    (r) => r.status === BorrowStatus.PENDING || r.status === BorrowStatus.RETURN_PENDING
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {session.viewRole === UserRole.ADMIN && currentUser.role === UserRole.ADMIN ? (
        <AdminLayout
          activeTab={adminTab}
          onSelectTab={setAdminTab}
          user={currentUser}
          pendingCount={pendingCount}
          onSwitchToUser={handleSwitchToUser}
          onLogout={handleLogout}
        >
          {adminTab === 'overview' && (
            <AdminDashboardView
              equipment={appState.equipment}
              records={appState.records}
              todayIso={TODAY_ISO}
              onApprove={handleApproveRequest}
              onReject={handleRejectRequest}
              onRequestReturn={(rec) =>
                setReturnModalState({ record: rec, mode: 'admin-confirm' })
              }
              onGoRequests={() => setAdminTab('requests')}
              onGoInventory={() => setAdminTab('inventory')}
            />
          )}
          {adminTab === 'requests' && (
            <AdminRequestsView
              records={appState.records}
              todayIso={TODAY_ISO}
              onApprove={handleApproveRequest}
              onReject={handleRejectRequest}
              onRequestReturn={(rec) =>
                setReturnModalState({ record: rec, mode: 'admin-confirm' })
              }
            />
          )}
          {adminTab === 'inventory' && (
            <AdminInventoryView
              equipment={appState.equipment}
              onAddEquipment={handleAddEquipment}
              onUpdateEquipment={handleUpdateEquipment}
              onDeleteEquipment={handleDeleteEquipment}
            />
          )}
          {adminTab === 'history' && (
            <AdminHistoryView records={appState.records} todayIso={TODAY_ISO} />
          )}
          {adminTab === 'users' && (
            <AdminUsersView
              users={appState.users}
              currentUser={currentUser}
              onChangeUserRole={handleChangeUserRole}
            />
          )}
        </AdminLayout>
      ) : (
        <>
          <UserNavbar
            activeTab={userTab}
            onSelectTab={(tab) => {
              setUserTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            user={currentUser}
            onSwitchToAdmin={handleSwitchToAdmin}
            onLogout={handleLogout}
          />

          <main>
            {userTab === 'home' && (
              <UserHomeView
                user={currentUser}
                records={appState.records}
                todayIso={TODAY_ISO}
                onGoBorrow={() => setUserTab('borrow')}
                onGoHistory={() => setUserTab('history')}
                onRequestReturn={(rec) =>
                  setReturnModalState({ record: rec, mode: 'user-request' })
                }
                onCancelRequest={handleCancelRequest}
                onSwitchToAdmin={handleSwitchToAdmin}
                onLogout={handleLogout}
              />
            )}

            {userTab === 'borrow' && (
              <BorrowCatalogView
                user={currentUser}
                equipment={appState.equipment}
                defaultBorrowDate={DEFAULT_BORROW_DATE}
                defaultDueDate={DEFAULT_DUE_DATE}
                onSubmitBorrow={handleSubmitBorrow}
              />
            )}

            {userTab === 'history' && (
              <UserHistoryView
                user={currentUser}
                records={appState.records}
              />
            )}
          </main>
        </>
      )}

      {/* Return Modal */}
      <ReturnModal
        record={returnModalState?.record ?? null}
        mode={returnModalState?.mode ?? 'user-request'}
        onClose={() => setReturnModalState(null)}
        onUserRequestReturn={handleUserRequestReturn}
        onAdminConfirmReturn={handleAdminConfirmReturn}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-auto z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium shadow-lg"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </span>
          <button
            type="button"
            aria-label="ปิดการแจ้งเตือน"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
