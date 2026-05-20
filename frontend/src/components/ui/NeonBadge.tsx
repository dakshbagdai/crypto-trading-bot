import React from 'react';

type BadgeStatus =
  | 'paid'
  | 'unpaid'
  | 'overdue'
  | 'pending'
  | 'recurring'
  | 'critical'
  | 'warning'
  | 'info'
  | 'active'
  | 'inactive';

interface NeonBadgeProps {
  status: BadgeStatus;
  label?: string;
}

const labelMap: Record<BadgeStatus, string> = {
  paid: 'PAID',
  unpaid: 'UNPAID',
  overdue: 'OVERDUE',
  pending: 'PENDING',
  recurring: 'RECURRING',
  critical: 'CRITICAL',
  warning: 'WARNING',
  info: 'INFO',
  active: 'ACTIVE',
  inactive: 'INACTIVE',
};

export default function NeonBadge({ status, label }: NeonBadgeProps) {
  return (
    <span className={`badge badge-${status}`}>{label ?? labelMap[status]}</span>
  );
}
