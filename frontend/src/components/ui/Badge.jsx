const variants = {
  scheduled: 'badge-primary',
  completed: 'badge-success',
  cancelled: 'badge-danger',
  'no-show': 'badge-warning',
  admin: 'badge-warning',
  provider: 'badge-primary',
  default: 'badge bg-gray-100 text-gray-700',
};

export function Badge({ children, variant }) {
  const cls = variants[variant] || variants[variant?.toLowerCase()] || variants.default;
  return <span className={cls}>{children}</span>;
}

export function StatusBadge({ status }) {
  const labels = {
    scheduled: 'Scheduled',
    completed: 'Completed',
    cancelled: 'Cancelled',
    'no-show': 'No Show',
  };
  return <Badge variant={status}>{labels[status] || status}</Badge>;
}
