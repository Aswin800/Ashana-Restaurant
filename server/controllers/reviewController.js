const { Review, AuditLog } = require('../models/index');
const sendEmail = require('../utils/sendEmail');

// @desc    Get all reviews
// @route   GET /api/reviews
// @access  Public
const getReviews = async (req, res) => {
  try {
    const items = await Review.find().populate('user', 'name').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: items.length, reviews: items });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading reviews' });
  }
};

// @desc    Create a review
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
  const { rating, comment, reviewerName } = req.body;

  if (!rating || !comment) {
    return res.status(400).json({ success: false, message: 'Please provide rating and comment' });
  }

  try {
    const item = await Review.create({
      user: req.user._id,
      reviewerName: reviewerName || req.user.name,
      rating: parseInt(rating),
      comment
    });

    // Populate user to retrieve email
    const userWithEmail = await req.user.constructor.findById(req.user._id);

    const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
    const submissionDateStr = new Date(item.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const emailSubject = `New Customer Feedback - Ashana Kitchen`;
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
        <h2 style="color: #3b82f6; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px;">New Customer Feedback Submitted</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr><td style="padding: 8px 0; font-weight: bold; width: 140px; border-bottom: 1px solid #f5f5f4;">Customer Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${item.reviewerName}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${userWithEmail ? userWithEmail.email : 'N/A'}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Rating:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; font-weight: bold; color: #cf6e4b;">${rating} / 5 Stars</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4; vertical-align: top;">Comments:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; white-space: pre-wrap; line-height: 1.5;">${comment}</td></tr>
          <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Date:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${submissionDateStr}</td></tr>
        </table>
      </div>
    `;

    try {
      await sendEmail({
        email: ownerEmail,
        subject: emailSubject,
        html: emailHtml
      });
    } catch (emailErr) {
      console.error('Email sending failed for review feedback. Full Nodemailer Error:', emailErr);
    }

    res.status(201).json({ success: true, review: item });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error creating review' });
  }
};

// @desc    Delete a review
// @route   DELETE /api/reviews/:id
// @access  Private
const deleteReview = async (req, res) => {
  const { id } = req.params;

  try {
    const item = await Review.findById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    // Owner of the review or admin can delete
    if (item.user && item.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    await Review.findByIdAndDelete(id);

    if (req.user.role === 'admin') {
      await AuditLog.create({
        admin: req.user._id,
        action: 'DELETE_REVIEW',
        details: `Deleted review from "${item.reviewerName}"`
      });
    }

    res.status(200).json({ success: true, message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error deleting review' });
  }
};

module.exports = {
  getReviews,
  createReview,
  deleteReview
};
