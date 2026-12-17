import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdminHistoryView } from './components/AdminHistoryView';
import { AdminInventoryView } from './components/AdminInventoryView';
import { AdminLayout } from './components/AdminLayout';
import { AdminReportsView } from './components/AdminReportsView';
import { AdminRequestsView } from './components/AdminRequestsView';
import { AdminUsersView } from './components/AdminUsersView';
import { AuthView } from './components/AuthView';
import { BorrowCatalogView } from './components/BorrowCatalogView';
import { PrintSlipModal } from './components/PrintSlipModal';
import { ProfileSettingsModal } from './components/ProfileSettingsModal';
import { RejectReasonModal } from './components/RejectReasonModal';
import { ReturnModal } from './components/ReturnModal';
import { UserHistoryView } from './components/UserHistoryView';
import { UserHomeView } from './components/UserHomeView';
import { UserNavbar } from './components/UserNavbar';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  approveEntireRequestInDb,
  approveRequestItemInDb,
  cancelBorrowRequestInDb,
  confirmReturnItemInDb,
  createBorrowRequestInDb,
  createEquipmentInDb,
  deleteEquipmentInDb,
  dispatchEntireRequestInDb,
  dispatchRequestItemInDb,
  ensureUserProfileFromAuth,
  fetchAllUsers,
  fetchBorrowRequests,
  fetchCategories,
  fetchEquipment,
  isIncompleteUserProfile,
  rejectEntireRequestInDb,
  rejectRequestItemInDb,
  signOutSupabase,
  translateSupabaseError,
  updateEquipmentInDb,
  updateUserRoleInDb,
  upsertOwnUserProfile,
} from './services/supabaseService';
import {
  AdminTab,
  BorrowRequest,
  BorrowRequestItem,
  CategoryItem,
  EquipmentItem,
  ReturnCondition,
  UserAccount,
  UserRole,
  UserTab,
} from './types/equipment';
import { getRequestSummary, updateUserRole } from './utils/borrowLogic';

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
  const [requests, setRequests] = useState<BorrowRequest[]>([]);

  const [userTab, setUserTab] = useState<UserTab>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [returnTarget, setReturnTarget] = useState<{
    request: BorrowRequest;
    item: BorrowRequestItem;
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<
    | { scope: 'request'; request: BorrowRequest }
    | { scope: 'item'; request: BorrowRequest; item: BorrowRequestItem }
    | null
  >(null);
  const [printSlipRequest, setPrintSlipRequest] = useState<BorrowRequest | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const authFlowActiveRef = useRef<boolean>(false);
  const currentUserIdRef = useRef<string | null>(null);

  const todayIso = formatIsoOffsetDays(0);
  const defaultBorrowDate = todayIso;
  const defaultDueDate = formatIsoOffsetDays(1);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Tactile click-pulse feedback for every button across the app
  useEffect(() => {
    const handleGlobalButtonClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest('button');
      if (!button || button.disabled) return;
      button.classList.remove('btn-press-feedback');
      void button.offsetWidth;
      button.classList.add('btn-press-feedback');
      window.setTimeout(() => {
        button.classList.remove('btn-press-feedback');
      }, 450);
    };
    document.addEventListener('click', handleGlobalButtonClick, true);
    return () => document.removeEventListener('click', handleGlobalButtonClick, true);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const runBusyAction = useCallback(async (key: string, action: () => Promise<void>) => {
    setBusyActionKey(key);
    try {
      await action();
    } finally {
      setBusyActionKey((prev) => (prev === key ? null : prev));
    }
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

      const requestsTask = fetchBorrowRequests(profile)
        .then((loadedRequests) => {
          setRequests(loadedRequests);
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
        requestsTask,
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
        { event: '*', schema: 'public', table: 'borrow_requests' },
        scheduleRefresh
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'borrow_request_items' },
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
        setRequests([]);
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
      setRequests([]);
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

  // User actions
  const handleSubmitBorrow = async (payload: {
    equipmentIds: string[];
    usageLocation: string;
    borrowDate: string;
    dueDate: string;
    purpose: string;
    phone: string;
  }) => {
    if (!currentUser) return;
    await runBusyAction('submit-borrow', async () => {
      try {
        const createdCode = await createBorrowRequestInDb({
          user: currentUser,
          equipmentIds: payload.equipmentIds,
          usageLocation: payload.usageLocation,
          borrowDate: payload.borrowDate,
          dueDate: payload.dueDate,
          purpose: payload.purpose,
        });
        const updatedRequests = await fetchBorrowRequests(currentUser);
        setRequests(updatedRequests);
        setUserTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        showToast(
          createdCode
            ? `ส่งใบคำขอยืม ${createdCode} เรียบร้อยแล้ว (${payload.equipmentIds.length} ชิ้น)`
            : 'ส่งคำขอยืมเรียบร้อยแล้ว (รออนุมัติจากเจ้าหน้าที่)'
        );
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถส่งคำขอยืมได้'));
      }
    });
  };

  const handleCancelRequest = async (requestId: string) => {
    if (!currentUser) return;
    await runBusyAction(`cancel-${requestId}`, async () => {
      try {
        await cancelBorrowRequestInDb(requestId, currentUser.id);
        setRequests((prev) => prev.filter((r) => r.id !== requestId));
        showToast('ยกเลิกใบคำขอยืมเรียบร้อยแล้ว');
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถยกเลิกใบคำขอยืมได้'));
      }
    });
  };

  // Admin 4-step workflow actions
  const handleApproveEntireRequest = async (request: BorrowRequest) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`approve-req-${request.id}`, async () => {
      try {
        await approveEntireRequestInDb(request, currentUser.name, todayIso, currentUser.id);
        await loadAppData(currentUser, { silent: true });
        showToast(`อนุมัติใบคำขอ ${request.requestCode} ทั้งใบแล้ว (รอผู้ยืมมารับของ)`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถอนุมัติใบคำขอได้'));
        await loadAppData(currentUser, { silent: true });
      }
    });
  };

  const handleApproveItem = async (request: BorrowRequest, item: BorrowRequestItem) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`approve-item-${item.id}`, async () => {
      try {
        await approveRequestItemInDb(request, item, currentUser.name, todayIso, currentUser.id);
        await loadAppData(currentUser, { silent: true });
        showToast(`อนุมัติ ${item.equipmentCode} แล้ว (รอผู้ยืมมารับของ)`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถอนุมัติรายการอุปกรณ์ได้'));
        await loadAppData(currentUser, { silent: true });
      }
    });
  };

  const handleConfirmReject = async (reason: string) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN || !rejectTarget) return;
    await runBusyAction('reject-submit', async () => {
      try {
        if (rejectTarget.scope === 'request') {
          await rejectEntireRequestInDb(
            rejectTarget.request,
            currentUser.name,
            reason,
            currentUser.id
          );
          showToast(`บันทึกไม่อนุมัติใบคำขอ ${rejectTarget.request.requestCode} แล้ว`);
        } else {
          await rejectRequestItemInDb(
            rejectTarget.request,
            rejectTarget.item.id,
            currentUser.name,
            reason,
            currentUser.id
          );
          showToast(`บันทึกไม่อนุมัติ ${rejectTarget.item.equipmentCode} แล้ว`);
        }
        setRejectTarget(null);
        await loadAppData(currentUser, { silent: true });
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถบันทึกการไม่อนุมัติได้'));
      }
    });
  };

  const handleDispatchEntireRequest = async (request: BorrowRequest) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`dispatch-req-${request.id}`, async () => {
      try {
        await dispatchEntireRequestInDb(request, currentUser.name, todayIso, currentUser.id);
        await loadAppData(currentUser, { silent: true });
        showToast(`บันทึกจ่ายของใบคำขอ ${request.requestCode} เรียบร้อยแล้ว`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถบันทึกการจ่ายของได้'));
        await loadAppData(currentUser, { silent: true });
      }
    });
  };

  const handleDispatchItem = async (request: BorrowRequest, item: BorrowRequestItem) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`dispatch-item-${item.id}`, async () => {
      try {
        await dispatchRequestItemInDb(request, item, currentUser.name, todayIso, currentUser.id);
        await loadAppData(currentUser, { silent: true });
        showToast(`บันทึกจ่ายของ ${item.equipmentCode} ให้ผู้ยืมแล้ว`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถบันทึกการจ่ายของได้'));
        await loadAppData(currentUser, { silent: true });
      }
    });
  };

  const handleAdminConfirmReturn = async (
    request: BorrowRequest,
    item: BorrowRequestItem,
    condition: ReturnCondition,
    note: string
  ) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction('return-submit', async () => {
      try {
        await confirmReturnItemInDb(request, item, todayIso, condition, note);
        setReturnTarget(null);
        await loadAppData(currentUser, { silent: true });
        showToast(`บันทึกรับคืน ${item.equipmentCode} เรียบร้อยแล้ว`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถบันทึกรับคืนอุปกรณ์ได้'));
      }
    });
  };

  // Inventory actions
  const handleAddEquipment = async (item: Omit<EquipmentItem, 'id'>) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction('save-equipment', async () => {
      try {
        const created = await createEquipmentInDb(item, categories);
        const refreshedCats = await fetchCategories();
        setCategories(refreshedCats);
        setEquipment((prev) => [created, ...prev]);
        showToast(`เพิ่มอุปกรณ์ ${created.name} (${created.code}) แล้ว`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถเพิ่มอุปกรณ์ได้'));
      }
    });
  };

  const handleUpdateEquipment = async (updated: EquipmentItem) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`update-eq-${updated.id}`, async () => {
      try {
        const saved = await updateEquipmentInDb(updated, categories);
        setEquipment((prev) => prev.map((eq) => (eq.id === saved.id ? saved : eq)));
        showToast(`อัปเดตข้อมูล ${saved.name} แล้ว`);
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถอัปเดตข้อมูลอุปกรณ์ได้'));
      }
    });
  };

  const handleDeleteEquipment = async (id: string) => {
    if (!currentUser || currentUser.role !== UserRole.ADMIN) return;
    await runBusyAction(`delete-eq-${id}`, async () => {
      try {
        await deleteEquipmentInDb(id);
        setEquipment((prev) => prev.filter((eq) => eq.id !== id));
        showToast('ลบรายการอุปกรณ์ออกจากคลังแล้ว');
      } catch (err) {
        showToast(translateSupabaseError(err, 'ไม่สามารถลบอุปกรณ์ได้'));
      }
    });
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

  const pendingRequestCount = requests.filter(
    (req) => getRequestSummary(req, todayIso).pending > 0
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {viewRole === UserRole.ADMIN && currentUser.role === UserRole.ADMIN ? (
        <AdminLayout
          activeTab={adminTab}
          onSelectTab={setAdminTab}
          user={currentUser}
          pendingCount={pendingRequestCount}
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
                  requests={requests}
                  todayIso={todayIso}
                  busyActionKey={busyActionKey}
                  onApproveEntireRequest={(req) => void handleApproveEntireRequest(req)}
                  onRequestRejectEntire={(req) =>
                    setRejectTarget({ scope: 'request', request: req })
                  }
                  onDispatchItem={(req, item) => void handleDispatchItem(req, item)}
                  onRequestReturnItem={(req, item) => setReturnTarget({ request: req, item })}
                  onGoRequests={() => setAdminTab('requests')}
                  onGoInventory={() => setAdminTab('inventory')}
                  onGoReports={() => setAdminTab('reports')}
                />
              )}
              {adminTab === 'requests' && (
                <AdminRequestsView
                  requests={requests}
                  equipment={equipment}
                  todayIso={todayIso}
                  busyActionKey={busyActionKey}
                  onApproveEntireRequest={(req) => void handleApproveEntireRequest(req)}
                  onApproveItem={(req, item) => void handleApproveItem(req, item)}
                  onRequestRejectEntire={(req) =>
                    setRejectTarget({ scope: 'request', request: req })
                  }
                  onRequestRejectItem={(req, item) =>
                    setRejectTarget({ scope: 'item', request: req, item })
                  }
                  onDispatchEntireRequest={(req) => void handleDispatchEntireRequest(req)}
                  onDispatchItem={(req, item) => void handleDispatchItem(req, item)}
                  onRequestReturnItem={(req, item) => setReturnTarget({ request: req, item })}
                  onPrintSlip={(req) => setPrintSlipRequest(req)}
                />
              )}
              {adminTab === 'inventory' && (
                <AdminInventoryView
                  equipment={equipment}
                  categories={categories}
                  busyActionKey={busyActionKey}
                  onAddEquipment={(item) => void handleAddEquipment(item)}
                  onUpdateEquipment={(item) => void handleUpdateEquipment(item)}
                  onDeleteEquipment={(id) => void handleDeleteEquipment(id)}
                />
              )}
              {adminTab === 'reports' && (
                <AdminReportsView
                  equipment={equipment}
                  requests={requests}
                  todayIso={todayIso}
                  busyActionKey={busyActionKey}
                  onDispatchItem={(req, item) => void handleDispatchItem(req, item)}
                  onRequestReturnItem={(req, item) => setReturnTarget({ request: req, item })}
                />
              )}
              {adminTab === 'history' && (
                <AdminHistoryView
                  requests={requests}
                  todayIso={todayIso}
                  onPrintSlip={(req) => setPrintSlipRequest(req)}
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
          {dataLoading && equipment.length === 0 && requests.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#0D7A6E]" aria-hidden="true" />
              <span className="text-sm">กำลังโหลดข้อมูลจากฐานข้อมูล...</span>
            </div>
          ) : (
            <>
              {userTab === 'home' && (
                <UserHomeView
                  user={currentUser}
                  requests={requests}
                  todayIso={todayIso}
                  busyActionKey={busyActionKey}
                  onGoBorrow={() => setUserTab('borrow')}
                  onGoHistory={() => setUserTab('history')}
                  onCancelRequest={(id) => void handleCancelRequest(id)}
                  onPrintSlip={(req) => setPrintSlipRequest(req)}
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
                  todayIso={todayIso}
                  defaultBorrowDate={defaultBorrowDate}
                  defaultDueDate={defaultDueDate}
                  isSubmitting={busyActionKey === 'submit-borrow'}
                  onSubmitBorrow={(payload) => void handleSubmitBorrow(payload)}
                />
              )}

              {userTab === 'history' && (
                <UserHistoryView
                  user={currentUser}
                  requests={requests}
                  todayIso={todayIso}
                  onPrintSlip={(req) => setPrintSlipRequest(req)}
                />
              )}
            </>
          )}
        </UserNavbar>
      )}

      {/* Admin Return Confirmation Modal */}
      <ReturnModal
        target={returnTarget}
        todayIso={todayIso}
        isSubmitting={busyActionKey === 'return-submit'}
        onClose={() => setReturnTarget(null)}
        onConfirmReturn={(req, item, cond, note) =>
          void handleAdminConfirmReturn(req, item, cond, note)
        }
      />

      {/* Admin Reject Reason Modal */}
      <RejectReasonModal
        target={rejectTarget}
        isSubmitting={busyActionKey === 'reject-submit'}
        onClose={() => setRejectTarget(null)}
        onConfirmReject={(reason) => void handleConfirmReject(reason)}
      />

      {/* Print Borrow-Return Slip Modal */}
      <PrintSlipModal
        request={printSlipRequest}
        todayIso={todayIso}
        onClose={() => setPrintSlipRequest(null)}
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
