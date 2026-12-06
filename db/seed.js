import db from "#db/client";

await db.connect();
try {
  await db.query("BEGIN");
  await seed();
  await db.query("COMMIT");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
console.log("🌱 Database seeded.");

async function seed() {
  const folderNames = ["Documents", "Pictures", "Music"];

  for (const folderName of folderNames) {
    const { rows } = await db.query(
      "INSERT INTO folders (name) VALUES ($1) RETURNING id",
      [folderName],
    );
    const folderId = rows[0].id;

    for (let number = 1; number <= 5; number++) {
      await db.query(
        "INSERT INTO files (name, size, folder_id) VALUES ($1, $2, $3)",
        [`${folderName} ${number}`, number * 100, folderId],
      );
    }
  }
}
