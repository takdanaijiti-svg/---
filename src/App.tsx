import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminHistoryView } from './components/AdminHistoryView';
import { AdminInventoryView } from './components/AdminInventoryView';
import { AdminLayout } from './components/AdminLayout';
import { AdminRequestsView } from './components/AdminRequestsView';
import { AdminUsersView } from './components/AdminUsersView';
import { AuthView } from './components/AuthView';
import { BorrowCatalogView } from './components/BorrowCatalogView';
import { PrintSlipModal } from './components/PrintSlipModal';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { ReturnModal } from './components/ReturnModal';
import { UserHistoryView } from './components/UserHistoryView';
import { UserHomeView } from './components/UserHomeView';
import { UserNavbar } from './components/UserNavbar';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  approveBorrowRecordInDb,
  cancelBorrowRecordInDb,
  confirmReturnRecordInDb,
  createBorrowRecordsInDb,
  createEquipmentInDb,
  deleteEquipmentInDb,
  ensureUserProfileFromAuth,
  fetchAllUsers,
  fetchBorrowRecords,
  fetchCategories,
  fetchEquipment,
  isIncompleteUserProfile,
  rejectBorrowRecordInDb,
  requestReturnRecordInDb,
  signOutSupabase,
  translateSupabaseError,
  updateEquipmentInDb,
  updateUserRoleInDb,
  upsertOwnUserProfile,
} from './services/supabaseService';
import {
  AdminTab,
  BorrowRecord,
  BorrowStatus,
  CategoryItem,
  EquipmentItem,
  ReturnCondition,
  UserAccount,
  UserRole,
  UserTab,
} from './types/equipment';
import { updateUserRole } from './utils/borrowLogic';

