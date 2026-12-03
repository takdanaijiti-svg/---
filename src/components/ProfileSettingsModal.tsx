import React, { useEffect, useState } from 'react';
import { Loader2, UserCog, X } from 'lucide-react';
import { HOSPITAL_DEPARTMENTS, OTHER_DEPARTMENT_OPTION } from '../data/constants';
import { translateSupabaseError } from '../services/supabaseService';
import { UserAccount } from '../types/equipment';
import { resolveDepartmentValue } from '../utils/borrowLogic';

interface ProfileSettingsModalProps {
  open: boolean;
  user: UserAccount | null;
  onClose: () => void;
  onSave: (payload: { name: string; department: string; phone: string }) => Promise<void>;
}

const STANDARD_DEPARTMENTS = HOSPITAL_DEPARTMENTS.filter(
  (dept) => dept !== OTHER_DEPARTMENT_OPTION
);

export function ProfileSettingsModal({
  open,
  user,
  onClose,
  onSave,
}: ProfileSettingsModalProps) {
  const [name, setName] = useState('');
  const [department, setDepartment] = useState<string>(HOSPITAL_DEPARTMENTS[0]);
  const [customDepartment, setCustomDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name);
    setPhone(user.phone === '-' ? '' : user.phone);
    setError('');

    const currentDept = user.department.trim();
    if (!currentDept || currentDept === 'รอระบุหน่วยงาน' || currentDept === 'ไม่ระบุหน่วยงาน') {
      setDepartment(HOSPITAL_DEPARTMENTS[0]);
      setCustomDepartment('');
    } else if (STANDARD_DEPARTMENTS.includes(currentDept)) {
      setDepartment(currentDept);
      setCustomDepartment('');
    } else {
      setDepartment(OTHER_DEPARTMENT_OPTION);
      setCustomDepartment(currentDept);
    }
  }, [open, user]);

  if (!open || !user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const resolvedDept = resolveDepartmentValue(
      department,
      customDepartment,
      OTHER_DEPARTMENT_OPTION
    );
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    if (
      !resolvedDept ||
      resolvedDept === 'รอระบุหน่วยงาน' ||
      resolvedDept === 'ไม่ระบุหน่วยงาน'
    ) {
      setError('กรุณาระบุชื่อหน่วยงาน / กลุ่มงานให้ครบถ้วน');
      return;
    }
    if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 3) {
      setError('กรุณากรอกเบอร์โทร (ภายใน) ที่ติดต่อได้');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: trimmedName,
        department: resolvedDept,
        phone: trimmedPhone,
      });
      onClose();
    } catch (err) {
      setError(translateSupabaseError(err, 'ไม่สามารถบันทึกข้อมูลโปรไฟล์ได้'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-settings-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
              <UserCog className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="profile-settings-title" className="text-base font-bold text-slate-900">
                ตั้งค่าข้อมูลส่วนตัว
              </h2>
              <p className="text-xs text-slate-500 truncate max-w-[240px]">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่างตั้งค่าโปรไฟล์"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate autoComplete="off" className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 mb-1">
              ชื่อ-นามสกุล
            </label>
            <input
              id="profile-name"
              type="text"
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น สมหญิง รักดี"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
            />
          </div>

          <div>
            <label htmlFor="profile-dept" className="block text-xs font-medium text-slate-700 mb-1">
              หน่วยงาน / กลุ่มงาน
            </label>
            <select
              id="profile-dept"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                if (e.target.value !== OTHER_DEPARTMENT_OPTION) {
                  setCustomDepartment('');
                }
              }}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
            >
              {HOSPITAL_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
            {department === OTHER_DEPARTMENT_OPTION && (
              <input
                id="profile-custom-dept"
                type="text"
                autoComplete="off"
                value={customDepartment}
                onChange={(e) => setCustomDepartment(e.target.value)}
                placeholder="ระบุชื่อหน่วยงาน / กลุ่มงานของคุณ"
                className="mt-2 w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
              />
            )}
          </div>

          <div>
            <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-700 mb-1">
              เบอร์โทร (ภายใน)
            </label>
            <input
              id="profile-phone"
              type="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="เช่น 1234 หรือ 081-234-5678"
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 h-11 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              บันทึกการเปลี่ยนแปลง
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
