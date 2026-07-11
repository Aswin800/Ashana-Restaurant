const { User, Coupon } = require('../models/index');
const { getSetting } = require('./settings');
const { createCoupon } = require('./coupons');
const sendEmail = require('./sendEmail');

const checkBirthdaysAndSendEmails = async () => {
  try {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const dayMonth = `${month}-${day}`; // MM-DD

    const users = await User.find({ dob: { $exists: true, $ne: null } });
    
    for (const user of users) {
      // Split user dob (format YYYY-MM-DD or MM-DD)
      if (user.dob && user.dob.length >= 5) {
        if (user.dob.endsWith(dayMonth)) {
          // Check if coupon already awarded this year
          const currentYear = today.getFullYear();
          const startOfYear = new Date(currentYear, 0, 1);
          const endOfYear = new Date(currentYear, 11, 31);
          
          const existingCoupon = await Coupon.findOne({
            user: user._id,
            type: 'birthday',
            createdAt: { $gte: startOfYear, $lte: endOfYear }
          });

          if (!existingCoupon) {
            const discount = await getSetting('birthdayDiscount');
            const expiry = await getSetting('birthdayCouponExpiry');
            
            const coupon = await createCoupon({
              userId: user._id,
              discountPercentage: discount,
              expiryDays: expiry,
              type: 'birthday'
            });

            // Send Email
            await sendEmail({
              email: user.email,
              subject: '🎉 Happy Birthday from Ashana Kitchen! 🎉',
              html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9; text-align: center;">
                  <h1 style="color: #cf6e4b; font-family: Georgia, serif; margin-bottom: 10px;">Happy Birthday, ${user.name}! 🎂</h1>
                  <p style="font-size: 16px; color: #57534e; line-height: 1.6;">We hope you have an incredible day filled with love, laughter, and delicious food.</p>
                  <p style="font-size: 16px; color: #57534e; line-height: 1.6;">As a special birthday gift from our family to yours, please enjoy a <strong>${discount}% discount</strong> on your next order or seating booking!</p>
                  <div style="margin: 30px auto; display: inline-block;">
                    <span style="font-size: 28px; font-weight: bold; letter-spacing: 3px; color: #cf6e4b; background-color: #fbeee9; padding: 12px 24px; border-radius: 8px; border: 2px dashed #cf6e4b; font-family: monospace;">${coupon.code}</span>
                  </div>
                  <p style="font-size: 12px; color: #a8a29e;">This coupon is valid for ${expiry} days. Present this code at checkout or reservation verify screen.</p>
                  <hr style="border: 0; border-top: 1px solid #e7e5e4; margin: 25px 0;" />
                  <p style="font-size: 11px; color: #a8a29e;">Ashana Kitchen | 123 Culinary Boulevard, Chennai</p>
                </div>
              `
            });
          }
        }
      }
    }
  } catch (error) {
    console.error('Error running birthday checker:', error.message);
  }
};

module.exports = { checkBirthdaysAndSendEmails };
