import { Camera, Mic, Projector, Video, Volume2 } from 'lucide-react';
import { EquipmentCategory } from '../types/equipment';

interface EquipmentIconProps {
  category: EquipmentCategory | string;
  size?: 'sm' | 'md' | 'lg';
}

export function EquipmentIcon({ category, size = 'md' }: EquipmentIconProps) {
  const boxClass =
    size === 'sm'
      ? 'w-10 h-10 rounded-xl'
      : size === 'lg'
        ? 'w-14 h-14 rounded-2xl'
        : 'w-12 h-12 rounded-xl';

  const iconClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-6 h-6';

  const renderIcon = () => {
    const label = category.toLowerCase();
    if (
      category === EquipmentCategory.PROJECTOR ||
      label.includes('โปรเจกเตอร์') ||
      label.includes('projector') ||
      label.includes('ฉาย')
    ) {
      return <Projector className={iconClass} strokeWidth={1.8} />;
    }
    if (
      category === EquipmentCategory.MICROPHONE ||
      label.includes('ไมโครโฟน') ||
      label.includes('ไมค์') ||
      label.includes('mic')
    ) {
      return <Mic className={iconClass} strokeWidth={1.8} />;
    }
    if (
      category === EquipmentCategory.CAMERA ||
      label.includes('กล้อง') ||
      label.includes('camera') ||
      label.includes('ถ่ายภาพ')
    ) {
      return <Camera className={iconClass} strokeWidth={1.8} />;
    }
    if (
      category === EquipmentCategory.AUDIO ||
      label.includes('เสียง') ||
      label.includes('ลำโพง') ||
      label.includes('audio')
    ) {
      return <Volume2 className={iconClass} strokeWidth={1.8} />;
    }
    return <Video className={iconClass} strokeWidth={1.8} />;
  };

  return (
    <div
      className={`${boxClass} bg-[#E6F6F3] text-[#0D7A6E] flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {renderIcon()}
    </div>
  );
}
