import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./modules/auth/auth.routes.js";
import userRoutes from "./modules/user/user.routes.js";
import friendRoutes from "./modules/friend/friend.routes.js";
import serverRoutes from "./modules/server/server.routes.js";
import channelRoutes from "./modules/channel/channel.routes.js";
import clanRoutes from "./modules/clan/clan.routes.js";
import clanInviteRoutes from "./modules/clanInvite/clanInvite.routes.js";

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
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

app.get("/", (req, res) => {
    res.send("Gaming Community API");
});

export default app;