function formatIsoOffsetDays(daysOffset: number): string {
  const dt = new Date(Date.now() + daysOffset * 86400000);
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function App() {
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<{
    id: string;
    email: string;
    defaultName: string;
  } | null>(null);
  const [viewRole, setViewRole] = useState<UserRole>(UserRole.USER);

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);
  const [records, setRecords] = useState<BorrowRecord[]>([]);

  const [userTab, setUserTab] = useState<UserTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [returnModalState, setReturnModalState] = useState<{
    record: BorrowRecord;
    mode: 'user-request' | 'admin-confirm';
  } | null>(null);
  const [printSlipRecord, setPrintSlipRecord] = useState<BorrowRecord | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const authFlowActiveRef = useRef<boolean>(false);
  const currentUserIdRef = useRef<string | null>(null);

  const todayIso = formatIsoOffsetDays(0);
  const defaultBorrowDate = formatIsoOffsetDays(1);
  const defaultDueDate = formatIsoOffsetDays(2);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const loadAppData = useCallback(
    async (profile: UserAccount, options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setRefreshing(true);
      } else {
        setDataLoading(true);
      }
      const errors: string[] = [];

      const categoriesTask = fetchCategories()
        .then((loadedCategories) => {
          setCategories(loadedCategories);
        })
        .catch((err) => {
          errors.push(translateSupabaseError(err, 'ไม่สามารถโหลดหมวดหมู่อุปกรณ์ได้'));
        });

      const equipmentTask = fetchEquipment()
        .then((loadedEquipment) => {
          setEquipment(loadedEquipment);
        })
        .catch((err) => {
          errors.push(translateSupabaseError(err, 'ไม่สามารถโหลดรายการอุปกรณ์ได้'));
        });

      const recordsTask = fetchBorrowRecords(profile)
        .then((loadedRecords) => {
          setRecords(loadedRecords);
        })
        .catch((err) => {
          errors.push(translateSupabaseError(err, 'ไม่สามารถโหลดประวัติคำขอยืม-คืนได้'));
        });

      const usersTask =
        profile.role === UserRole.ADMIN
          ? fetchAllUsers()
              .then((loadedUsers) => {
                setUsers(loadedUsers);
              })
              .catch((err) => {
                errors.push(translateSupabaseError(err, 'ไม่สามารถโหลดรายชื่อผู้ใช้งานได้'));
              })
          : Promise.resolve().then(() => {
              setUsers([]);
            });

      await Promise.allSettled([
        categoriesTask,
        equipmentTask,
        recordsTask,
        usersTask,
      ]);

      if (errors.length > 0 && !silent) {
        showToast(errors[0]);
      }
      if (silent) {
        setRefreshing(false);
      } else {
        setDataLoading(false);
      }
    },
    [showToast]
  );

  // Real-time background synchronization via Supabase Realtime
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client || !currentUser) return;
    let timerId: number | undefined;
    const scheduleRefresh = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        void loadAppData(currentUser, { silent: true });
      }, 450);
    };

    const channel = client
      .channel(`av-sync-${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'equipment' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'borrow_records' },
        scheduleRefresh
      )
      .subscribe();

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      void client.removeChannel(channel);
    };
  }, [currentUser, loadAppData]);

  const handleManualRefresh = useCallback(async () => {
    if (!currentUser || refreshing) return;
    await loadAppData(currentUser, { silent: true });
    showToast('อัปเดตข้อมูลล่าสุดเรียบร้อยแล้ว');
  }, [currentUser, loadAppData, refreshing, showToast]);

  const syncAuthUser = useCallback(
    async (authUser: User | null) => {
      if (!authUser) {
        currentUserIdRef.current = null;
        setCurrentUser(null);
        setPendingGoogleAuth(null);
        setUsers([]);
        setCategories([]);
        setEquipment([]);
        setRecords([]);
        setViewRole(UserRole.USER);
        setAuthLoading(false);
        return;
      }

      if (currentUserIdRef.current === authUser.id) {
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await ensureUserProfileFromAuth(authUser);
        if (!profile) {
          const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
          const defaultName =
            typeof meta.full_name === 'string' && meta.full_name.trim()
              ? meta.full_name.trim()
              : typeof meta.name === 'string' && meta.name.trim()
                ? meta.name.trim()
                : '';
          setPendingGoogleAuth({
            id: authUser.id,
            email: authUser.email ?? '',
            defaultName,
          });
          currentUserIdRef.current = null;
          setCurrentUser(null);
        } else {
          currentUserIdRef.current = profile.id;
          setPendingGoogleAuth(null);
          setCurrentUser(profile);
          setViewRole(profile.role);
          await loadAppData(profile);
        }
      } catch (err) {
        showToast(translateSupabaseError(err, 'เกิดข้อผิดพลาดในการตรวจสอบสิทธิ์ผู้ใช้'));
      } finally {
        setAuthLoading(false);
      }
    },
    [loadAppData, showToast]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active || authFlowActiveRef.current) return;
      void syncAuthUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active || authFlowActiveRef.current) return;
      void syncAuthUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [syncAuthUser]);

  const handleAuthSuccess = async (profileFromAuth?: UserAccount | null) => {
    if (profileFromAuth) {
      if (isIncompleteUserProfile(profileFromAuth)) {
        currentUserIdRef.current = null;
        setCurrentUser(null);
        setPendingGoogleAuth({
          id: profileFromAuth.id,
          email: profileFromAuth.email,
          defaultName: profileFromAuth.name,
        });
        return;
      }
      currentUserIdRef.current = profileFromAuth.id;
      setPendingGoogleAuth(null);
      setCurrentUser(profileFromAuth);
      setViewRole(profileFromAuth.role);
      setUserTab('home');
      setAdminTab('overview');
      await loadAppData(profileFromAuth);
      showToast(`ยินดีต้อนรับ, คุณ${profileFromAuth.name}`);
      return;
    }
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await syncAuthUser(data.user);
    }
  };

  const handleCompleteGoogleProfile = async (payload: {
    id: string;
    email: string;
    name: string;
    department: string;
    phone: string;
  }) => {
    const profile = await upsertOwnUserProfile(payload);
    currentUserIdRef.current = profile.id;
    setPendingGoogleAuth(null);
    setCurrentUser(profile);
    setViewRole(profile.role);
    setUserTab('home');
    await loadAppData(profile);
    showToast(`บันทึกข้อมูลเรียบร้อย ยินดีต้อนรับ, คุณ${profile.name}`);
  };

  const handleUpdateOwnProfile = async (payload: {
    name: string;
    department: string;
    phone: string;
  }) => {
    if (!currentUser) return;
    const updated = await upsertOwnUserProfile({
      id: currentUser.id,
      email: currentUser.email,
      name: payload.name,
      department: payload.department,
      phone: payload.phone,
    });
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast('บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว');
  };

  const handleLogout = async () => {
    try {
      await signOutSupabase();
      currentUserIdRef.current = null;
      setCurrentUser(null);
      setPendingGoogleAuth(null);
      setViewRole(UserRole.USER);
      setUserTab('home');
      setAdminTab('overview');
      setUsers([]);
      setCategories([]);
      setEquipment([]);
      setRecords([]);
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถออกจากระบบได้'));
    }
  };

  const handleSwitchToAdmin = () => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    setViewRole(UserRole.ADMIN);
    setAdminTab('overview');
    showToast('สลับเป็นมุมมองผู้ดูแลระบบ (Admin)');
  };

  const handleSwitchToUser = () => {
    if (!currentUser) return;
    setViewRole(UserRole.USER);
    setUserTab('home');
    showToast('สลับเป็นมุมมองผู้ใช้งาน (User)');
  };

  const handleChangeUserRole = async (targetUserId: string, nextRole: UserRole) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    const validation = updateUserRole(users, targetUserId, nextRole, currentUser.id);
    if (!validation.updated) {
      if (validation.error) showToast(validation.error);
      return;
    }

    try {
      const updatedUser = await updateUserRoleInDb(targetUserId, nextRole);
      setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
      const roleLabel =
        nextRole === UserRole.ADMIN ? 'ผู้ดูแลระบบ (Admin)' : 'ผู้ใช้งานทั่วไป (User)';
      showToast(`เปลี่ยนสิทธิ์ของ ${updatedUser.name} เป็น ${roleLabel} แล้ว`);
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถเปลี่ยนสิทธิ์ผู้ใช้งานได้'));
    }
  };

  const handleSubmitBorrow = async (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => {
    if (!currentUser) return;
    try {
      await createBorrowRecordsInDb({
        user: currentUser,
        equipmentIds: payload.equipmentIds,
        usageLocation: payload.usageLocation,
        borrowDate: payload.borrowDate,
        dueDate: payload.dueDate,
        purpose: payload.purpose,
      });
      const updatedRecords = await fetchBorrowRecords(currentUser);
      setRecords(updatedRecords);
      setUserTab('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast('ส่งคำขอยืมเรียบร้อยแล้ว (รออนุมัติจากเจ้าหน้าที่)');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถส่งคำขอยืมได้'));
    }
  };

  const handleCancelRequest = async (recordId: string) => {
    if (!currentUser) return;
    try {
      await cancelBorrowRecordInDb(recordId, currentUser.id);
      setRecords((prev) => prev.filter((r) => r.id !== recordId));
      showToast('ยกเลิกคำขอยืมเรียบร้อยแล้ว');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถยกเลิกคำขอยืมได้'));
    }
  };

  const handleUserRequestReturn = async (recordId: string, note: string) => {
    if (!currentUser) return;
    try {
      await requestReturnRecordInDb(recordId, currentUser.id, note);
      const updatedRecords = await fetchBorrowRecords(currentUser);
      setRecords(updatedRecords);
      setReturnModalState(null);
      showToast(
        'แจ้งคืนแล้ว กรุณานำอุปกรณ์มาส่งคืนที่ห้องงานเวชนิทัศน์และโสตทัศนศึกษา'
      );
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถแจ้งคืนอุปกรณ์ได้'));
    }
  };

  const handleAdminConfirmReturn = async (
    recordId: string,
    condition: ReturnCondition,
    note: string
  ) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    const target = records.find((r) => r.id === recordId);
    if (!target) return;

    try {
      await confirmReturnRecordInDb(target, todayIso, condition, note);
      await loadAppData(currentUser);
      setReturnModalState(null);
      showToast('ยืนยันรับคืนอุปกรณ์เรียบร้อยแล้ว');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถยืนยันรับคืนอุปกรณ์ได้'));
    }
  };

  const handleApproveRequest = async (recordId: string) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    const target = records.find((r) => r.id === recordId);
    if (!target) return;

    try {
      await approveBorrowRecordInDb(target, currentUser.name);
      await loadAppData(currentUser);
      showToast('อนุมัติคำขอยืมอุปกรณ์เรียบร้อยแล้ว');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถอนุมัติคำขอยืมได้'));
      await loadAppData(currentUser);
    }
  };

  const handleRejectRequest = async (recordId: string) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    try {
      await rejectBorrowRecordInDb(
        recordId,
        currentUser.name,
        'ไม่อนุมัติคำขอโดยเจ้าหน้าที่'
      );
      await loadAppData(currentUser);
      showToast('ปฏิเสธคำขอยืมเรียบร้อยแล้ว');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถปฏิเสธคำขอยืมได้'));
    }
  };

  const handleAddEquipment = async (item: Omit<EquipmentItem, 'id'>) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    try {
      const created = await createEquipmentInDb(item, categories);
      const refreshedCats = await fetchCategories();
      setCategories(refreshedCats);
      setEquipment((prev) => [created, ...prev]);
      showToast(`เพิ่มอุปกรณ์ ${created.name} (${created.code}) แล้ว`);
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถเพิ่มอุปกรณ์ได้'));
    }
  };

  const handleUpdateEquipment = async (updated: EquipmentItem) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    try {
      const saved = await updateEquipmentInDb(updated, categories);
      setEquipment((prev) => prev.map((eq) => (eq.id === saved.id ? saved : eq)));
      showToast(`อัปเดตข้อมูล ${saved.name} แล้ว`);
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้'));
    }
  };

  const handleDeleteEquipment = async (id: string) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    try {
      await deleteEquipmentInDb(id);
      setEquipment((prev) => prev.filter((eq) => eq.id !== id));
      showToast('ลบรายการอุปกรณ์ออกจากคลังแล้ว');
    } catch (err) {
      showToast(translateSupabaseError(err, 'ไม่สามารถลบอุปกรณ์ได้'));
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="w-7 h-7 animate-spin text-[#0D7A6E]" aria-hidden="true" />
        <p className="text-sm font-medium">กำลังตรวจสอบข้อมูลการเข้าสู่ระบบ...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthView
        isSupabaseConfigured={isSupabaseConfigured}
        pendingGoogleAuth={pendingGoogleAuth}
        onCompleteGoogleProfile={handleCompleteGoogleProfile}
        onCancelGoogleProfile={handleLogout}
        onAuthFlowChange={(active) => {
          authFlowActiveRef.current = active;
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  const pendingCount = records.filter(
    (r) => r.status === BorrowStatus.PENDING || r.status === BorrowStatus.RETURN_PENDING
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {viewRole === UserRole.ADMIN && currentUser.role === UserRole.ADMIN ? (
        <AdminLayout
          activeTab={adminTab}
          onSelectTab={setAdminTab}
          user={currentUser}
          pendingCount={pendingCount}
          onSwitchToUser={handleSwitchToUser}
          onOpenProfileSettings={() => setProfileModalOpen(true)}
          onRefresh={() => void handleManualRefresh()}
          isRefreshing={refreshing}
          onLogout={() => void handleLogout()}
        >
          {dataLoading && equipment.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#0D7A6E]" aria-hidden="true" />
              <span className="text-sm">กำลังโหลดข้อมูลจากฐานข้อมูล...</span>
            </div>
          ) : (
            <>
              {adminTab === 'overview' && (
                <AdminDashboardView
                  equipment={equipment}
                  records={records}
                  todayIso={todayIso}
                  onApprove={(id) => void handleApproveRequest(id)}
                  onReject={(id) => void handleRejectRequest(id)}
                  onRequestReturn={(rec) =>
                    setReturnModalState({ record: rec, mode: 'admin-confirm' })
                  }
                  onGoRequests={() => setAdminTab('requests')}
                  onGoInventory={() => setAdminTab('inventory')}
                />
              )}
              {adminTab === 'requests' && (
                <AdminRequestsView
                  records={records}
                  todayIso={todayIso}
                  onApprove={(id) => void handleApproveRequest(id)}
                  onReject={(id) => void handleRejectRequest(id)}
                  onRequestReturn={(rec) =>
                    setReturnModalState({ record: rec, mode: 'admin-confirm' })
                  }
                  onPrintSlip={(rec) => setPrintSlipRecord(rec)}
                />
              )}
              {adminTab === 'inventory' && (
                <AdminInventoryView
                  equipment={equipment}
                  categories={categories}
                  onAddEquipment={(item) => void handleAddEquipment(item)}
                  onUpdateEquipment={(item) => void handleUpdateEquipment(item)}
                  onDeleteEquipment={(id) => void handleDeleteEquipment(id)}
                />
              )}
              {adminTab === 'history' && (
                <AdminHistoryView
                  records={records}
                  todayIso={todayIso}
                  onPrintSlip={(rec) => setPrintSlipRecord(rec)}
                />
              )}
              {adminTab === 'users' && (
                <AdminUsersView
                  users={users}
                  currentUser={currentUser}
                  onChangeUserRole={(id, nextRole) => void handleChangeUserRole(id, nextRole)}
                />
              )}
            </>
          )}
        </AdminLayout>
      ) : (
        <UserNavbar
          activeTab={userTab}
          onSelectTab={(tab) => {
            setUserTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          user={currentUser}
          onSwitchToAdmin={handleSwitchToAdmin}
          onOpenProfileSettings={() => setProfileModalOpen(true)}
          onRefresh={() => void handleManualRefresh()}
          isRefreshing={refreshing}
          onLogout={() => void handleLogout()}
        >
          {dataLoading && equipment.length === 0 && records.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#0D7A6E]" aria-hidden="true" />
              <span className="text-sm">กำลังโหลดข้อมูลจากฐานข้อมูล...</span>
            </div>
          ) : (
            <>
              {userTab === 'home' && (
                <UserHomeView
                  user={currentUser}
                  records={records}
                  todayIso={todayIso}
                  onGoBorrow={() => setUserTab('borrow')}
                  onGoHistory={() => setUserTab('history')}
                  onRequestReturn={(rec) =>
                    setReturnModalState({ record: rec, mode: 'user-request' })
                  }
                  onCancelRequest={(id) => void handleCancelRequest(id)}
                  onPrintSlip={(rec) => setPrintSlipRecord(rec)}
                  onSwitchToAdmin={handleSwitchToAdmin}
                  onOpenProfileSettings={() => setProfileModalOpen(true)}
                  onRefresh={() => void handleManualRefresh()}
                  isRefreshing={refreshing}
                  onLogout={() => void handleLogout()}
                />
              )}

              {userTab === 'borrow' && (
                <BorrowCatalogView
                  user={currentUser}
                  equipment={equipment}
                  categories={categories}
                  defaultBorrowDate={defaultBorrowDate}
                  defaultDueDate={defaultDueDate}
                  onSubmitBorrow={(payload) => void handleSubmitBorrow(payload)}
                />
              )}

              {userTab === 'history' && (
                <UserHistoryView
                  user={currentUser}
                  records={records}
                  onPrintSlip={(rec) => setPrintSlipRecord(rec)}
                />
              )}
            </>
          )}
        </UserNavbar>
      )}

      {/* Return Modal */}
      <ReturnModal
        record={returnModalState?.record ?? null}
        mode={returnModalState?.mode ?? 'user-request'}
        onClose={() => setReturnModalState(null)}
        onUserRequestReturn={(id, note) => void handleUserRequestReturn(id, note)}
        onAdminConfirmReturn={(id, cond, note) =>
          void handleAdminConfirmReturn(id, cond, note)
        }
      />

      {/* Print Borrow-Return Slip Modal */}
      <PrintSlipModal
        record={printSlipRecord}
        todayIso={todayIso}
        onClose={() => setPrintSlipRecord(null)}
      />

      {/* Profile Settings Modal */}
      <ProfileSettingsModal
        open={profileModalOpen}
        user={currentUser}
        onClose={() => setProfileModalOpen(false)}
        onSave={handleUpdateOwnProfile}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 right-4 left-4 md:left-auto md:w-auto z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium shadow-lg"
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
