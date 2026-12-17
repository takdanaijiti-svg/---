import React, { useEffect, useState } from 'react';
import { Check, Loader2, Printer, X } from 'lucide-react';
import { BorrowItemStatus, BorrowRequest } from '../types/equipment';
import { formatThaiDate, getRequestSummary } from '../utils/borrowLogic';
import { HospitalLogo } from './HospitalLogo';

interface PrintSlipModalProps {
  request: BorrowRequest | null;
  todayIso: string;
  onClose: () => void;
}

const ITEM_STATUS_THAI_MAP: Record<BorrowItemStatus, string> = {
  [BorrowItemStatus.PENDING]: 'รออนุมัติ',
  [BorrowItemStatus.APPROVED]: 'อนุมัติแล้ว (รอรับของ)',
  [BorrowItemStatus.DISPATCHED]: 'จ่ายของแล้ว (กำลังยืม)',
  [BorrowItemStatus.RETURNED]: 'คืนแล้ว',
  [BorrowItemStatus.REJECTED]: 'ไม่อนุมัติ',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStandalonePrintableHtml(
  request: BorrowRequest,
  todayIso: string,
  statusText: string,
  approvedDate: string | undefined,
  dispatchedDate: string | undefined,
  returnedDate: string | undefined,
  officerDisplayName: string
): string {
  const logoUrl = `${window.location.origin}/assets/aistudio/images_a9f99b29.jpg`;
  const rowsHtml = request.items
    .map((item, idx) => {
      const statusLabel = ITEM_STATUS_THAI_MAP[item.status] ?? item.status;
      const returnedSub = item.returnedDate
        ? `<div class="muted small">คืน ${escapeHtml(formatThaiDate(item.returnedDate))}</div>`
        : '';
      let noteHtml = '<span class="muted">-</span>';
      if (item.status === BorrowItemStatus.REJECTED) {
        noteHtml = `<span class="danger">ไม่อนุมัติ: ${escapeHtml(item.rejectReason || '-')}</span>`;
      } else if (item.returnCondition || item.returnNote) {
        const cond = item.returnCondition
          ? `<div class="strong">สภาพ: ${escapeHtml(item.returnCondition)}</div>`
          : '';
        const note = item.returnNote ? `<div>${escapeHtml(item.returnNote)}</div>` : '';
        noteHtml = `${cond}${note}`;
      }
      const locSuffix = item.equipmentLocation
        ? ` · เก็บที่ ${escapeHtml(item.equipmentLocation)}`
        : '';

      return `<tr>
        <td class="center muted">${idx + 1}</td>
        <td>
          <div class="strong">${escapeHtml(item.equipmentName)} <span class="mono muted">(รหัส ${escapeHtml(item.equipmentCode)})</span></div>
          <div class="muted small">${escapeHtml(item.equipmentCategory)}${locSuffix}</div>
        </td>
        <td class="nowrap">
          <div class="strong">${escapeHtml(statusLabel)}</div>
          ${returnedSub}
        </td>
        <td>${noteHtml}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>ใบคำขอยืม-คืนอุปกรณ์ ${escapeHtml(request.requestCode)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 8mm; }
    * { box-sizing: border-box; }
    body { font-family: "IBM Plex Sans Thai", sans-serif; color: #0f172a; margin: 0; padding: 16px; background: #f8fafc; font-size: 12px; line-height: 1.45; }
    .toolbar { max-width: 780px; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 8px; }
    .btn-print { background: #0d7a6e; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-family: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }
    .btn-print:hover { background: #0a6359; }
    .sheet { max-width: 780px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 20px 24px; }
    .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 10px; margin-bottom: 12px; }
    .logo { width: 46px; height: 46px; border-radius: 999px; object-fit: cover; display: block; margin: 0 auto 4px; }
    .org { font-size: 11px; font-weight: 600; color: #475569; margin: 0; }
    h1 { font-size: 17px; margin: 2px 0 4px; }
    .meta { font-size: 11px; color: #475569; display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
    .section { margin-bottom: 10px; }
    .section-title { font-size: 11px; font-weight: 700; color: #475569; margin: 0 0 5px; }
    .box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; }
    .grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
    .span-2 { grid-column: span 2; border-top: 1px solid #e2e8f0; padding-top: 6px; margin-top: 2px; }
    .label { font-size: 10px; color: #64748b; display: block; }
    .strong { font-weight: 600; color: #0f172a; }
    .mono { font-family: ui-monospace, monospace; }
    .muted { color: #64748b; }
    .small { font-size: 10px; }
    .danger { color: #be123c; }
    .center { text-align: center; }
    .nowrap { white-space: nowrap; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th, td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; border-bottom: 1px solid #cbd5e1; font-weight: 600; color: #334155; }
    .table-wrap { border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; }
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; text-align: center; font-size: 11px; }
    .sig-line { height: 24px; border-bottom: 1px dotted #94a3b8; margin: 0 16px 4px; }
    .return-box { border: 2px solid #475569; border-radius: 10px; padding: 10px 12px; page-break-inside: avoid; }
    .return-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-bottom: 8px; }
    .checks { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11px; margin-bottom: 6px; }
    .chk { display: inline-block; width: 11px; height: 11px; border: 1px solid #475569; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
    .note-line { font-size: 11px; color: #475569; margin-bottom: 8px; }
    @media print {
      body { background: #fff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: none; border-radius: 0; padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="btn-print" onclick="window.print()">พิมพ์ / บันทึก PDF (1 หน้า A4)</button>
  </div>
  <div class="sheet">
    <div class="header">
      <img class="logo" src="${escapeHtml(logoUrl)}" alt="โลโก้โรงพยาบาล" onerror="this.hidden=true" />
      <p class="org">กลุ่มงานเวชนิทัศน์และโสตทัศนศึกษา · โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช</p>
      <h1>ใบคำขอยืม-คืนอุปกรณ์โสตทัศนศึกษา</h1>
      <div class="meta">
        <span>เลขที่ใบคำขอ: <strong class="mono">${escapeHtml(request.requestCode)}</strong></span>
        <span>จำนวนอุปกรณ์: ${request.items.length} ชิ้น</span>
        <span>วันที่พิมพ์: ${escapeHtml(formatThaiDate(todayIso))}</span>
        <span>สถานะ: <strong>${escapeHtml(statusText)}</strong></span>
      </div>
    </div>

    <div class="section">
      <div class="section-title">1. ข้อมูลผู้ยืมและสถานที่ใช้งาน</div>
      <div class="box grid-2">
        <div><span class="label">ชื่อ-นามสกุลผู้ยืม</span><span class="strong">${escapeHtml(request.borrowerName)}</span></div>
        <div><span class="label">หน่วยงาน / กลุ่มงาน</span><span class="strong">${escapeHtml(request.department)}</span></div>
        <div><span class="label">เบอร์โทร (ภายใน)</span><span>${escapeHtml(request.phone)}</span></div>
        <div><span class="label">สถานที่ใช้งาน</span><span>${escapeHtml(request.usageLocation)}</span></div>
        <div class="span-2"><span class="label">วัตถุประสงค์การใช้งาน</span><span>${escapeHtml(request.purpose)}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">2. บันทึกวันที่ดำเนินการและกำหนดคืน</div>
      <div class="box grid-5">
        <div><span class="label">วันที่ขอยืม</span><span class="strong">${escapeHtml(formatThaiDate(request.borrowDate))}</span></div>
        <div><span class="label">กำหนดคืน</span><span class="strong">${escapeHtml(formatThaiDate(request.dueDate))}</span></div>
        <div><span class="label">วันที่อนุมัติ</span><span class="strong">${escapeHtml(formatThaiDate(approvedDate))}</span></div>
        <div><span class="label">วันที่รับของ (จ่ายของ)</span><span class="strong">${escapeHtml(formatThaiDate(dispatchedDate))}</span></div>
        <div><span class="label">วันที่คืนจริง</span><span class="strong">${escapeHtml(formatThaiDate(returnedDate))}</span></div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">3. รายการอุปกรณ์ในใบคำขอ (${request.items.length} รายการ)</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="center">#</th>
              <th>ชื่ออุปกรณ์ (รหัสครุภัณฑ์)</th>
              <th class="nowrap">สถานะ</th>
              <th>บันทึก / สภาพคืน / เหตุผล</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>

    <div class="section">
      <div class="section-title">4. ลงชื่อการยืมและจ่ายอุปกรณ์</div>
      <div class="box sig-grid">
        <div>
          <div class="sig-line"></div>
          <div class="strong">(${escapeHtml(request.borrowerName)})</div>
          <div class="muted">ผู้ยืม / ผู้รับอุปกรณ์</div>
          <div class="muted small">วันที่ ........ / ........ / ............</div>
        </div>
        <div>
          <div class="sig-line"></div>
          <div class="strong">(${escapeHtml(officerDisplayName)})</div>
          <div class="muted">เจ้าหน้าที่ผู้จ่ายอุปกรณ์</div>
          <div class="muted small">วันที่ ........ / ........ / ............</div>
        </div>
      </div>
    </div>

    <div class="return-box">
      <div class="return-head">
        <strong class="strong">5. ส่วนบันทึกการส่งคืนอุปกรณ์ (กรอกและลงนามเมื่อส่งคืนครบถ้วน)</strong>
        <span class="muted small">ใช้เอกสารแผ่นเดียวทั้งตอนยืมและตอนคืน</span>
      </div>
      <div class="checks">
        <span class="strong">สภาพอุปกรณ์เมื่อส่งคืน:</span>
        <span><span class="chk"></span>ปกติสมบูรณ์</span>
        <span><span class="chk"></span>ชำรุดเล็กน้อย</span>
        <span><span class="chk"></span>ชำรุด / ต้องซ่อม</span>
      </div>
      <div class="note-line">หมายเหตุการส่งคืน: .......................................................................................................................................</div>
      <div class="sig-grid">
        <div>
          <div class="sig-line"></div>
          <div class="strong">(............................................)</div>
          <div class="muted">ผู้ส่งคืนอุปกรณ์</div>
          <div class="muted small">วันที่ส่งคืน ........ / ........ / ............</div>
        </div>
        <div>
          <div class="sig-line"></div>
          <div class="strong">(............................................)</div>
          <div class="muted">เจ้าหน้าที่ผู้รับคืนอุปกรณ์</div>
          <div class="muted small">วันที่รับคืน ........ / ........ / ............</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

export function PrintSlipModal({ request, todayIso, onClose }: PrintSlipModalProps) {
  const [printState, setPrintState] = useState<'idle' | 'printing' | 'done' | 'downloaded'>('idle');
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  useEffect(() => {
    setPrintState('idle');
    setNoticeMessage(null);
  }, [request?.id]);

  if (!request) return null;

  const summary = getRequestSummary(request, todayIso);

  const officerDisplayName = (() => {
    const rawOfficer = request.dispatchedBy || request.approvedBy || '';
    const looksLikeUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        rawOfficer
      );
    return rawOfficer && !looksLikeUuid
      ? rawOfficer
      : '............................................';
  })();

  const downloadPrintableSlip = () => {
    const html = buildStandalonePrintableHtml(
      request,
      todayIso,
      summary.statusText,
      summary.approvedDate,
      summary.dispatchedDate,
      summary.returnedDate,
      officerDisplayName
    );
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ใบยืม-${request.requestCode}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrint = () => {
    if (printState === 'printing') return;
    setPrintState('printing');
    setNoticeMessage(null);

    let printDialogOpened = false;
    const onBeforePrint = () => {
      printDialogOpened = true;
    };
    const onAfterPrint = () => {
      setPrintState('done');
      window.setTimeout(() => setPrintState('idle'), 1800);
    };

    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    window.addEventListener('afterprint', onAfterPrint, { once: true });

    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        printDialogOpened = false;
      }

      window.setTimeout(() => {
        window.removeEventListener('beforeprint', onBeforePrint);
        window.removeEventListener('afterprint', onAfterPrint);

        if (printDialogOpened) {
          setPrintState('done');
          window.setTimeout(() => setPrintState('idle'), 1800);
        } else {
          // Sandboxed iframe previews silently ignore window.print(); automatically download a 1-page A4 printable file instead.
          downloadPrintableSlip();
          setPrintState('downloaded');
          setNoticeMessage(
            `ดาวน์โหลดไฟล์ใบยืม (${request.requestCode}) ให้แล้ว — เปิดไฟล์ที่ดาวน์โหลดแล้วกดพิมพ์หรือบันทึกเป็น PDF (1 หน้า A4) ได้ทันที`
          );
          window.setTimeout(() => setPrintState('idle'), 2400);
        }
      }, 320);
    }, 180);
  };

  return (
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-slip-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="print-modal-card bg-white rounded-2xl border border-slate-200 max-w-3xl w-full shadow-xl overflow-hidden my-auto"
      >
        {/* Top Modal Action Bar (Hidden when printing) */}
        <div className="print-hidden px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Printer className="w-4 h-4 text-[#0D7A6E] shrink-0" aria-hidden="true" />
            <h2 id="print-slip-title" className="text-sm font-bold text-slate-900 truncate">
              ตัวอย่างใบคำขอยืม-คืนอุปกรณ์ ({request.requestCode})
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              disabled={printState === 'printing'}
              className="h-9 px-3.5 rounded-xl bg-[#0D7A6E] hover:bg-[#0A6359] disabled:opacity-75 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
            >
              {printState === 'printing' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  กำลังเตรียมพิมพ์...
                </>
              ) : printState === 'done' || printState === 'downloaded' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {printState === 'downloaded' ? 'ดาวน์โหลดใบยืมแล้ว' : 'เปิดหน้าต่างพิมพ์แล้ว'}
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  พิมพ์ / บันทึก PDF (1 หน้า A4)
                </>
              )}
            </button>
            <button
              type="button"
              aria-label="ปิดหน้าต่างพิมพ์ใบยืม"
              onClick={onClose}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Helpful Inline Status Banner when downloaded via fallback (Hidden when printing) */}
        {noticeMessage && (
          <div className="print-hidden px-5 py-2.5 bg-[#EFFAF7] border-b border-[#C6EAE1] flex items-center justify-between gap-2 text-xs text-[#0A6359]">
            <span className="flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-[#0D7A6E] shrink-0" aria-hidden="true" />
              <span>{noticeMessage}</span>
            </span>
            <button
              type="button"
              aria-label="ปิดข้อความแจ้งเตือน"
              onClick={() => setNoticeMessage(null)}
              className="text-[#0D7A6E] hover:text-[#0A6359] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Printable Official Document Sheet (Designed to fit strictly on 1 A4 page) */}
        <div className="print-slip-sheet p-6 sm:p-7 bg-white text-slate-900 space-y-4 print:space-y-2.5 max-h-[82vh] overflow-y-auto">
          {/* Institutional Header */}
          <div className="text-center border-b-2 border-slate-800 pb-3 print:pb-2 space-y-1 print:space-y-0.5">
            <HospitalLogo className="w-12 h-12 print:w-10 print:h-10 mx-auto" />
            <p className="text-xs print:text-[11px] font-semibold text-slate-600">
              กลุ่มงานเวชนิทัศน์และโสตทัศนศึกษา · โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช
            </p>
            <h3 className="text-base sm:text-lg print:text-base font-bold text-slate-900">
              ใบคำขอยืม-คืนอุปกรณ์โสตทัศนศึกษา
            </h3>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-0.5 pt-0.5 text-xs print:text-[11px] text-slate-600 tabular-nums">
              <span>
                เลขที่ใบคำขอ:{' '}
                <strong className="font-mono text-slate-900">{request.requestCode}</strong>
              </span>
              <span>จำนวนอุปกรณ์: {request.items.length} ชิ้น</span>
              <span>วันที่พิมพ์: {formatThaiDate(todayIso)}</span>
              <span>
                สถานะ: <strong className="text-slate-900">{summary.statusText}</strong>
              </span>
            </div>
          </div>

          {/* 1. Borrower Information */}
          <div className="space-y-1.5 print:space-y-1">
            <h4 className="text-xs print:text-[11px] font-bold uppercase tracking-wide text-slate-600">
              1. ข้อมูลผู้ยืมและสถานที่ใช้งาน
            </h4>
            <div className="grid grid-cols-2 gap-x-5 gap-y-2 print:gap-y-1 text-xs sm:text-sm print:text-xs border border-slate-300 rounded-xl p-3.5 print:p-2.5">
              <div>
                <span className="text-[11px] text-slate-500 block">ชื่อ-นามสกุลผู้ยืม</span>
                <span className="font-bold text-slate-900">{request.borrowerName}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">หน่วยงาน / กลุ่มงาน</span>
                <span className="font-semibold text-slate-900">{request.department}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">เบอร์โทร (ภายใน)</span>
                <span className="font-medium text-slate-900 tabular-nums">{request.phone}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 block">สถานที่ใช้งาน</span>
                <span className="font-medium text-slate-900">{request.usageLocation}</span>
              </div>
              <div className="col-span-2 pt-1.5 print:pt-1 border-t border-slate-200">
                <span className="text-[11px] text-slate-500">วัตถุประสงค์การใช้งาน: </span>
                <span className="text-slate-800">{request.purpose}</span>
              </div>
            </div>
          </div>

          {/* 2. Key Dates Timeline */}
          <div className="space-y-1.5 print:space-y-1">
            <h4 className="text-xs print:text-[11px] font-bold uppercase tracking-wide text-slate-600">
              2. บันทึกวันที่ดำเนินการและกำหนดคืน
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 print:grid-cols-5 gap-2 border border-slate-300 rounded-xl p-3 print:p-2 text-xs print:text-[11px] tabular-nums">
              <div>
                <span className="text-[11px] print:text-[10px] text-slate-500 block">วันที่ขอยืม</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(request.borrowDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] print:text-[10px] text-slate-500 block">กำหนดคืน</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(request.dueDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] print:text-[10px] text-slate-500 block">วันที่อนุมัติ</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.approvedDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] print:text-[10px] text-slate-500 block">วันที่รับของ (จ่ายของ)</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.dispatchedDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] print:text-[10px] text-slate-500 block">วันที่คืนจริง</span>
                <span className="font-semibold text-slate-900">
                  {formatThaiDate(summary.returnedDate)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Equipment Items Table */}
          <div className="space-y-1.5 print:space-y-1">
            <h4 className="text-xs print:text-[11px] font-bold uppercase tracking-wide text-slate-600">
              3. รายการอุปกรณ์ในใบคำขอ ({request.items.length} รายการ)
            </h4>
            <div className="border border-slate-300 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs print:text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 font-semibold">
                    <th className="py-2 print:py-1.5 px-2.5 w-8 text-center">#</th>
                    <th className="py-2 print:py-1.5 px-2.5">ชื่ออุปกรณ์ (รหัสครุภัณฑ์)</th>
                    <th className="py-2 print:py-1.5 px-2.5 whitespace-nowrap">สถานะ</th>
                    <th className="py-2 print:py-1.5 px-2.5">บันทึก / สภาพคืน / เหตุผล</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {request.items.map((item, idx) => (
                    <tr key={item.id}>
                      <td className="py-2 print:py-1.5 px-2.5 text-center text-slate-500 align-top tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2 print:py-1.5 px-2.5 align-top">
                        <div className="font-semibold text-slate-900">
                          {item.equipmentName}{' '}
                          <span className="font-mono font-normal text-slate-600 tabular-nums">
                            (รหัส {item.equipmentCode})
                          </span>
                        </div>
                        <div className="text-[11px] print:text-[10px] text-slate-500">
                          {item.equipmentCategory}
                          {item.equipmentLocation ? ` · เก็บที่ ${item.equipmentLocation}` : ''}
                        </div>
                      </td>
                      <td className="py-2 print:py-1.5 px-2.5 font-medium text-slate-800 align-top whitespace-nowrap">
                        <div>{ITEM_STATUS_THAI_MAP[item.status]}</div>
                        {item.returnedDate && (
                          <div className="text-[10px] text-slate-500 tabular-nums">
                            คืน {formatThaiDate(item.returnedDate)}
                          </div>
                        )}
                      </td>
                      <td className="py-2 print:py-1.5 px-2.5 text-slate-700 align-top">
                        {item.status === BorrowItemStatus.REJECTED ? (
                          <span className="text-rose-700">
                            ไม่อนุมัติ: {item.rejectReason || '-'}
                          </span>
                        ) : item.returnCondition || item.returnNote ? (
                          <div className="space-y-0.5">
                            {item.returnCondition && (
                              <div className="font-medium">สภาพ: {item.returnCondition}</div>
                            )}
                            {item.returnNote && (
                              <div className="text-slate-600">{item.returnNote}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Borrow / Handover Signature Section */}
          <div className="space-y-1.5 print:space-y-1 break-inside-avoid">
            <h4 className="text-xs print:text-[11px] font-bold uppercase tracking-wide text-slate-600">
              4. ลงชื่อการยืมและจ่ายอุปกรณ์
            </h4>
            <div className="grid grid-cols-2 gap-6 border border-slate-300 rounded-xl px-4 py-3.5 print:py-2.5 text-center text-xs print:text-[11px]">
              <div className="space-y-1.5 print:space-y-1">
                <div className="h-7 print:h-6 border-b border-dotted border-slate-400 mx-4" />
                <div className="font-semibold text-slate-900">({request.borrowerName})</div>
                <div className="text-slate-600 font-medium">ผู้ยืม / ผู้รับอุปกรณ์</div>
                <div className="text-slate-500">วันที่ ........ / ........ / ............</div>
              </div>
              <div className="space-y-1.5 print:space-y-1">
                <div className="h-7 print:h-6 border-b border-dotted border-slate-400 mx-4" />
                <div className="font-semibold text-slate-900">({officerDisplayName})</div>
                <div className="text-slate-600 font-medium">เจ้าหน้าที่ผู้จ่ายอุปกรณ์</div>
                <div className="text-slate-500">วันที่ ........ / ........ / ............</div>
              </div>
            </div>
          </div>

          {/* 5. Return Confirmation Signature Box (Same single sheet for both Borrow & Return) */}
          <div className="border-2 border-slate-500 rounded-xl p-3.5 print:p-2.5 space-y-2.5 print:space-y-2 break-inside-avoid bg-slate-50/40 print:bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-1.5 print:pb-1">
              <h4 className="text-xs print:text-[11px] font-bold text-slate-900">
                5. ส่วนบันทึกการส่งคืนอุปกรณ์ (กรอกและลงนามเมื่อส่งคืนครบถ้วน)
              </h4>
              <span className="text-[11px] print:text-[10px] text-slate-500">
                ใช้เอกสารแผ่นเดียวทั้งตอนยืมและตอนคืน
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs print:text-[11px] text-slate-700">
              <span className="font-semibold text-slate-800">สภาพอุปกรณ์เมื่อส่งคืน:</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 border border-slate-600 rounded-[2px]" aria-hidden="true" />
                ปกติสมบูรณ์
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 border border-slate-600 rounded-[2px]" aria-hidden="true" />
                ชำรุดเล็กน้อย
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 border border-slate-600 rounded-[2px]" aria-hidden="true" />
                ชำรุด / ต้องซ่อม
              </span>
            </div>

            <div className="text-xs print:text-[11px] text-slate-600">
              หมายเหตุการส่งคืน: .......................................................................................................................................
            </div>

            <div className="grid grid-cols-2 gap-6 pt-1 text-center text-xs print:text-[11px]">
              <div className="space-y-1.5 print:space-y-1">
                <div className="h-7 print:h-6 border-b border-dotted border-slate-400 mx-4" />
                <div className="font-semibold text-slate-800">
                  (............................................)
                </div>
                <div className="text-slate-600 font-medium">ผู้ส่งคืนอุปกรณ์</div>
                <div className="text-slate-500">วันที่ส่งคืน ........ / ........ / ............</div>
              </div>
              <div className="space-y-1.5 print:space-y-1">
                <div className="h-7 print:h-6 border-b border-dotted border-slate-400 mx-4" />
                <div className="font-semibold text-slate-800">
                  (............................................)
                </div>
                <div className="text-slate-600 font-medium">เจ้าหน้าที่ผู้รับคืนอุปกรณ์</div>
                <div className="text-slate-500">วันที่รับคืน ........ / ........ / ............</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
