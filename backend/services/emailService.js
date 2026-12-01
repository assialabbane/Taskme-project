const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.ethereal.email',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

const sendEmail = async (to, subject, text, html) => {
    // Mock mode if no credentials
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.log('================ [MOCK EMAIL] ================');
        console.log(`To: ${to}`);
        console.log(`Subject: ${subject}`);
        console.log(`Text: ${text}`);
        console.log('==============================================');
        return;
    }

    try {
        const info = await transporter.sendMail({
            from: process.env.SMTP_FROM || '"TaskMe App" <no-reply@taskme.com>',
            to,
            subject,
            text,
            html,
        });
        console.log(`[EmailService] Message sent: ${info.messageId}`);
    } catch (error) {
        console.error('[EmailService] Error sending email:', error);
    }
};

module.exports = { sendEmail };
