const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // Validate presence of required environment variables
  const requiredEnv = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'RESTAURANT_OWNER_EMAIL'];
  const missing = requiredEnv.filter(env => !process.env[env] || process.env[env].trim() === '');
  
  if (missing.length > 0) {
    const errorMsg = `SMTP credentials or recipient details are missing in .env: ${missing.join(', ')}`;
    console.error(`Email Failed | Recipient Email: ${options.email || 'N/A'} | Error Message: ${errorMsg}`);
    throw new Error(errorMsg);
  }

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  // Configure transporter strictly from environment variables (no sandbox fallbacks)
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // Use true for 465, false for 587 or other ports
    auth: {
      user,
      pass
    }
  });

  try {
    // Verify SMTP connection
    await transporter.verify();
    console.log('SMTP Connected');

    const mailOptions = {
      from: `"Ashana Kitchen System" <${user}>`,
      to: options.email,
      subject: options.subject,
      html: options.html,
      attachments: options.attachments || []
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email Sent Successfully | Recipient Email: ${options.email}`);
    return info;
  } catch (error) {
    console.error(`Email Failed | Recipient Email: ${options.email} | Error Message: ${error.message}`);
    console.error('Full Nodemailer Error:', error);
    throw error;
  }
};

module.exports = sendEmail;
