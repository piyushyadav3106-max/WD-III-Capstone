import { STATUS_STYLES, ROLE_STYLES } from '../../constants/index.js';

export default function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-soft text-muted',
    ...STATUS_STYLES,
    ...ROLE_STYLES,
  };
  const label = String(children || '').replace(/[-_]/g, ' ');
  return <span className={`badge capitalize ${tones[tone] || tones.neutral} ${className}`}>{label}</span>;
}
