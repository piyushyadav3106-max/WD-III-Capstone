import mongoose from 'mongoose';

const { Schema } = mongoose;

const loanSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true },
    book: { type: Schema.Types.ObjectId, ref: 'Book', required: true, index: true },
    bookTitle: { type: String, required: true },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    returnedAt: { type: Date, default: null },
    issuedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    returnedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: ['active', 'returned'], default: 'active', index: true },
    fineAmount: { type: Number, default: 0, min: 0 },
    renewals: { type: Number, default: 0, min: 0, max: 5 },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true },
);

loanSchema.pre('validate', function validateDates() {
  if (this.dueDate && this.issuedAt && this.dueDate <= this.issuedAt) {
    this.invalidate('dueDate', 'Due date must be after issue date');
  }
  if (this.returnedAt && this.returnedAt < this.issuedAt) {
    this.invalidate('returnedAt', 'Return date cannot be before issue date');
  }
});

loanSchema.virtual('isOverdue').get(function isOverdue() {
  return this.status === 'active' && new Date(this.dueDate) < new Date();
});

loanSchema.virtual('daysOverdue').get(function daysOverdue() {
  if (!this.isOverdue) return 0;
  return Math.ceil((Date.now() - new Date(this.dueDate).getTime()) / 86_400_000);
});

loanSchema.virtual('effectiveStatus').get(function effectiveStatus() {
  if (this.status === 'returned') return 'returned';
  return this.isOverdue ? 'overdue' : 'active';
});

loanSchema.set('toJSON', { virtuals: true });
// Compound indexes for the most common loan queries.
loanSchema.index({ user: 1, status: 1 });
loanSchema.index({ book: 1, status: 1 });
loanSchema.index({ status: 1, dueDate: 1 });
loanSchema.index({ issuedAt: -1 });
// Database-level guarantee: a member can have at most one active loan per book,
// even if two requests arrive concurrently. Returned loans are excluded so the
// same title can be borrowed again later.
loanSchema.index(
  { user: 1, book: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'one_active_loan_per_user_book' },
);

export default mongoose.model('Loan', loanSchema);
