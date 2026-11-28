import { closingSoon, describeStatus, type OpenStatus } from '../lib/status'

export function StatusBadge({ status, size = 'md' }: { status: OpenStatus; size?: 'sm' | 'md' }) {
  const kind = closingSoon(status) ? 'soon' : status.kind
  return (
    <span className={`badge badge--${kind} badge--${size}`}>
      {describeStatus(status)}
      {kind === 'soon' && <span className="badge__extra">, closing soon</span>}
    </span>
  )
}
