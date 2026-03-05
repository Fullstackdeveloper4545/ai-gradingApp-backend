const nodemailer = require("nodemailer");

const parseBoolean = (value, fallbackValue) => {
  if (value === undefined) {
    return fallbackValue;
  }
  return String(value).toLowerCase() === "true";
};

const createTransporter = () => {
  if (!process.env.MAIL_SERVER) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.MAIL_SERVER,
    port: Number(process.env.MAIL_PORT || 587),
    secure: parseBoolean(process.env.MAIL_SSL_TLS, false),
    requireTLS: parseBoolean(process.env.MAIL_STARTTLS, true),
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    auth: process.env.MAIL_USERNAME
      ? {
          user: process.env.MAIL_USERNAME,
          pass: process.env.MAIL_PASSWORD
        }
      : undefined,
    tls: {
      rejectUnauthorized: parseBoolean(process.env.MAIL_VALIDATE_CERTS, true)
    }
  });
};

const createGmailFallbackTransporter = () => {
  if (process.env.MAIL_SERVER !== "smtp.gmail.com") {
    return null;
  }

  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    requireTLS: false,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    auth: process.env.MAIL_USERNAME
      ? {
          user: process.env.MAIL_USERNAME,
          pass: process.env.MAIL_PASSWORD
        }
      : undefined,
    tls: {
      rejectUnauthorized: parseBoolean(process.env.MAIL_VALIDATE_CERTS, true)
    }
  });
};

const sendEmail = async ({ to, subject, html, text }) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log("MAIL_SERVER missing. Email skipped.");
    return { sent: false, reason: "MAIL_SERVER missing" };
  }

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM || "no-reply@example.com",
      to,
      subject,
      text,
      html
    });
    return { sent: true };
  } catch (error) {
    const isSocketClose = String(error.message || "").toLowerCase().includes("socket close");
    const fallbackTransporter = createGmailFallbackTransporter();
    if (isSocketClose && fallbackTransporter) {
      try {
        await fallbackTransporter.sendMail({
          from: process.env.MAIL_FROM || "no-reply@example.com",
          to,
          subject,
          text,
          html
        });
        return { sent: true };
      } catch (fallbackError) {
        error = fallbackError;
      }
    }

    const strictMode = String(process.env.MAIL_STRICT || "false").toLowerCase() === "true";
    console.error("Email send failed:", error.message);
    if (strictMode) {
      throw error;
    }
    return { sent: false, reason: error.message };
  }
};

module.exports = {
  sendEmail
};
