import dotenv from "dotenv";
dotenv.config();

import http from "http";

import app from "./app.js";

import connectDB from "./config/db.js";

import "./jobs/deleteOldServers.js";
import "./jobs/deleteOldClans.js"
import "./jobs/deleteExpiredClanInvites.js";

connectDB();

const server = http.createServer(app);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});