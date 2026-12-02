import SystemSetting from '../models/SystemSetting.js';

// Atomic upsert avoids a race when several first requests try to create the
// singleton settings document at the same time.
export async function getSettings() {
  return SystemSetting.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
}
