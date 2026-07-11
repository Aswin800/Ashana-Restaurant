const { Report, AuditLog } = require('../models/index');
const sendEmail = require('../utils/sendEmail');

// @desc    Submit a complaint or feedback
// @route   POST /api/reports
// @access  Private
const createReport = async (req, res) => {
  const { subject, category, description, image } = req.body;

  if (!subject || !category || !description) {
    return res.status(400).json({ success: false, message: 'Please provide subject, category, and description' });
  }

  try {
    // 1. Save support report ticket to MongoDB
    const report = await Report.create({
      user: req.user._id,
      subject,
      category,
      description,
      image: image || '',
      status: 'Pending'
    });

    console.log(`\n--- [ADMIN ALERTS (REPORT SUBMITTED)] ---`);
    console.log(`User ${req.user.name} submitted a ${category}:`);
    console.log(`Subject: ${subject}`);
    console.log(`-----------------------------------------\n`);

    // 2. Prepare Category Specific Email Contents
    const ownerEmail = process.env.RESTAURANT_OWNER_EMAIL;
    const submissionDateStr = new Date(report.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    let emailSubject = '';
    let emailHtml = '';
    const attachments = [];

    // Parse image attachment if present for Complaints
    if (category === 'Complaint') {
      emailSubject = `New Customer Complaint - Ashana Kitchen`;
      
      // Parse base64 or file path
      if (image && image.startsWith('data:image/')) {
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const fileType = matches[1];
          const base64Data = matches[2];
          attachments.push({
            filename: `complaint_attachment.${fileType.split('/')[1] || 'png'}`,
            content: Buffer.from(base64Data, 'base64')
          });
        }
      }

      emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
          <h2 style="color: #dc2626; border-bottom: 2px solid #dc2626; padding-bottom: 10px; margin-bottom: 20px;">New Customer Complaint Registered</h2>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; font-weight: bold; width: 140px; border-bottom: 1px solid #f5f5f4;">Customer Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.name}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Customer Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.email}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Phone Number:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.phone || 'N/A'}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Subject:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; font-weight: bold; color: #1c1917;">${subject}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Category:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${category}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4; vertical-align: top;">Description:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; white-space: pre-wrap; line-height: 1.5;">${description}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Date and Time:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${submissionDateStr}</td></tr>
          </table>
        </div>
      `;
    } else if (category === 'Feedback') {
      emailSubject = `New Customer Feedback - Ashana Kitchen`;
      emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
          <h2 style="color: #3b82f6; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; margin-bottom: 20px;">New Customer Feedback Submitted</h2>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; font-weight: bold; width: 140px; border-bottom: 1px solid #f5f5f4;">Customer Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.name}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.email}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Rating:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; font-weight: bold; color: #cf6e4b;">N/A (General Form)</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4; vertical-align: top;">Comments:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; white-space: pre-wrap; line-height: 1.5;">${description}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Date:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${submissionDateStr}</td></tr>
          </table>
        </div>
      `;
    } else {
      // Suggestion
      emailSubject = `New Customer Suggestion - Ashana Kitchen`;
      emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 25px; border: 1px solid #e7e5e4; border-radius: 12px; background-color: #fafaf9;">
          <h2 style="color: #10b981; border-bottom: 2px solid #10b981; padding-bottom: 10px; margin-bottom: 20px;">New Customer Suggestion Received</h2>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <tr><td style="padding: 8px 0; font-weight: bold; width: 140px; border-bottom: 1px solid #f5f5f4;">Customer Name:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.name}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Email:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${req.user.email}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4; vertical-align: top;">Suggestion:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4; white-space: pre-wrap; line-height: 1.5;">${description}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: bold; border-bottom: 1px solid #f5f5f4;">Date:</td><td style="padding: 8px 0; border-bottom: 1px solid #f5f5f4;">${submissionDateStr}</td></tr>
          </table>
        </div>
      `;
    }

    // 3. Dispatch Nodemailer Alert with error boundary
    try {
      await sendEmail({
        email: ownerEmail,
        subject: emailSubject,
        html: emailHtml,
        attachments
      });
      
      // Email Sent successfully
      return res.status(201).json({
        success: true,
        message: 'Submission saved and email notification sent.',
        report
      });
    } catch (emailErr) {
      // Log email error but do NOT fail the API request (non-blocking)
      console.error('Email sending failed for support ticket. Full Nodemailer Error:', emailErr);
      
      return res.status(201).json({
        success: true,
        message: 'Support ticket saved successfully.',
        report
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error submitting support ticket' });
  }
};

// @desc    Get user's complaints list
// @route   GET /api/reports/my-reports
// @access  Private
const getMyReports = async (req, res) => {
  try {
    const reports = await Report.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      reports
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading tickets history' });
  }
};

// @desc    Get all complaints (Admin)
// @route   GET /api/reports
// @access  Private/Admin
const getAllReports = async (req, res) => {
  try {
    const reports = await Report.find().sort({ createdAt: -1 }).populate('user');
    res.status(200).json({
      success: true,
      reports
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error loading administrative ticket records' });
  }
};

// @desc    Update complaint status
// @route   PUT /api/reports/:id
// @access  Private/Admin
const updateReportStatus = async (req, res) => {
  const { status } = req.body;
  const reportId = req.params.id;

  if (!status || !['Pending', 'In Progress', 'Resolved'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid ticket status type' });
  }

  try {
    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(444).json({ success: false, message: 'Support ticket not found' });
    }

    await Report.findByIdAndUpdate(reportId, { $set: { status } });

    // Log admin action
    await AuditLog.create({
      admin: req.user._id,
      action: 'RESOLVE_TICKET',
      details: `Set status of ticket ID: ${reportId} ("${report.subject}") to: ${status}`
    });

    res.status(200).json({
      success: true,
      message: 'Ticket status updated successfully'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || 'Server error updating ticket status' });
  }
};

module.exports = {
  createReport,
  getMyReports,
  getAllReports,
  updateReportStatus
};
