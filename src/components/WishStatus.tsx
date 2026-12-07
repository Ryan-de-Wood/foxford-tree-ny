import type { ModerationStatus, ContestStatus } from '../types/campaign';

interface Props {
  moderationStatus: ModerationStatus;
  contestStatus?: ContestStatus;
}

export default function WishStatus({ moderationStatus, contestStatus }: Props) {
  let label = '';
  let className = '';

  if (moderationStatus === 'pending') {
    label = 'На проверке';
    className = 'status-pending';
  } else if (moderationStatus === 'approved' && contestStatus === 'waiting_draw') {
    label = 'Принято — ждёт розыгрыша';
    className = 'status-approved';
  } else if (moderationStatus === 'approved' && contestStatus === 'selected') {
    label = 'Выбрано';
    className = 'status-selected';
  } else if (moderationStatus === 'approved' && contestStatus === 'not_selected') {
    label = 'Розыгрыш завершён';
    className = 'status-approved';
  } else if (moderationStatus === 'needs_edit') {
    label = 'Нужно исправить';
    className = 'status-needs-edit';
  } else if (moderationStatus === 'rejected') {
    label = 'Не прошло проверку';
    className = 'status-rejected';
  } else {
    label = moderationStatus;
    className = 'status-pending';
  }

  return <span className={`status-badge ${className}`}>{label}</span>;
}
