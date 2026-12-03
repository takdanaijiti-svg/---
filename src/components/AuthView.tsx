import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { HOSPITAL_DEPARTMENTS, OTHER_DEPARTMENT_OPTION } from '../data/constants';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogleOAuth,
  signUpWithEmail,
  translateSupabaseError,
} from '../services/supabaseService';
import { UserAccount } from '../types/equipment';
import {
  evaluatePasswordStrength,
  resolveDepartmentValue,
  validateLoginInput,
  validateRegisterInput,
} from '../utils/borrowLogic';
import { HospitalLogo } from './HospitalLogo';

interface AuthViewProps {
  isSupabaseConfigured: boolean;
  pendingGoogleAuth?: { id: string; email: string; defaultName: string } | null;
  onCompleteGoogleProfile: (payload: {
    id: string;
    email: string;
    name: string;
    department: string;
    phone: string;
  }) => Promise<void>;
  onCancelGoogleProfile: () => Promise<void>;
  onAuthFlowChange?: (active: boolean) => void;
  onAuthSuccess: (userProfile?: UserAccount | null) => Promise<void>;
}

export function AuthView({
  isSupabaseConfigured,
  pendingGoogleAuth = null,
  onCompleteGoogleProfile,
  onCancelGoogleProfile,
  onAuthFlowChange,
  onAuthSuccess,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regName, setRegName] = useState('');
  const [regDepartment, setRegDepartment] = useState(HOSPITAL_DEPARTMENTS[0]);
  const [regCustomDepartment, setRegCustomDepartment] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState('');
  const [registerNotice, setRegisterNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Additional Google Profile Onboarding Form
  const [googleName, setGoogleName] = useState(pendingGoogleAuth?.defaultName ?? '');
  const [googleDept, setGoogleDept] = useState(HOSPITAL_DEPARTMENTS[0]);
  const [googleCustomDept, setGoogleCustomDept] = useState('');
  const [googlePhone, setGooglePhone] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const passwordStrength = evaluatePasswordStrength(password);

  // Forgot Password Modal
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  useEffect(() => {
    if (pendingGoogleAuth) {
      setGoogleName(pendingGoogleAuth.defaultName);
      setGoogleError('');
    }
  }, [pendingGoogleAuth]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setRegisterNotice('');

    if (!isSupabaseConfigured) {
      setAuthError(
        'ยังไม่ได้ตั้งค่าตัวแปร VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY สำหรับเชื่อมต่อฐานข้อมูล'
      );
      return;
    }

    const validation = validateLoginInput(email, password);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    onAuthFlowChange?.(true);
    try {
      const { userProfile } = await signInWithEmail(email, password);
      await onAuthSuccess(userProfile);
    } catch (err) {
      setAuthError(translateSupabaseError(err, 'ไม่สามารถเข้าสู่ระบบได้'));
    } finally {
      onAuthFlowChange?.(false);
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setRegisterNotice('');

    if (!isSupabaseConfigured) {
      setAuthError(
        'ยังไม่ได้ตั้งค่าตัวแปร VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY สำหรับเชื่อมต่อฐานข้อมูล'
      );
      return;
    }

    const validation = validateRegisterInput({
      name: regName,
      email,
      password,
      confirmPassword,
      department: regDepartment,
      customDepartment: regCustomDepartment,
      phone: regPhone,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const finalDepartment = resolveDepartmentValue(
      regDepartment,
      regCustomDepartment,
      OTHER_DEPARTMENT_OPTION
    );

    setErrors({});
    setSubmitting(true);
    onAuthFlowChange?.(true);
    try {
      const userProfile = await signUpWithEmail({
        name: regName,
        email,
        password,
        department: finalDepartment,
        phone: regPhone,
      });
      await onAuthSuccess(userProfile);
    } catch (err) {
      setAuthError(translateSupabaseError(err, 'ไม่สามารถสมัครสมาชิกได้'));
    } finally {
      onAuthFlowChange?.(false);
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    if (!isSupabaseConfigured) {
      setAuthError(
        'ยังไม่ได้ตั้งค่าตัวแปร VITE_SUPABASE_URL และ VITE_SUPABASE_ANON_KEY สำหรับเชื่อมต่อฐานข้อมูล'
      );
      return;
    }
    setGoogleLoading(true);
    try {
      await signInWithGoogleOAuth();
    } catch (err) {
      setAuthError(translateSupabaseError(err, 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้'));
      setGoogleLoading(false);
    }
  };

  const handleGoogleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleAuth) return;
    setGoogleError('');
    if (!googleName.trim()) {
      setGoogleError('กรุณากรอกชื่อ-นามสกุล');
      return;
    }
    const resolvedDept = resolveDepartmentValue(
      googleDept,
      googleCustomDept,
      OTHER_DEPARTMENT_OPTION
    );
    if (
      !resolvedDept ||
      resolvedDept === 'รอระบุหน่วยงาน' ||
      resolvedDept === 'ไม่ระบุหน่วยงาน'
    ) {
      setGoogleError('กรุณาระบุชื่อหน่วยงาน / กลุ่มงานให้ครบถ้วน');
      return;
    }
    if (!googlePhone.trim() || googlePhone.replace(/\D/g, '').length < 3) {
      setGoogleError('กรุณากรอกเบอร์โทร (ภายใน) ที่ติดต่อได้');
      return;
    }

    setGoogleSubmitting(true);
    try {
      await onCompleteGoogleProfile({
        id: pendingGoogleAuth.id,
        email: pendingGoogleAuth.email,
        name: googleName.trim(),
        department: resolvedDept,
        phone: googlePhone.trim(),
      });
    } catch (err) {
      setGoogleError(translateSupabaseError(err, 'ไม่สามารถบันทึกข้อมูลเพิ่มเติมได้'));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Desktop Left Column: Institutional Context */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-6">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-3">
                <HospitalLogo className="w-12 h-12" />
                <span className="text-sm font-medium text-[#0D7A6E]">
                  งานโสตทัศนศึกษา · โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช
                </span>
              </div>

              <h1 className="text-3xl xl:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight [text-wrap:balance]">
                ระบบยืม-คืนอุปกรณ์โสตทัศนศึกษา พร้อมสนับสนุนทุกงานของคุณ
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                ตรวจสอบสถานะอุปกรณ์แบบเรียลไทม์ ทำรายการขอยืมสำหรับห้องประชุมและกิจกรรมโรงพยาบาล
                พร้อมระบบจัดการคลังและอนุมัติสำหรับเจ้าหน้าที่อย่างเป็นระบบ
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#EFFAF7] text-[#0D7A6E] flex items-center justify-center">
                  <UserCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">สำหรับบุคลากร (User)</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ค้นหาอุปกรณ์ว่าง จองใช้งานตามวันและห้องประชุม พร้อมแจ้งคืนได้ทันที
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#EFFAF7] text-[#0D7A6E] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">สำหรับเจ้าหน้าที่ (Admin)</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                  อนุมัติคำขอยืม ตรวจรับคืน จัดการคลังครุภัณฑ์ และส่งออกรายงาน CSV
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 text-xs text-slate-500 pt-2 border-t border-slate-200">
              <span>ห้องโสตฯ อาคารอำนวยการ ชั้น 2</span>
              <span aria-hidden="true">·</span>
              <span>ให้บริการ วันจันทร์–ศุกร์ 08:30–16:30 น.</span>
            </div>
          </div>

          {/* Mobile Header + Right Column Auth Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="lg:hidden flex flex-col items-center text-center mb-6">
              <HospitalLogo className="w-14 h-14 mb-4" />
              <h1 className="text-xl font-bold text-[#0F172A] leading-snug [text-wrap:balance]">
                ระบบยืม-คืนอุปกรณ์โสตทัศนศึกษา
                <br />
                รพ.สมเด็จพระเจ้าตากสินมหาราช
              </h1>
              <p className="text-xs text-slate-500 mt-1.5">พร้อมสนับสนุนทุกงานของคุณ</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
              {!isSupabaseConfigured && (
                <div
                  role="status"
                  className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    ยังไม่ได้กำหนดค่าการเชื่อมต่อฐานข้อมูล กรุณาตั้งค่าตัวแปร{' '}
                    <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> และ{' '}
                    <code className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</code>
                  </span>
                </div>
              )}

              {pendingGoogleAuth ? (
                <form
                  onSubmit={handleGoogleProfileSubmit}
                  noValidate
                  autoComplete="off"
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-slate-900">
                      กรอกข้อมูลเพิ่มเติม (Google Login)
                    </h2>
                    <p className="text-xs text-slate-500">
                      ระบุหน่วยงานและเบอร์โทรภายในโรงพยาบาลเพื่อบันทึกข้อมูลผู้ใช้งานครั้งแรก
                    </p>
                  </div>

                  {googleError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
                    >
                      {googleError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="google-email" className="block text-xs font-medium text-slate-700 mb-1">
                      อีเมล Google
                    </label>
                    <input
                      id="google-email"
                      type="email"
                      readOnly
                      autoComplete="off"
                      value={pendingGoogleAuth.email}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600"
                    />
                  </div>

                  <div>
                    <label htmlFor="google-name" className="block text-xs font-medium text-slate-700 mb-1">
                      ชื่อ-นามสกุล
                    </label>
                    <input
                      id="google-name"
                      type="text"
                      autoComplete="off"
                      value={googleName}
                      onChange={(e) => setGoogleName(e.target.value)}
                      placeholder="เช่น นภาพร ใจดี"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                    />
                  </div>

                  <div>
                    <label htmlFor="google-dept" className="block text-xs font-medium text-slate-700 mb-1">
                      หน่วยงาน / กลุ่มงาน
                    </label>
                    <select
                      id="google-dept"
                      value={googleDept}
                      onChange={(e) => {
                        setGoogleDept(e.target.value);
                        if (e.target.value !== OTHER_DEPARTMENT_OPTION) {
                          setGoogleCustomDept('');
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
                    {googleDept === OTHER_DEPARTMENT_OPTION && (
                      <input
                        id="google-custom-dept"
                        type="text"
                        autoComplete="off"
                        value={googleCustomDept}
                        onChange={(e) => setGoogleCustomDept(e.target.value)}
                        placeholder="ระบุชื่อหน่วยงาน / กลุ่มงานของคุณ"
                        className="mt-2 w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                      />
                    )}
                  </div>

                  <div>
                    <label htmlFor="google-phone" className="block text-xs font-medium text-slate-700 mb-1">
                      เบอร์โทร (ภายใน)
                    </label>
                    <input
                      id="google-phone"
                      type="tel"
                      autoComplete="off"
                      value={googlePhone}
                      onChange={(e) => setGooglePhone(e.target.value)}
                      placeholder="เช่น 1234 หรือ 081-234-5678"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={googleSubmitting}
                      onClick={() => void onCancelGoogleProfile()}
                      className="flex-1 h-11 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                    >
                      ออกจากระบบ
                    </button>
                    <button
                      type="submit"
                      disabled={googleSubmitting}
                      className="flex-1 h-11 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      {googleSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                      ยืนยันเข้าใช้งาน
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* Segmented Tabs */}
                  <div
                    className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5"
                    role="tablist"
                    aria-label="รูปแบบการเข้าใช้งาน"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'login'}
                      onClick={() => {
                        setMode('login');
                        setErrors({});
                        setAuthError('');
                      }}
                      className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        mode === 'login'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      เข้าสู่ระบบ
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'register'}
                      onClick={() => {
                        setMode('register');
                        setErrors({});
                        setAuthError('');
                        setRegisterNotice('');
                      }}
                      className={`py-2.5 px-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        mode === 'register'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      สมัครสมาชิก
                    </button>
                  </div>

                  {registerNotice && (
                    <div
                      role="status"
                      className="mb-4 p-3 rounded-xl bg-[#EFFAF7] border border-[#C6EAE1] flex items-start gap-2 text-xs text-[#0A6359] leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0D7A6E] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{registerNotice}</span>
                    </div>
                  )}

                  {mode === 'login' ? (
                    <>
                      {/* Sign in with Google via Supabase Auth */}
                      <button
                        type="button"
                        disabled={googleLoading || submitting}
                        onClick={() => void handleGoogleSignIn()}
                        className="w-full h-11 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 transition-colors disabled:opacity-60"
                      >
                        {googleLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#0D7A6E]" aria-hidden="true" />
                        ) : (
                          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#4285F4"
                              d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                            />
                          </svg>
                        )}
                        {googleLoading ? 'กำลังเชื่อมต่อ Google...' : 'Sign in with Google'}
                      </button>

                      <div className="relative my-5 flex items-center justify-center">
                        <div className="border-t border-slate-200 w-full" />
                        <span className="bg-white px-3 text-xs text-slate-400 whitespace-nowrap">
                          หรือเข้าสู่ระบบด้วยอีเมล
                        </span>
                        <div className="border-t border-slate-200 w-full" />
                      </div>

                      <form
                        onSubmit={(e) => void handleLoginSubmit(e)}
                        noValidate
                        autoComplete="off"
                        className="space-y-4"
                      >
                        {authError && (
                          <div
                            role="alert"
                            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
                          >
                            {authError}
                          </div>
                        )}

                        <div>
                          <label
                            htmlFor="login-email"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            อีเมล
                          </label>
                          <input
                            id="login-email"
                            type="email"
                            autoComplete="off"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@hospital.go.th"
                            className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                              errors.email ? 'border-rose-400' : 'border-slate-200'
                            }`}
                          />
                          {errors.email && (
                            <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="login-password"
                            className="block text-xs font-medium text-slate-700 mb-1.5"
                          >
                            รหัสผ่าน
                          </label>
                          <div className="relative">
                            <input
                              id="login-password"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="กรอกรหัสผ่าน"
                              className={`w-full h-11 pl-3.5 pr-11 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                                errors.password ? 'border-rose-400' : 'border-slate-200'
                              }`}
                            />
                            <button
                              type="button"
                              aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                              onClick={() => setShowPassword((prev) => !prev)}
                              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-lg"
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                          {errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                          )}

                          <div className="flex justify-end mt-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setForgotEmail(email);
                                setForgotSent(false);
                                setForgotError('');
                                setShowForgotModal(true);
                              }}
                              className="text-xs font-medium text-[#0D7A6E] hover:underline py-1"
                            >
                              ลืมรหัสผ่าน?
                            </button>
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={submitting || googleLoading}
                          className="w-full h-11 bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                        >
                          {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                          เข้าสู่ระบบ
                        </button>
                      </form>

                      <p className="text-center text-xs text-slate-400 mt-4">
                        สำหรับบุคลากรของโรงพยาบาล
                      </p>
                    </>
                  ) : (
                    <form
                      onSubmit={(e) => void handleRegisterSubmit(e)}
                      noValidate
                      autoComplete="off"
                      className="space-y-3.5"
                    >
                      {authError && (
                        <div
                          role="alert"
                          className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700"
                        >
                          {authError}
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="reg-name"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          ชื่อ-นามสกุล
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          autoComplete="off"
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="เช่น สมหญิง รักดี"
                          className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                            errors.name ? 'border-rose-400' : 'border-slate-200'
                          }`}
                        />
                        {errors.name && (
                          <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-dept"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          หน่วยงาน / กลุ่มงาน
                        </label>
                        <select
                          id="reg-dept"
                          value={regDepartment}
                          onChange={(e) => {
                            setRegDepartment(e.target.value);
                            if (e.target.value !== OTHER_DEPARTMENT_OPTION) {
                              setRegCustomDepartment('');
                            }
                            if (errors.department) {
                              setErrors((prev) => {
                                const next = { ...prev };
                                delete next.department;
                                return next;
                              });
                            }
                          }}
                          className={`w-full h-11 px-3 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                            errors.department ? 'border-rose-400' : 'border-slate-200'
                          }`}
                        >
                          {HOSPITAL_DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                        {regDepartment === OTHER_DEPARTMENT_OPTION && (
                          <input
                            id="reg-custom-dept"
                            type="text"
                            autoComplete="off"
                            value={regCustomDepartment}
                            onChange={(e) => setRegCustomDepartment(e.target.value)}
                            placeholder="ระบุชื่อหน่วยงาน / กลุ่มงานของคุณ"
                            className={`mt-2 w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                              errors.department ? 'border-rose-400' : 'border-slate-200'
                            }`}
                          />
                        )}
                        {errors.department && (
                          <p className="text-xs text-rose-600 mt-1">{errors.department}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-phone"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          เบอร์โทร (ภายใน)
                        </label>
                        <input
                          id="reg-phone"
                          type="tel"
                          autoComplete="off"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="เช่น 1234 หรือ 081-234-5678"
                          className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                            errors.phone ? 'border-rose-400' : 'border-slate-200'
                          }`}
                        />
                        {errors.phone && (
                          <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          อีเมลโรงพยาบาล
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="off"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@hospital.go.th"
                          className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                            errors.email ? 'border-rose-400' : 'border-slate-200'
                          }`}
                        />
                        {errors.email && (
                          <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          กำหนดรหัสผ่าน
                        </label>
                        <div className="relative">
                          <input
                            id="reg-password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="อย่างน้อย 8 ตัวอักษร (A-Z, a-z, 0-9)"
                            className={`w-full h-11 pl-3.5 pr-11 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                              errors.password ? 'border-rose-400' : 'border-slate-200'
                            }`}
                          />
                          <button
                            type="button"
                            aria-label={showRegPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-lg"
                          >
                            {showRegPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {/* Live Password Strength Meter & Checklist */}
                        <div className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-medium text-slate-500">ความปลอดภัยรหัสผ่าน</span>
                            <span
                              className={`font-semibold ${
                                passwordStrength.level === 'strong'
                                  ? 'text-emerald-700'
                                  : passwordStrength.level === 'good' ||
                                      passwordStrength.level === 'fair'
                                    ? 'text-amber-700'
                                    : passwordStrength.level === 'weak'
                                      ? 'text-rose-600'
                                      : 'text-slate-400'
                              }`}
                            >
                              {passwordStrength.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                            {[1, 2, 3, 4].map((step) => {
                              const active = passwordStrength.score >= step;
                              const barColor = !active
                                ? 'bg-slate-200'
                                : passwordStrength.level === 'strong'
                                  ? 'bg-emerald-500'
                                  : passwordStrength.level === 'good' ||
                                      passwordStrength.level === 'fair'
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500';
                              return (
                                <div
                                  key={step}
                                  className={`h-1.5 rounded-full transition-colors ${barColor}`}
                                />
                              );
                            })}
                          </div>
                          <ul className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5 text-[11px]">
                            {[
                              { ok: passwordStrength.checks.minLength, text: 'อย่างน้อย 8 ตัวอักษร' },
                              { ok: passwordStrength.checks.hasUpper, text: 'ตัวพิมพ์ใหญ่ (A-Z)' },
                              { ok: passwordStrength.checks.hasLower, text: 'ตัวพิมพ์เล็ก (a-z)' },
                              { ok: passwordStrength.checks.hasNumber, text: 'ตัวเลข (0-9)' },
                            ].map((rule) => (
                              <li
                                key={rule.text}
                                className={`flex items-center gap-1.5 ${
                                  rule.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'
                                }`}
                              >
                                <span
                                  className={`w-3.5 h-3.5 rounded-full inline-flex items-center justify-center shrink-0 ${
                                    rule.ok
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : 'bg-slate-200 text-slate-400'
                                  }`}
                                >
                                  <Check className="w-2.5 h-2.5" aria-hidden="true" />
                                </span>
                                <span>{rule.text}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {errors.password && (
                          <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="reg-confirm-password"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          ยืนยันรหัสผ่าน (Confirm Password)
                        </label>
                        <div className="relative">
                          <input
                            id="reg-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => {
                              setConfirmPassword(e.target.value);
                              if (errors.confirmPassword) {
                                setErrors((prev) => {
                                  const next = { ...prev };
                                  delete next.confirmPassword;
                                  return next;
                                });
                              }
                            }}
                            placeholder="กรอกรหัสผ่านเดิมอีกครั้งเพื่อยืนยัน"
                            className={`w-full h-11 pl-3.5 pr-11 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                              errors.confirmPassword
                                ? 'border-rose-400'
                                : confirmPassword && password === confirmPassword
                                  ? 'border-emerald-400'
                                  : 'border-slate-200'
                            }`}
                          />
                          <button
                            type="button"
                            aria-label={
                              showConfirmPassword ? 'ซ่อนยืนยันรหัสผ่าน' : 'แสดงยืนยันรหัสผ่าน'
                            }
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-lg"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                        {confirmPassword && !errors.confirmPassword && (
                          <p
                            className={`text-[11px] mt-1 font-medium ${
                              password === confirmPassword ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {password === confirmPassword
                              ? 'รหัสผ่านตรงกัน'
                              : 'รหัสผ่านยังไม่ตรงกัน'}
                          </p>
                        )}
                        {errors.confirmPassword && (
                          <p className="text-xs text-rose-600 mt-1">{errors.confirmPassword}</p>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full h-11 bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold rounded-xl transition-colors mt-2 inline-flex items-center justify-center gap-2 disabled:opacity-60"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                        สมัครสมาชิกและเข้าสู่ระบบ
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>

            <p className="text-center text-xs text-slate-400 mt-6">
              งานโสตทัศนศึกษา • บริการสำหรับบุคลากร
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="forgot-modal-title" className="text-base font-bold text-slate-900">
                รีเซ็ตรหัสผ่าน
              </h2>
              <button
                type="button"
                aria-label="ปิดหน้าต่างรีเซ็ตรหัสผ่าน"
                onClick={() => setShowForgotModal(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {forgotSent ? (
              <div className="space-y-4 py-2">
                <div className="flex items-center gap-2.5 text-[#0D7A6E] text-sm font-medium">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ส่งลิงก์รีเซ็ตรหัสผ่านแล้ว
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  ระบบได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมล{' '}
                  <span className="font-semibold text-slate-900">{forgotEmail}</span>{' '}
                  หรือติดต่อเจ้าหน้าที่งานโสตทัศนศึกษา โทรภายใน 1240
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full h-10 rounded-xl bg-[#0D7A6E] text-white text-sm font-semibold"
                >
                  ตกลง
                </button>
              </div>
            ) : (
              <form
                autoComplete="off"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotError('');
                  if (!forgotEmail.trim()) return;
                  if (!isSupabaseConfigured) {
                    setForgotError('กรุณาตั้งค่าการเชื่อมต่อ Supabase ก่อน');
                    return;
                  }
                  setForgotLoading(true);
                  try {
                    await sendPasswordReset(forgotEmail);
                    setForgotSent(true);
                  } catch (err) {
                    setForgotError(
                      translateSupabaseError(err, 'ไม่สามารถส่งอีเมลรีเซ็ตรหัสผ่านได้')
                    );
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3"
              >
                <p className="text-xs text-slate-500">
                  กรอกอีเมลบุคลากรเพื่อรับลิงก์สำหรับตั้งรหัสผ่านใหม่
                </p>
                {forgotError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {forgotError}
                  </div>
                )}
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@hospital.go.th"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                />
                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 h-10 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-4 h-10 rounded-xl bg-[#0D7A6E] text-white text-xs font-semibold hover:bg-[#0A6359] disabled:opacity-60"
                  >
                    {forgotLoading ? 'กำลังส่ง...' : 'ส่งคำขอ'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
