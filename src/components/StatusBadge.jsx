import React from 'react';

/**
 * Displays a colored pill badge for appointment or availability statuses.
 */
const StatusBadge = ({ status }) => {
  const normalized = (status || '').toLowerCase();
  let className = 'badge ';

  if (normalized === 'pending') className += 'badge-pending';
  else if (normalized === 'approved' || normalized === 'available')
    className += 'badge-approved';
  else if (normalized === 'completed') className += 'badge-completed';
  else if (
    normalized === 'rejected' ||
    normalized === 'cancelled' ||
    normalized.includes('unavailable')
  )
    className += 'badge-rejected';
  else className += 'badge-pending';

  return <span className={className}>{status}</span>;
};

export default StatusBadge;
