import cron from "node-cron";

import ClanInvite from "../modules/clanInvite/clanInvite.model.js";

cron.schedule("0 0 * * *", async () => {
  try {
    await ClanInvite.updateMany(
      {
        status: "pending",
        expiresAt: {
          $lte: new Date(),
        },
      },
      {
        $set: {
          status: "expired",
        },
      }
    );

    console.log("Expired clan invites updated");

  } catch (error) {
    console.error(
      "Clan invite cleanup failed:",
      error.message
    );
  }
});