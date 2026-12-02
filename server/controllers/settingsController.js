import { success } from '../utils/api.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getSettings } from '../services/settingsService.js';
import SystemSetting from '../models/SystemSetting.js';
import { logActivity } from '../services/activityService.js';

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  const { libraryName, address, phone, email, description, loanPeriodDays, maxBooksPerMember, finePerDay, maxRenewals } = settings;
  return success(res, { message: 'Library settings retrieved', data: { settings: { libraryName, address, phone, email, description, loanPeriodDays, maxBooksPerMember, finePerDay, maxRenewals } } });
});

export const updateSettings = asyncHandler(async (req, res) => {
  await getSettings();
  const allowed = ['libraryName', 'address', 'phone', 'email', 'description', 'loanPeriodDays', 'maxBooksPerMember', 'finePerDay', 'maxRenewals'];
  const update = {};
  for (const field of allowed) if (req.body[field] !== undefined) update[field] = req.body[field];
  update.updatedBy = req.user._id;
  const settings = await SystemSetting.findOneAndUpdate({ key: 'global' }, { $set: update }, { new: true, runValidators: true }).lean();
  await logActivity({
    actor: req.user._id, actorName: req.user.name, action: 'SETTINGS_UPDATED', entity: 'SystemSetting',
    description: 'Updated library policies and information',
  });
  return success(res, { message: 'Settings saved', data: { settings } });
});
