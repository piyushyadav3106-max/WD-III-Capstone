import mongoose from 'mongoose';

const { Schema } = mongoose;

const bookSchema = new Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 2, maxlength: 180 },
    author: { type: String, required: [true, 'Author is required'], trim: true, minlength: 2, maxlength: 120 },
    isbn: {
      type: String,
      required: [true, 'ISBN is required'],
      unique: true,
      trim: true,
      match: [/^(97[89])?[0-9]{9}[0-9Xx]$/, 'Please provide a valid 10 or 13 digit ISBN'],
    },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'], index: true },
    description: { type: String, trim: true, maxlength: 1200, default: '' },
    publisher: { type: String, trim: true, maxlength: 120, default: '' },
    publishedYear: {
      type: Number,
      min: [1450, 'Published year is too early'],
      max: [2100, 'Published year is too late'],
    },
    shelf: { type: String, trim: true, maxlength: 40, default: 'General' },
    copiesTotal: { type: Number, required: true, min: [1, 'At least one copy is required'], max: 1000 },
    copiesAvailable: { type: Number, required: true, min: 0 },
    coverColor: { type: String, trim: true, default: '#0f766e', match: [/^#[0-9a-fA-F]{6}$/, 'Cover color must be a hex value'] },
    addedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

bookSchema.pre('validate', function validateCopies() {
  if (this.copiesAvailable > this.copiesTotal) {
    this.invalidate('copiesAvailable', 'Available copies cannot exceed total copies');
  }
});

bookSchema.pre('findOneAndUpdate', function normalizeUpdate() {
  const update = this.getUpdate() || {};
  for (const field of ['title', 'author', 'isbn', 'publisher', 'shelf']) {
    if (update[field]) update[field] = String(update[field]).trim();
  }
});

bookSchema.index({ title: 1 });
bookSchema.index({ author: 1 });

export default mongoose.model('Book', bookSchema);
