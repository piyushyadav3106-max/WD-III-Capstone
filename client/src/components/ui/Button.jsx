import { Loader2 } from 'lucide-react';

const variants = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
};

export default function Button({
  children, variant = 'primary', size = 'md', loading = false, className = '', disabled, ...props
}) {
  const sizing = size === 'sm' ? 'px-3 py-1.5 text-xs' : '';
  return (
    <button
      type={props.type || 'button'}
      className={`${variants[variant] || variants.primary} ${sizing} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}
