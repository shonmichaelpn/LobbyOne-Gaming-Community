import jwt from "jsonwebtoken";
import User from "../modules/user/user.model.js";

const socketAuth = async (socket, next) => {
  try {
    const cookies = socket.handshake.headers.cookie;

    if (!cookies) {
      return next(new Error("Not authorized"));
    }

    const tokenCookie = cookies
      .split(";")
      .find((cookie) => cookie.trim().startsWith("token="));

    if (!tokenCookie) {
      return next(new Error("Not authorized"));
    }

    const token = tokenCookie.split("=")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.id)
      .select("-password");

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.user = user;

    next();

  } catch (error) {
    next(new Error("Invalid token"));
  }
};

export default socketAuth;