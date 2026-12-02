import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { HOSPITAL_DEPARTMENTS } from '../data/seedData';
import { UserAccount, UserRole } from '../types/equipment';
import { validateLoginInput, validateRegisterInput } from '../utils/borrowLogic';

interface AuthViewProps {
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess: (newUser: UserAccount) => void;
}

export function AuthView({
  users,
  onLoginSuccess,
  onRegisterSuccess,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regName, setRegName] = useState('');
  const [regDepartment, setRegDepartment] = useState(HOSPITAL_DEPARTMENTS[0]);
  const [regPhone, setRegPhone] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [authError, setAuthError] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleStep, setGoogleStep] = useState<'choose' | 'details'>('choose');
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleDept, setGoogleDept] = useState(HOSPITAL_DEPARTMENTS[0]);
  const [googlePhone, setGooglePhone] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const validation = validateLoginInput(email, password);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    const found = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!found) {
      setAuthError('ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาตรวจสอบหรือสมัครสมาชิกใหม่');
      return;
    }
    if (found.password && found.password !== password) {
      setAuthError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
      return;
    }
    onLoginSuccess(found);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const validation = validateRegisterInput({
      name: regName,
      email,
      password,
      department: regDepartment,
      phone: regPhone,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    const exists = users.some(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (exists) {
      setErrors({ email: 'อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ' });
      return;
    }
    setErrors({});
    const created: UserAccount = {
      id: `u-${Date.now()}`,
      name: regName.trim(),
      email: email.trim(),
      password,
      department: regDepartment,
      phone: regPhone.trim(),
      role: UserRole.USER,
    };
    onRegisterSuccess(created);
  };

  const demoUser = users.find((u) => u.role === UserRole.USER) ?? users[0];
  const demoAdmin = users.find((u) => u.role === UserRole.ADMIN) ?? users[1];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Desktop Left Column: Institutional Context & Quick Overview */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-6">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center">
                  <Plus className="w-6 h-6" strokeWidth={2.5} aria-hidden="true" />
                </div>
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
            {/* Mobile Brand Header (matches attached image Screen 1) */}
            <div className="lg:hidden flex flex-col items-center text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center mb-4">
                <Plus className="w-6 h-6" strokeWidth={2.5} aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold text-[#0F172A] leading-snug [text-wrap:balance]">
                ระบบยืม-คืนอุปกรณ์โสตทัศนศึกษา
                <br />
                รพ.สมเด็จพระเจ้าตากสินมหาราช
              </h1>
              <p className="text-xs text-slate-500 mt-1.5">พร้อมสนับสนุนทุกงานของคุณ</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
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

              {mode === 'login' ? (
                <>
                  {/* Sign in with Google */}
                  <button
                    type="button"
                    onClick={() => {
                      setGoogleStep('choose');
                      setGoogleError('');
                      setShowGoogleModal(true);
                    }}
                    className="w-full h-11 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center justify-center gap-2.5 text-sm font-semibold text-slate-800 transition-colors"
                  >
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
                    Sign in with Google
                  </button>

                  <div className="relative my-5 flex items-center justify-center">
                    <div className="border-t border-slate-200 w-full" />
                    <span className="bg-white px-3 text-xs text-slate-400 whitespace-nowrap">
                      หรือเข้าสู่ระบบด้วยอีเมล
                    </span>
                    <div className="border-t border-slate-200 w-full" />
                  </div>

                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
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
                      className="w-full h-11 bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold rounded-xl transition-colors"
                    >
                      เข้าสู่ระบบ
                    </button>
                  </form>

                  <p className="text-center text-xs text-slate-400 mt-4">
                    สำหรับบุคลากรของโรงพยาบาล
                  </p>

                  {/* Quick Role Demo Switchers */}
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500 text-center mb-2.5">
                      เข้าใช้งานด่วนสำหรับทดสอบระบบ
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onLoginSuccess(demoUser)}
                        className="py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EFFAF7] hover:border-[#B5E5DA] text-xs font-medium text-slate-700 hover:text-[#0D7A6E] transition-colors text-center"
                      >
                        เข้าสู่ระบบ (ผู้ยืม)
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoginSuccess(demoAdmin)}
                        className="py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EFFAF7] hover:border-[#B5E5DA] text-xs font-medium text-slate-700 hover:text-[#0D7A6E] transition-colors text-center"
                      >
                        เข้าสู่ระบบ (Admin)
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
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
                      onChange={(e) => setRegDepartment(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                    >
                      {HOSPITAL_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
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
                    <input
                      id="reg-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="อย่างน้อย 4 ตัวอักษร"
                      className={`w-full h-11 px-3.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E] ${
                        errors.password ? 'border-rose-400' : 'border-slate-200'
                      }`}
                    />
                    {errors.password && (
                      <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full h-11 bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-sm font-semibold rounded-xl transition-colors mt-2"
                  >
                    สมัครสมาชิกและเข้าสู่ระบบ
                  </button>
                </form>
              )}
            </div>

            <p className="text-center text-xs text-slate-400 mt-6">
              งานโสตทัศนศึกษา • บริการสำหรับบุคลากร
            </p>
          </div>
        </div>
      </div>

      {/* Google Account Chooser & Additional Info Modal */}
      {showGoogleModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-modal-title"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="google-modal-title" className="text-base font-bold text-slate-900">
                {googleStep === 'choose'
                  ? 'เลือกบัญชี Google โรงพยาบาล'
                  : 'กรอกข้อมูลเพิ่มเติม (Google Login)'}
              </h2>
              <button
                type="button"
                aria-label="ปิดหน้าต่างเลือกบัญชี"
                onClick={() => setShowGoogleModal(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {googleStep === 'choose' ? (
              <>
                <p className="text-xs text-slate-500">
                  เลือกบัญชี @hospital.go.th เพื่อเข้าสู่ระบบ หรือลงทะเบียนบัญชี Google ใหม่
                </p>
                <div className="space-y-2.5">
                  {[demoUser, demoAdmin].map((account) => (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => {
                        setShowGoogleModal(false);
                        onLoginSuccess(account);
                      }}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#0D7A6E] hover:bg-[#EFFAF7]/60 transition-colors text-left"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#E6F6F3] text-[#0D7A6E] font-bold text-sm flex items-center justify-center shrink-0">
                        {account.name.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {account.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {account.email} ·{' '}
                          {account.role === UserRole.ADMIN
                            ? 'ผู้ดูแลระบบ (Admin)'
                            : account.department}
                        </div>
                      </div>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setGoogleName('');
                      setGoogleEmail('');
                      setGoogleDept(HOSPITAL_DEPARTMENTS[0]);
                      setGooglePhone('');
                      setGoogleError('');
                      setGoogleStep('details');
                    }}
                    className="w-full h-10 rounded-xl border border-dashed border-slate-300 hover:border-[#0D7A6E] text-xs font-semibold text-[#0D7A6E] hover:bg-[#EFFAF7]/50 transition-colors"
                  >
                    + เข้าสู่ระบบด้วยบัญชี Google ใหม่ (กรอกข้อมูลเพิ่มเติม)
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmedEmail = googleEmail.trim();
                  if (!googleName.trim() || !trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
                    setGoogleError('กรุณากรอกชื่อ-นามสกุล และอีเมล Google ให้ถูกต้อง');
                    return;
                  }
                  if (!googlePhone.trim() || googlePhone.replace(/\D/g, '').length < 3) {
                    setGoogleError('กรุณากรอกเบอร์โทร (ภายใน) ที่ติดต่อได้');
                    return;
                  }
                  const existing = users.find(
                    (u) => u.email.toLowerCase() === trimmedEmail.toLowerCase()
                  );
                  if (existing) {
                    setShowGoogleModal(false);
                    onLoginSuccess(existing);
                    return;
                  }
                  const created: UserAccount = {
                    id: `u-${Date.now()}`,
                    name: googleName.trim(),
                    email: trimmedEmail,
                    department: googleDept,
                    phone: googlePhone.trim(),
                    role: UserRole.USER,
                  };
                  setShowGoogleModal(false);
                  onRegisterSuccess(created);
                }}
                className="space-y-3"
              >
                {googleError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {googleError}
                  </div>
                )}

                <div>
                  <label htmlFor="google-name" className="block text-xs font-medium text-slate-700 mb-1">
                    ชื่อ-นามสกุล
                  </label>
                  <input
                    id="google-name"
                    type="text"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="เช่น นภาพร ใจดี"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  />
                </div>

                <div>
                  <label htmlFor="google-email" className="block text-xs font-medium text-slate-700 mb-1">
                    อีเมล Google
                  </label>
                  <input
                    id="google-email"
                    type="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="name@hospital.go.th"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  />
                </div>

                <div>
                  <label htmlFor="google-dept" className="block text-xs font-medium text-slate-700 mb-1">
                    หน่วยงาน / กลุ่มงาน
                  </label>
                  <select
                    id="google-dept"
                    value={googleDept}
                    onChange={(e) => setGoogleDept(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  >
                    {HOSPITAL_DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="google-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    เบอร์โทร (ภายใน)
                  </label>
                  <input
                    id="google-phone"
                    type="tel"
                    value={googlePhone}
                    onChange={(e) => setGooglePhone(e.target.value)}
                    placeholder="เช่น 1234 หรือ 081-234-5678"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D7A6E]/25 focus:border-[#0D7A6E]"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setGoogleStep('choose')}
                    className="flex-1 h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    ย้อนกลับ
                  </button>
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] text-white text-xs font-semibold"
                  >
                    ยืนยันเข้าสู่ระบบ
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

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
                  ส่งคำขอรีเซ็ตรหัสผ่านแล้ว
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
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!forgotEmail.trim()) return;
                  setForgotSent(true);
                }}
                className="space-y-3"
              >
                <p className="text-xs text-slate-500">
                  กรอกอีเมลบุคลากรเพื่อรับคำแนะนำการตั้งรหัสผ่านใหม่
                </p>
                <input
                  type="email"
                  required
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
                    className="px-4 h-10 rounded-xl bg-[#0D7A6E] text-white text-xs font-semibold hover:bg-[#0A6359]"
                  >
                    ส่งคำขอ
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
