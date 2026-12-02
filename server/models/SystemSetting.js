import mongoose from 'mongoose';

const { Schema } = mongoose;

const systemSettingSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'global', enum: ['global'] },
    libraryName: { type: String, trim: true, default: 'LibraTrack Public Library' },
    address: { type: String, trim: true, default: '12 Knowledge Avenue, Springfield' },
    phone: { type: String, trim: true, default: '+1 (555) 014-2024' },
    email: { type: String, trim: true, default: 'library@libratrack.demo' },
    description: { type: String, trim: true, default: 'A community library for readers, learners and researchers.' },
    loanPeriodDays: { type: Number, min: 1, max: 90, default: 14 },
    maxBooksPerMember: { type: Number, min: 1, max: 20, default: 5 },
    finePerDay: { type: Number, min: 0, max: 100, default: 0.5 },
    maxRenewals: { type: Number, min: 0, max: 5, default: 2 },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

export default mongoose.model('SystemSetting', systemSettingSchema);
