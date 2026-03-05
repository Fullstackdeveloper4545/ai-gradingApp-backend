const User = require("../models/User");

const toPublicUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role || "user",
  emailVerified: user.emailVerified,
  isBanned: user.isBanned,
  profileImageUrl: user.profileImageUrl || "",
  createdAt: user.createdAt
});

const ensureValidTargetUser = async (id) => {
  const user = await User.findById(id);
  return user;
};

const getMyProfile = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, data: toPublicUser(req.user) });
  } catch (error) {
    return next(error);
  }
};

const updateMyProfile = async (req, res, next) => {
  try {
    const allowedFields = ["firstName", "lastName", "profileImageUrl"];
    allowedFields.forEach((field) => {
      if (typeof req.body[field] === "string") {
        req.user[field] = req.body[field].trim();
      }
    });

    await req.user.save();
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: toPublicUser(req.user)
    });
  } catch (error) {
    return next(error);
  }
};

const uploadProfileImage = async (req, res, next) => {
  try {
    const { profileImageUrl } = req.body;
    if (!profileImageUrl) {
      return res.status(400).json({ success: false, message: "profileImageUrl is required" });
    }

    req.user.profileImageUrl = String(profileImageUrl).trim();
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: "Profile image uploaded successfully",
      data: toPublicUser(req.user)
    });
  } catch (error) {
    return next(error);
  }
};

const listUsers = async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: users.map(toPublicUser) });
  } catch (error) {
    return next(error);
  }
};

const addUserByAdmin = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: "Email already exists" });
    }

    const user = await User.create({
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: String(email).toLowerCase().trim(),
      password: String(password),
      emailVerified: true,
      role: "user"
    });

    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const setUserBanStatus = async (req, res, next) => {
  try {
    const { banned } = req.body;
    if (typeof banned !== "boolean") {
      return res.status(400).json({ success: false, message: "banned must be boolean" });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: banned },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: banned ? "User banned" : "User unbanned",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const setUserVerifyStatus = async (req, res, next) => {
  try {
    const { verified } = req.body;
    if (typeof verified !== "boolean") {
      return res.status(400).json({ success: false, message: "verified must be boolean" });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { emailVerified: verified },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: verified ? "User verified" : "User verification removed",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await ensureValidTargetUser(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, data: toPublicUser(user) });
  } catch (error) {
    return next(error);
  }
};

const banUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: true },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User banned",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const unbanUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: false },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User unbanned",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const verifyUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { emailVerified: true },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User verified",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const unverifyUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { emailVerified: false },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User verification removed",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const deactivateUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBanned: true, emailVerified: false },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "User deactivated",
      data: toPublicUser(user)
    });
  } catch (error) {
    return next(error);
  }
};

const deleteUserByAdmin = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    return res.status(200).json({ success: true, message: "User removed successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  uploadProfileImage,
  listUsers,
  getUserById,
  addUserByAdmin,
  setUserBanStatus,
  setUserVerifyStatus,
  banUserByAdmin,
  unbanUserByAdmin,
  verifyUserByAdmin,
  unverifyUserByAdmin,
  deactivateUserByAdmin,
  deleteUserByAdmin
};
