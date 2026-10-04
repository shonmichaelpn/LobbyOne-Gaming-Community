import User from "./user.model.js"
import bcrypt from "bcryptjs";

export const getCurrentUser = (req, res) => {
  try {
    res.status(200).json({
      user: {
        id: req.user._id,
        username: req.user.username,
        displayName: req.user.displayName,
        email: req.user.email,
        avatar: req.user.avatar,
        bio: req.user.bio,
        status: req.user.status,
      },  
    });
  } catch(error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { displayName, bio, customStatus } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: "User Not found",
      });
    }

    if (displayName !== undefined) {
      user.displayName = displayName;
    }

    if (bio !== undefined) {
      user.bio = bio;
    }

    if (customStatus !== undefined) {
      user.customStatus = customStatus;
    }

    await user.save();

    res.status(200).json({
      user: {
        id: req.user._id,
        username: req.user.username,
        displayName: req.user.displayName,
        email: req.user.email,
        avatar: req.user.avatar,
        bio: req.user.bio,
        status: req.user.status,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

export const getUserByUsername = async (req, res) => {
  try {
    const user = await User.findOne({
      username: req.params.username,
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.status(200).json({
      user: {
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar,
        bio: user.bio,
        status: user.status,
        customStatus: user.customStatus,
      },
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "New password must be different from the current password",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    await user.save();

    res.status(200).json({
      message: "Password changed successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// User Search //
export const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;

    if (!query) {
      return res.status(400).json({
        message: "Search query is required",
      });
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        {
          username: {
            $regex: query,
            $options: "i",
          },
        },
        {
          displayName: {
            $regex: query,
            $options: "i",
          },
        },
      ],
    })
      .select("_id username displayName avatar")
      .limit(20);

    res.status(200).json(users);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

/* ----------------
Theme Management 
---------------- */

export const updateTheme = async (req, res) => {
  try {
    const { theme } = req.body;

    const allowedThemes = [
      "neon-blue",
      "light",
      "dark",
      "neon-red",
    ];

    if (!allowedThemes.includes(theme)) {
      return res.status(400).json({
        message: "Invalid theme",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { theme },
      { returnDocument: "after" }
    );

    res.status(200).json({
      message: "Theme updated successfully",
      theme: user.theme,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};