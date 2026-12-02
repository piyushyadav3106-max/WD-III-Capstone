import mongoose from 'mongoose';

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    color: { type: String, trim: true, default: '#0d9488', match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value'] },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

categorySchema.pre('findOneAndUpdate', function normalize() {
  const update = this.getUpdate() || {};
  if (update.name) update.name = String(update.name).trim();
  if (update.description) update.description = String(update.description).trim();
});

export default mongoose.model('Category', categorySchema);
