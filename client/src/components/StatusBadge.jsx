import { STATUS_LABEL } from '../utils/format.js';

export default function StatusBadge({ status, label }) {
  return <span className={`badge badge-${status}`}>{label || STATUS_LABEL[status] || status}</span>;
}
