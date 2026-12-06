export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const dateTime = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const dateOnly = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export const shortAddr = (a = '', n = 2) => a.split(',').slice(0, n).join(',');

export const STATUS_LABEL = {
  pending: 'Awaiting payment',
  confirmed: 'Confirmed',
  assigned: 'Driver assigned',
  ongoing: 'On trip',
  completed: 'Completed',
  cancelled: 'Cancelled',
  unpaid: 'Unpaid',
  paid: 'Paid',
  refunded: 'Refunded',
  failed: 'Failed',
  created: 'Initiated',
  success: 'Success',
};
