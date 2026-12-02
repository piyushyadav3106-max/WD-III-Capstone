const DAY = 86_400_000;

// Computes the same fields as the Loan schema virtuals. Works for both Mongoose
// documents and plain lean objects (Mongoose's lean({ virtuals: true }) does not
// reliably emit virtuals across versions), so every loan-returning endpoint
// exposes a consistent shape.
export function serializeLoan(loan) {
  const base = typeof loan.toJSON === 'function' ? loan.toJSON() : { ...loan };
  const isOverdue = base.status === 'active' && new Date(base.dueDate) < new Date();
  const daysOverdue = isOverdue ? Math.ceil((Date.now() - new Date(base.dueDate).getTime()) / DAY) : 0;
  const effectiveStatus = base.status === 'returned' ? 'returned' : (isOverdue ? 'overdue' : 'active');
  return { ...base, isOverdue, daysOverdue, effectiveStatus };
}
