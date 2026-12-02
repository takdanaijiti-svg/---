import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Wrench,
  XCircle,
} from 'lucide-react';
import { BorrowStatus, EquipmentStatus } from '../types/equipment';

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

export function BorrowStatusLabel({
  status,
  overdue = false,
}: {
  status: BorrowStatus;
  overdue?: boolean;
}) {
  if (overdue && status === BorrowStatus.ACTIVE) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        เกินกำหนดคืน
      </span>
    );
  }

  switch (status) {
    case BorrowStatus.ACTIVE:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          กำลังยืม
        </span>
      );
    case BorrowStatus.PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          รออนุมัติ
        </span>
      );
    case BorrowStatus.RETURN_PENDING:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium whitespace-nowrap shrink-0">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          รอตรวจรับคืน
        </span>
      );
    case BorrowStatus.RETURNED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFFAF7] text-[#0D7A6E] text-xs font-medium whitespace-nowrap shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          คืนแล้ว
        </span>
      );
    case BorrowStatus.REJECTED:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium whitespace-nowrap shrink-0">
          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
          ปฏิเสธ
        </span>
      );
  }
}
