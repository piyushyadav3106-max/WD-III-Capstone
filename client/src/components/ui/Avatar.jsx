import { initials } from '../../utils/format.js';

const palette = [
  'bg-brand-100 text-brand-800 dark:bg-brand-800 dark:text-brand-100',
  'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200',
  'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
  'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200',
];

export default function Avatar({ name = '', size = 'md', className = '' }) {
  const index = name.charCodeAt(0) % palette.length || 0;
  const sizing = size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-10 w-10 text-sm';
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-lg font-bold ${sizing} ${palette[index]} ${className}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
