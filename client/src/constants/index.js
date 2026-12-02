export const ROLES = {
  MEMBER: 'member',
  LIBRARIAN: 'librarian',
  ADMIN: 'admin',
};

export const STATUS_STYLES = {
  active: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  returned: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  overdue: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  'due-soon': 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

export const ROLE_STYLES = {
  admin: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  librarian: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  member: 'bg-brand-500/10 text-brand-700 dark:text-brand-300',
};

export const BOOK_SORT_OPTIONS = [
  { value: 'createdAt', label: 'Recently added' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'publishedYear', label: 'Publication year' },
];

export const LOAN_SORT_OPTIONS = [
  { value: 'issuedAt', label: 'Borrow date' },
  { value: 'dueDate', label: 'Due date' },
  { value: 'createdAt', label: 'Recently created' },
];
