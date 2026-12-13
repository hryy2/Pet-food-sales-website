const nodemailer = require("nodemailer");

let transporter;
const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST || "smtp.gmail.com",
      port: Number(process.env.MAIL_PORT) || 465,
      secure: true,
      auth: {
        user: process.env.MAIL_ID,
        pass: process.env.MAIL_PASSWORD,
      },
    });
  }
  return transporter;
};

// Sends an email in the background. Failures are logged, never thrown,
// so a mail outage cannot change the API response (or leak account existence).
const sendEmail = (data) =>
  getTransporter()
    .sendMail({
      from: `"Lovepet" <${process.env.MAIL_ID}>`,
      to: data.to,
      subject: data.subject,
      text: data.text,
      html: data.htm,
    })
    .catch((err) => console.error("Failed to send email:", err.message));

module.exports = sendEmail;
