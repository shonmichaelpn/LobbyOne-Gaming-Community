import cron from "node-cron";

import Clan from "../modules/clan/clan.model.js";
import ClanMember from "../modules/clanMember/clanMember.model.js";

cron.schedule("0 0 * * *", async () => {
  try {
    const thirtyDaysAgo = new Date();

    thirtyDaysAgo.setDate(
      thirtyDaysAgo.getDate() - 30
    );

    const deletedClans = await Clan.find({
      isDeleted: true,
      deletedAt: {
        $lte: thirtyDaysAgo,
      },
    });

    for (const clan of deletedClans) {

      // Delete remaining clan members
      await ClanMember.deleteMany({
        clan: clan._id,
      });

      // Later when Clan Chat is created:
      // delete clan messages

      await clan.deleteOne();
    }

    console.log("Old deleted clans cleaned");

  } catch (error) {
    console.error(
      "Clan cleanup failed:",
      error.message
    );
  }
});