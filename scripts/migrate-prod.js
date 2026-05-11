/**
 * Script de migration interactif pour le déploiement en production
 * Usage: node scripts/migrate-prod.js
 *
 * Le script demande confirmation avant chaque action.
 *
 * IMPORTANT :
 * 1. Faire un backup de la base AVANT de lancer ce script
 * 2. Déployer backend + frontend EN MÊME TEMPS après le script
 */

const { MongoClient } = require("mongodb");
const moment = require("moment");
const readline = require("readline");

// ── Configuration ──
const DB_URL = process.env.MONGO_URL || "mongodb+srv://Cooptalite:Cooptalite2023@cooptalite.xi4yjp1.mongodb.net/?maxpoolsize=1000&connectTimeoutMS=60000";
const DB_NAME = "test";
const AUTO_YES = process.argv.includes("--yes");

const rl = !AUTO_YES
  ? readline.createInterface({ input: process.stdin, output: process.stdout })
  : null;

const ask = (question) => {
  if (AUTO_YES) {
    console.log(`\n✓ ${question} → oui (--yes)`);
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    rl.question(`\n❓ ${question} (o/n) : `, (answer) => {
      resolve(answer.trim().toLowerCase() === "o" || answer.trim().toLowerCase() === "y");
    });
  });
};

const logSection = (title) => {
  console.log("");
  console.log("═".repeat(60));
  console.log(`  ${title}`);
  console.log("═".repeat(60));
};

const report = {
  bdc_deleted: 0,
  bdc_enddate_fixed: 0,
  roles_updated: 0,
  users_roles_updated: 0,
  cra_parlists_fixed: 0,
};

