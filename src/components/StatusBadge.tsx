import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  PackageCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  BorrowItemStatus,
  BorrowRequestStatus,
  EquipmentStatus,
} from '../types/equipment';

export function EquipmentStatusLabel({ status }: { status: EquipmentStatus }) {
  switch (status) {
    case EquipmentStatus.AVAILABLE:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-xs font-medium whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ว่าง
        </span>
      );
    case EquipmentStatus.BORROWED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          ถูกยืม
        </span>
      );
    case EquipmentStatus.MAINTENANCE:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium whitespace-nowrap shrink-0">
          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
          ซ่อมบำรุง
        </span>
      );
    case EquipmentStatus.DAMAGED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium whitespace-nowrap shrink-0">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          ชำรุด
        </span>
      );
  }
}

export function BorrowItemStatusLabel({
  status,
  overdue = false,
}: {
  status: BorrowItemStatus;
  overdue?: boolean;
}) {
  if (overdue && status === BorrowItemStatus.DISPATCHED) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        เกินกำหนดคืน
      </span>
    );
  }

  switch (status) {
    case BorrowItemStatus.PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          รออนุมัติ
        </span>
      );
    case BorrowItemStatus.APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium whitespace-nowrap shrink-0">
          <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
          อนุมัติแล้ว · รอรับของ
        </span>
      );
    case BorrowItemStatus.DISPATCHED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          จ่ายของแล้ว · กำลังยืม
        </span>
      );
    case BorrowItemStatus.RETURNED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-xs font-medium whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          คืนแล้ว
        </span>
      );
    case BorrowItemStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium whitespace-nowrap shrink-0">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          ไม่อนุมัติ
        </span>
      );
  }
}

export function BorrowRequestStatusBadge({
  status,
  text,
  overdue = false,
}: {
  status: BorrowRequestStatus;
  text: string;
  overdue?: boolean;
}) {
  if (overdue) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{text}</span>
      </span>
    );
  }

  switch (status) {
    case BorrowRequestStatus.PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
    case BorrowRequestStatus.PARTIALLY_APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 text-violet-800 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
    case BorrowRequestStatus.APPROVED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 text-xs font-semibold">
          <PackageCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
    case BorrowRequestStatus.DISPATCHED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
    case BorrowRequestStatus.RETURNED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
    case BorrowRequestStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{text}</span>
        </span>
      );
  }
}
