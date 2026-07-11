const { Coupon } = require('../models/index');
const crypto = require('crypto');

const createCoupon = async ({ userId, discountPercentage, expiryDays, type }) => {
  const code = `${type.toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (expiryDays || 30));

  const coupon = await Coupon.create({
    code,
    discountPercentage,
    expiresAt,
    user: userId,
    type
  });
  return coupon;
};

module.exports = { createCoupon };
