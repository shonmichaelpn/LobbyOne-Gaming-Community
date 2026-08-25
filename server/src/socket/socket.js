import { Server } from "socket.io";
import socketAuth from "./socket.auth.js";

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

    socket.on("disconnect", () => {
      console.log(
        `Socket disconnected: ${socket.user.username}`
      );
    });
  });

  return io;
};

export default initializeSocket;