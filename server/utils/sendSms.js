const twilio = require('twilio');

const sendSms = async (to, body) => {
  try {
    const hasTwilioConfig = process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER;
    if (hasTwilioConfig) {
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      const message = await client.messages.create({
        body,
        from: process.env.TWILIO_PHONE_NUMBER,
        to
      });
      console.log(`SMS successfully dispatched via Twilio: ${message.sid}`);
      return message;
    } else {
      console.log('Twilio credentials not configured in .env. SMS simulation logged below:');
      console.log(`[SMS NOTIFICATION MOCK (TWILIO)] To: ${to} | Content: "${body}"`);
      return null;
    }
  } catch (error) {
    console.error(`Twilio SMS Error: ${error.message}`);
    console.log(`[SMS BACKUP LOG] To: ${to} | Content: "${body}"`);
    return null;
  }
};

module.exports = sendSms;
