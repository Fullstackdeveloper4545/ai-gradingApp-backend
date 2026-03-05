const crypto = require("crypto");

const User = require("../models/User");
const { sendEmail } = require("../utils/email");
const { buildAccessToken } = require("../utils/token");

const buildHash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("hex");
const randomOtp = () => `${Math.floor(100000 + Math.random() * 900000)}`;

const resolveBackendBaseUrl = (req) => {
  const configuredBaseUrl = process.env.BACKEND_BASE_URL;
  const hostHeader = req?.headers?.host;

  if (configuredBaseUrl && !configuredBaseUrl.includes("localhost")) {
    return configuredBaseUrl;
  }

  if (hostHeader) {
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    return `${protocol}://${hostHeader}`;
  }

  return configuredBaseUrl || "http://localhost:5000";
};
const frontendHomeUrl = () => process.env.FRONTEND_HOME_URL || "aigrading://home";
const isDevMode = () => process.env.NODE_ENV !== "production";

const sanitizeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  emailVerified: user.emailVerified,
  role: user.role || "user",
  isBanned: user.isBanned,
  profileImageUrl: user.profileImageUrl || ""
});

const register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, confirmPassword } = req.body;

    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "Email already registered" });
    }

    const verificationToken = randomToken();
    const verificationTokenHash = buildHash(verificationToken);

    const user = await User.create({
      firstName,
      lastName,
      email: email.toLowerCase(),
      password,
      role: "user",
      emailVerificationTokenHash: verificationTokenHash,
      emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });

    const verifyUrl = `${resolveBackendBaseUrl(req)}/api/auth/verify-email?email=${encodeURIComponent(
      user.email
    )}&token=${verificationToken}`;

    const mailResult = await sendEmail({
      to: user.email,
      subject: "Verify your email",
      text: `Click to verify email: ${verifyUrl}`,
      html: `<p>Click below to verify your email:</p><p><a href="${verifyUrl}">Verify Email</a></p>`
    });

    return res.status(201).json({
      success: true,
      message: mailResult.sent
        ? "Registration successful. Verification email sent."
        : "Registration successful. Email sending failed, use dev verification link.",
      data: sanitizeUser(user),
      devVerificationUrl: isDevMode() && !mailResult.sent ? verifyUrl : undefined,
      emailDispatchError: !mailResult.sent ? mailResult.reason : undefined
    });
  } catch (error) {
    return next(error);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { email, token } = req.query;
    if (!email || !token) {
      return res.status(400).json({ success: false, message: "Invalid verification link" });
    }

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const tokenHash = buildHash(String(token));
    const isExpired = !user.emailVerificationExpiresAt || user.emailVerificationExpiresAt < new Date();

    if (tokenHash !== user.emailVerificationTokenHash || isExpired) {
      return res.status(400).json({ success: false, message: "Verification link expired or invalid" });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();

    const jwtToken = buildAccessToken({ id: user._id, email: user.email, role: "user" });
    return res.redirect(
      `${frontendHomeUrl()}?verified=true&token=${jwtToken}&name=${encodeURIComponent(
        user.firstName
      )}`
    );
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }
    if (user.isBanned) {
      return res.status(403).json({ success: false, message: "User account is banned" });
    }

    const token = buildAccessToken({ id: user._id, email: user.email, role: user.role || "user" });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      data: sanitizeUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const adminLogin = async (req, res) => {
  const { adminId, password } = req.body;
  const expectedAdminId = process.env.ADMIN_ID || "graderadmin@gmail.com";
  const expectedPassword = process.env.ADMIN_PASSWORD || "admin@123";

  if (adminId !== expectedAdminId || password !== expectedPassword) {
    return res.status(401).json({ success: false, message: "Invalid admin credentials" });
  }

  const token = buildAccessToken({ id: "admin", email: expectedAdminId, role: "admin" });

  return res.status(200).json({
    success: true,
    message: "Admin login successful",
    token,
    data: { role: "admin", adminId: expectedAdminId }
  });
};

const requestMagicLink = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const token = randomToken();
    user.magicLoginTokenHash = buildHash(token);
    user.magicLoginExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const magicUrl = `${resolveBackendBaseUrl(req)}/api/auth/magic-link/verify?email=${encodeURIComponent(
      user.email
    )}&token=${token}`;

    const mailResult = await sendEmail({
      to: user.email,
      subject: "Verify email to login",
      text: `Click to login: ${magicUrl}`,
      html: `<p>Click the button below to continue login:</p><p><a href="${magicUrl}">Verify Email</a></p>`
    });

    return res.status(200).json({
      success: true,
      message: mailResult.sent
        ? "Magic link sent to your email"
        : "Magic link email failed, use dev magic link url.",
      devMagicLinkUrl: isDevMode() && !mailResult.sent ? magicUrl : undefined,
      emailDispatchError: !mailResult.sent ? mailResult.reason : undefined
    });
  } catch (error) {
    return next(error);
  }
};

