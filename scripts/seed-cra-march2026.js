/**
 * Seed script: Create 10 CRA documents for March 2026
 * Usage: node scripts/seed-cra-march2026.js
 */
const { MongoClient } = require("mongodb");

const DB_URL =
  "mongodb+srv://Cooptalite:Cooptalite2023@cooptalite.xi4yjp1.mongodb.net/?maxpoolsize=1000&connectTimeoutMS=60000";
const DB_NAME = "test"; // default Mongoose DB name when not specified in URI

// Generate working day activities for March 2026 (Mon-Fri only)
function generateActivities() {
  const activities = [];
  let id = 1;
  const year = 2026;
  const month = 2; // March (0-indexed)

  for (let day = 1; day <= 31; day++) {
    const date = new Date(year, month, day);
    if (date.getMonth() !== month) break; // past end of month

    const dow = date.getDay();
    if (dow === 0 || dow === 6) continue; // skip weekends

    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    activities.push({
      title: "Mission",
      start: dateStr,
      end: dateStr,
      allDay: true,
      extendedProps: {
        categorie: "travail",
        activity: "Mission",
        nb: "1",
        desc: "",
      },
      id: id++,
      display: "block",
    });
  }

  return activities;
}

async function main() {
  const client = new MongoClient(DB_URL);

  try {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db(DB_NAME);

    // Find 10 random users with role 'member'
    const users = await db
      .collection("users")
      .find({ role: "member" })
      .limit(10)
      .toArray();

    if (users.length === 0) {
      console.log("No users with role 'member' found. Trying without filter...");
      const allUsers = await db.collection("users").find({}).limit(10).toArray();
      users.push(...allUsers);
    }

    console.log(`Found ${users.length} users`);

    const activities = generateActivities();
    console.log(`Generated ${activities.length} working day activities for March 2026`);

    let created = 0;
    let skipped = 0;

    for (const user of users) {
      const existing = await db
        .collection("cras")
        .findOne({ userId: user._id, date: "2026-03" });

      if (existing) {
        console.log(`  SKIP: CRA already exists for ${user.profileData?.header?.username ?? user._id} (2026-03)`);
        skipped++;
        continue;
      }

      const cra = {
        status: "validated",
        description: "",
        requested: false,
        userId: user._id,
        date: "2026-03",
        listOfActivity: activities,
        usedamount: "0",
        usedperday: "0",
        addreservesupp: "0",
        signature: "",
        clientSignature: "",
        ipAddressClient: "",
        clientSignatureData: "",
        clientStatus: "",
        descriptionCRA: "",
        craFileUrl: "",
        totalTickets: "0",
        invoice: null,
        numberOfRelance: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      await db.collection("cras").insertOne(cra);
      console.log(`  OK: CRA created for ${user.profileData?.header?.username ?? user._id} (2026-03) - ${activities.length} days`);
      created++;
    }

    console.log(`\nDone: ${created} created, ${skipped} skipped`);
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    await client.close();
    console.log("Disconnected");
  }
}

main();
