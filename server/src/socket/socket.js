import { Server } from "socket.io";
import socketAuth from "./socket.auth.js";
import User from "../modules/user/user.model.js";

import { isClanMember } from "../utils/clanHelpers.js";

import {
  sendClanMessage as sendClanMessageService,
} from "../services/clanMessage.service.js";

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    const userRoom = `user:${userId}`;

    socket.join(userRoom);
    socket.data.clanIds = new Set();

    void User.findByIdAndUpdate(userId, { status: "online" });

    console.log(
      `Socket connected: ${socket.user.username}`
    );

    socket.on("clan:join", async (clanId) => {
      try {
        console.log(
          `${socket.user.username} wants to join clan: ${clanId}`
        );

        const member = await isClanMember(
          clanId,
          socket.user._id
        );

        if (!member) {
          console.log(
            `${socket.user.username} is not a member of clan: ${clanId}`
          );

          return socket.emit("clan:error", {
            message:
              "You are not a member of this clan",
          });
        }

        socket.join(`clan:${clanId}`);
        socket.data.clanIds.add(clanId.toString());

        io.to(`clan:${clanId}`).emit("clan:member:presence", {
          userId,
          status: "online",
        });

        console.log(
          `${socket.user.username} joined clan:${clanId}`
        );

        socket.emit("clan:joined", {
          clanId,
        });
      } catch (error) {
        console.error("Clan join error:", error);

        socket.emit("clan:error", {
          message: "Unable to join clan",
        });
      }
    });

    socket.on("clan:message", async (data) => {
      try {
        const {
          clanId,
          content,
          replyTo,
          attachments,
          mentions,
        } = data;

        const clanMessage =
          await sendClanMessageService({
            clanId,
            senderId: socket.user._id,
            content,
            replyTo,
            attachments,
            mentions,
          });

        io.to(`clan:${clanId}`).emit(
          "clan:message",
          clanMessage
        );
      } catch (error) {
        console.error(
          "Clan message error:",
          error
        );

        socket.emit("clan:error", {
          message:
            error.message ||
            "Unable to send message",
        });
      }
    });

    socket.on("disconnect", async () => {
      const remainingConnections = io.sockets.adapter.rooms.get(userRoom)?.size ?? 0;

      if (remainingConnections === 0) {
        await User.findByIdAndUpdate(userId, { status: "offline" });

        for (const clanId of socket.data.clanIds) {
          io.to(`clan:${clanId}`).emit("clan:member:presence", {
            userId,
            status: "offline",
          });
        }
      }

      console.log(
        `Socket disconnected: ${socket.user.username}`
      );
    });
  });

  return io;
};

export default initializeSocket;