async function main() {
  const client = new MongoClient(DB_URL);
  await client.connect();
  const db = client.db(DB_NAME);

  console.log("🚀 Migration Cooptalite - Déploiement Production (Mode Interactif)");
  console.log(`📅 Date: ${new Date().toISOString()}`);
  console.log(`🔗 DB: ${DB_URL.replace(/\/\/.*@/, "//***@")}`);

  // ══════════════════════════════════════════════════════════════
  // 1. NETTOYAGE BDC
  // ══════════════════════════════════════════════════════════════
  logSection("1. Nettoyage BDC — Données corrompues");

  // 1a. BDC avec numBC invalide
  const badNumBC = await db.collection("bcs").find({
    $or: [{ numBC: "None" }, { numBC: null }, { numBC: "" }],
  }).toArray();

  if (badNumBC.length > 0) {
    console.log(`\n⚠ ${badNumBC.length} BDC avec numBC invalide (None/null/"") :`);
    badNumBC.forEach((bc) => {
      console.log(`  → id: ${bc._id} | numBC: "${bc.numBC}" | consultant: ${bc.consultant}`);
    });

    if (await ask(`Supprimer ces ${badNumBC.length} BDC ?`)) {
      const res = await db.collection("bcs").deleteMany({
        _id: { $in: badNumBC.map((bc) => bc._id) },
      });
      report.bdc_deleted += res.deletedCount;
      console.log(`  ✓ Supprimés: ${res.deletedCount}`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Aucun BDC avec numBC invalide");
  }

  // 1b. BDC avec startdate = "Invalid date"
  const badStartDate = await db.collection("bcs").find({
    startdate: "Invalid date",
  }).toArray();

  if (badStartDate.length > 0) {
    console.log(`\n⚠ ${badStartDate.length} BDC avec startdate "Invalid date" :`);
    badStartDate.forEach((bc) => {
      console.log(`  → id: ${bc._id} | numBC: ${bc.numBC} | consultant: ${bc.consultant}`);
    });

    if (await ask(`Supprimer ces ${badStartDate.length} BDC ?`)) {
      const res = await db.collection("bcs").deleteMany({ startdate: "Invalid date" });
      report.bdc_deleted += res.deletedCount;
      console.log(`  ✓ Supprimés: ${res.deletedCount}`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Aucun BDC avec startdate Invalid date");
  }

  // 1c. BDC avec enddate = "Invalid date"
  const badEndDate = await db.collection("bcs").find({
    enddate: "Invalid date",
  }).toArray();

  if (badEndDate.length > 0) {
    console.log(`\n⚠ ${badEndDate.length} BDC avec enddate "Invalid date" :`);
    badEndDate.forEach((bc) => {
      console.log(`  → id: ${bc._id} | numBC: ${bc.numBC} | start: ${bc.startdate}`);
    });

    if (await ask(`Supprimer ces ${badEndDate.length} BDC ? (ce sont des BDC buggés)`)) {
      const res = await db.collection("bcs").deleteMany({ enddate: "Invalid date" });
      report.bdc_deleted += res.deletedCount;
      console.log(`  ✓ Supprimés: ${res.deletedCount}`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Aucun BDC avec enddate Invalid date");
  }

  // 1d. Vérification des formats de dates
  const allBcs = await db.collection("bcs").find({}).toArray();
  let datesIssues = 0;
  allBcs.forEach((bc) => {
    if (bc.startdate && bc.startdate !== "NA" && bc.startdate !== "Invalid date") {
      const m = moment(bc.startdate, ["DD-MM-YYYY", "YYYY-MM-DD", "DD/MM/YYYY"], true);
      if (!m.isValid()) datesIssues++;
    }
    if (bc.enddate && bc.enddate !== "NA" && bc.enddate !== "Invalid date") {
      const m = moment(bc.enddate, ["DD-MM-YYYY", "YYYY-MM-DD", "DD/MM/YYYY"], true);
      if (!m.isValid()) datesIssues++;
    }
  });
  console.log(`\nℹ BDC avec dates au format non reconnu: ${datesIssues}`);

  // ══════════════════════════════════════════════════════════════
  // 2. LABELS DE RÔLES
  // ══════════════════════════════════════════════════════════════
  logSection("2. Mise à jour des labels de rôles (parroles)");

  const roleUpdates = [
    { old: "admin", new: "Administrateur" },
    { old: "Amin CV techque", new: "Admin CV technique" },
    { old: "member", new: "Membre" },
    { old: "member-1", new: "Membre (v1)" },
    { old: "member CDI", new: "Membre CDI" },
    { old: "Membre Freelance New", new: "Membre Freelance" },
    { old: "candidatMember", new: "Candidat membre" },
    { old: "candidatMemberV2", new: "Candidat membre (v2)" },
    { old: "candidatAdmin", new: "Candidat administrateur" },
    { old: "companyAdmin", new: "Administrateur entreprise" },
    { old: "companySupplier", new: "Fournisseur" },
    { old: "companyMember", new: "Membre entreprise" },
    { old: "companyPartner", new: "Partenaire" },
    { old: "companyCandidat", new: "Candidat entreprise" },
    { old: "guest", new: "Invité" },
  ];

  const rolesToUpdate = [];
  for (const u of roleUpdates) {
    const existing = await db.collection("parroles").findOne({ roleNameLabel: u.old });
    if (existing) {
      rolesToUpdate.push(u);
      console.log(`  "${u.old}" → "${u.new}"`);
    }
  }

  if (rolesToUpdate.length > 0) {
    if (await ask(`Mettre à jour ${rolesToUpdate.length} labels de rôles ?`)) {
      for (const u of rolesToUpdate) {
        await db.collection("parroles").updateMany(
          { roleNameLabel: u.old },
          { $set: { roleNameLabel: u.new } }
        );
        report.roles_updated++;
      }
      console.log(`  ✓ ${rolesToUpdate.length} rôles mis à jour`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Tous les labels sont déjà à jour");
  }

  // ══════════════════════════════════════════════════════════════
  // 3. LABELS USERS
  // ══════════════════════════════════════════════════════════════
  logSection("3. Mise à jour des roleLabel des utilisateurs");

  const usersToUpdate = [];
  for (const u of roleUpdates) {
    const count = await db.collection("users").countDocuments({ "profileData.roleLabel": u.old });
    if (count > 0) {
      usersToUpdate.push({ ...u, count });
      console.log(`  "${u.old}" → "${u.new}" (${count} users)`);
    }
  }

  if (usersToUpdate.length > 0) {
    const totalUsers = usersToUpdate.reduce((sum, u) => sum + u.count, 0);
    if (await ask(`Mettre à jour ${totalUsers} users ?`)) {
      for (const u of usersToUpdate) {
        await db.collection("users").updateMany(
          { "profileData.roleLabel": u.old },
          { $set: { "profileData.roleLabel": u.new } }
        );
        report.users_roles_updated += u.count;
      }
      console.log(`  ✓ ${totalUsers} users mis à jour`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Tous les roleLabel sont déjà à jour");
  }

  // ══════════════════════════════════════════════════════════════
  // 4. CATÉGORIES CRA
  // ══════════════════════════════════════════════════════════════
  logSection("4. Vérification des catégories CRA (parlists)");

  const craParlistFixes = [
    { parcode: "CRAACTconf1", parvalue: "conges", newLabel: "Congés" },
    { parcode: "CRAACTconf1", parvalue: "Mission ", newLabel: "Mission" },
    { parcode: "CRAACTAHMED", parvalue: "vacances", newLabel: "Vacances" },
  ];

  const parlistsToFix = [];
  for (const fix of craParlistFixes) {
    const existing = await db.collection("parlists").findOne({
      parcode: fix.parcode,
      parvalue: fix.parvalue,
      parvaluelabel: { $ne: fix.newLabel },
    });
    if (existing) {
      parlistsToFix.push(fix);
      console.log(`  ${fix.parcode}/${fix.parvalue}: "${existing.parvaluelabel}" → "${fix.newLabel}"`);
    }
  }

  if (parlistsToFix.length > 0) {
    if (await ask(`Corriger ${parlistsToFix.length} labels CRA ?`)) {
      for (const fix of parlistsToFix) {
        await db.collection("parlists").updateMany(
          { parcode: fix.parcode, parvalue: fix.parvalue },
          { $set: { parvaluelabel: fix.newLabel } }
        );
        report.cra_parlists_fixed++;
      }
      console.log(`  ✓ ${parlistsToFix.length} labels corrigés`);
    } else {
      console.log("  ⊘ Ignoré");
    }
  } else {
    console.log("✓ Tous les labels CRA sont à jour");
  }

  // ══════════════════════════════════════════════════════════════
  // 5. VÉRIFICATION DE COHÉRENCE
  // ══════════════════════════════════════════════════════════════
  logSection("5. Vérification de cohérence");

  const usersWithBcStep = await db.collection("users").find({
    onboardingSteps: "BonCommande",
    "profileData.role": "member",
  }).toArray();

  let orphanBcSteps = 0;
  for (const user of usersWithBcStep) {
    const activeBc = await db.collection("bcs").findOne({
      consultant: user._id,
      status: { $ne: "Archived" },
    });
    if (!activeBc) orphanBcSteps++;
  }
  console.log(`ℹ Users avec step "BonCommande" validé mais sans BDC actif: ${orphanBcSteps}`);
  console.log(`  → Afficheront 75% au lieu de 100% (comportement attendu)`);

  const distinctRoles = await db.collection("users").distinct("profileData.role");
  console.log(`ℹ Rôles distincts: ${distinctRoles.join(", ")}`);

  const collections = ["users", "bcs", "cras", "companies", "invoices", "parlists", "parroles"];
  console.log("\nℹ Compteurs collections:");
  for (const col of collections) {
    const count = await db.collection(col).countDocuments();
    console.log(`  ${col}: ${count}`);
  }

  // ══════════════════════════════════════════════════════════════
  // RAPPORT FINAL
  // ══════════════════════════════════════════════════════════════
  logSection("RAPPORT FINAL");

  console.log(`  BDC supprimés: ${report.bdc_deleted}`);
  console.log(`  Rôles parroles mis à jour: ${report.roles_updated}`);
  console.log(`  Users roleLabel mis à jour: ${report.users_roles_updated}`);
  console.log(`  Labels CRA corrigés: ${report.cra_parlists_fixed}`);

  const totalChanges = report.bdc_deleted + report.roles_updated + report.users_roles_updated + report.cra_parlists_fixed;
  if (totalChanges === 0) {
    console.log("\n  ℹ Aucune modification effectuée.");
  } else {
    console.log(`\n  ✅ ${totalChanges} modifications effectuées.`);
    console.log("  → Déployer backend + frontend maintenant");
  }

  if (rl) rl.close();
  await client.close();
}

main().catch((err) => {
  console.error("❌ Erreur fatale:", err.message);
  rl.close();
  process.exit(1);
});
