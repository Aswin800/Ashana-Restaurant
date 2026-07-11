const { Settings } = require('../models/index');

const defaultSettings = {
  birthdayDiscount: 15, // 15% discount
  birthdayCouponExpiry: 30, // 30 days expiry
  referralReferrerReward: 100, // ₹100 reward
  referralRefereeReward: 50, // ₹50 reward
  accountLockoutDuration: 15, // 15 minutes lockout
  membershipBronzeThreshold: 0,
  membershipSilverThreshold: 1000,
  membershipGoldThreshold: 5000,
  membershipPlatinumThreshold: 10005
};

// Seed default settings if not already present
const seedSettings = async () => {
  try {
    for (const [key, value] of Object.entries(defaultSettings)) {
      const exists = await Settings.findOne({ key });
      if (!exists) {
        await Settings.create({ key, value });
      }
    }
  } catch (error) {
    console.error('Error seeding default settings:', error.message);
  }
};

// Get setting value
const getSetting = async (key) => {
  try {
    const setting = await Settings.findOne({ key });
    if (setting) return setting.value;
    return defaultSettings[key];
  } catch (error) {
    console.error(`Error fetching setting for key ${key}:`, error.message);
    return defaultSettings[key];
  }
};

// Set setting value
const setSetting = async (key, value) => {
  try {
    let setting = await Settings.findOne({ key });
    if (setting) {
      setting.value = value;
      await setting.save();
    } else {
      await Settings.create({ key, value });
    }
    return true;
  } catch (error) {
    console.error(`Error saving setting for key ${key}:`, error.message);
    return false;
  }
};

module.exports = {
  seedSettings,
  getSetting,
  setSetting,
  defaultSettings
};
