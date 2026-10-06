const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.MAILTRAP_HOST,
    port: Number(process.env.MAILTRAP_PORT),
    secure: Number(process.env.MAILTRAP_PORT) === 465,
    auth: {
        user: process.env.MAILTRAP_USER,
        pass: process.env.MAILTRAP_PASSWORD,
    },
});

const sendEmail = async ({ to, subject, text, html }) => {
    try {
        const info = await transporter.sendMail({
            from: {
                name: process.env.MAIL_FROM_NAME || 'CollectPro',
                address: process.env.MAIL_FROM_EMAIL,
            },
            to,
            subject,
            text,
            html,
        });

        console.log('Email sent successfully:', info.messageId);

        return {
            success: true,
            messageId: info.messageId,
        };
    } catch (error) {
        console.error('Email sending failed:', error);

        throw error;
    }
};

module.exports = {
    sendEmail,
};