const verifyMagicLink = async (req, res, next) => {
  try {
    const { email, token } = req.query;
    if (!email || !token) {
      return res.status(400).json({ success: false, message: "Invalid magic link" });
    }

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const tokenHash = buildHash(String(token));
    const isExpired = !user.magicLoginExpiresAt || user.magicLoginExpiresAt < new Date();

    if (tokenHash !== user.magicLoginTokenHash || isExpired) {
      return res.status(400).json({ success: false, message: "Magic link expired or invalid" });
    }

    user.magicLoginTokenHash = undefined;
    user.magicLoginExpiresAt = undefined;
    if (!user.emailVerified) {
      user.emailVerified = true;
    }
    await user.save();

    const jwtToken = buildAccessToken({ id: user._id, email: user.email, role: "user" });
    return res.redirect(
      `${frontendHomeUrl()}?token=${jwtToken}&mode=magic&name=${encodeURIComponent(
        user.firstName
      )}`
    );
  } catch (error) {
    return next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const otp = randomOtp();
    user.resetOtpHash = buildHash(otp);
    user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const mailResult = await sendEmail({
      to: user.email,
      subject: "Password reset OTP",
      text: `Your OTP is ${otp}. It will expire in 10 minutes.`,
      html: `<p>Your OTP is <b>${otp}</b>. It will expire in 10 minutes.</p>`
    });

    return res.status(200).json({
      success: true,
      message: mailResult.sent ? "OTP sent on registered email" : "OTP email failed, use dev OTP.",
      devOtp: isDevMode() && !mailResult.sent ? otp : undefined,
      emailDispatchError: !mailResult.sent ? mailResult.reason : undefined
    });
  } catch (error) {
    return next(error);
  }
};

const verifyForgotPasswordOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const otpHash = buildHash(String(otp));
    const isExpired = !user.resetOtpExpiresAt || user.resetOtpExpiresAt < new Date();
    if (otpHash !== user.resetOtpHash || isExpired) {
      return res.status(400).json({ success: false, message: "OTP invalid or expired" });
    }

    const resetToken = randomToken();
    user.resetOtpHash = undefined;
    user.resetOtpExpiresAt = undefined;
    user.resetSessionTokenHash = buildHash(resetToken);
    user.resetSessionExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "OTP verified",
      resetToken
    });
  } catch (error) {
    return next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { email, resetToken, password, confirmPassword } = req.body;
    if (!email || !resetToken || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: "Passwords do not match" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const tokenHash = buildHash(String(resetToken));
    const isExpired = !user.resetSessionExpiresAt || user.resetSessionExpiresAt < new Date();
    if (tokenHash !== user.resetSessionTokenHash || isExpired) {
      return res.status(400).json({ success: false, message: "Reset session invalid or expired" });
    }

    user.password = password;
    user.resetSessionTokenHash = undefined;
    user.resetSessionExpiresAt = undefined;
    await user.save();

    return res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  verifyEmail,
  login,
  adminLogin,
  requestMagicLink,
  verifyMagicLink,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword
};
