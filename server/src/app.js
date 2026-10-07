import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import errorHandler from "./middleware/errorHandler.js";

import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/user/user.routes.js";
import friendRoutes from "./modules/friend/friend.routes.js";
import serverRoutes from "./modules/server/server.routes.js";
import channelRoutes from "./modules/channel/channel.routes.js";
import clanRoutes from "./modules/clan/clan.routes.js";
import clanInviteRoutes from "./modules/clanInvite/clanInvite.routes.js";
import clanMessageRoutes from "./modules/clanMessage/clanMessage.routes.js";
import channelMessageRoutes from "./modules/channelMessage/channelMessage.routes.js";
import directMessageRoutes from "./modules/directMessage/directMessage.routes.js";

const app = express();


app.use((req, res, next) => {
  console.log(
    "REQUEST:",
    req.method,
    req.path,
    "ORIGIN:",
    req.headers.origin
  );

  next();
});

app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.originalUrl);
  console.log("ORIGIN:", req.headers.origin);
  next();
});


app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/servers", serverRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/clans", clanRoutes);
app.use("/api/clan-invites", clanInviteRoutes);
app.use("/api/clan-messages", clanMessageRoutes);
app.use("/api/channel-messages", channelMessageRoutes);
app.use("/api/direct-messages", directMessageRoutes);

app.get("/", (req, res) => {
    res.send("Gaming Community API");
});

app.use(errorHandler);

export default app;