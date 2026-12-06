import express from "express";
import db from "#db/client";

const app = express();

app.use(express.json());

app.param("id", (req, res, next, id) => {
  const folderId = Number(id);
  if (!/^-?\d+$/.test(id) || folderId < -2147483648 || folderId > 2147483647) {
    return res.status(404).json({ message: "Folder not found" });
  }
  next();
});

app.get("/files", async (req, res) => {
  const { rows: files } = await db.query(`
    SELECT files.*, folders.name AS folder_name
    FROM files
    JOIN folders ON files.folder_id = folders.id
  `);
  res.json(files);
});

app.get("/folders", async (req, res) => {
  const { rows: folders } = await db.query("SELECT * FROM folders");
  res.json(folders);
});

app.get("/folders/:id", async (req, res) => {
  const sql = `
    SELECT folders.*, COALESCE((
      SELECT json_agg(files)
      FROM files
      WHERE files.folder_id = folders.id
    ), '[]') AS files
    FROM folders
    WHERE folders.id = $1
  `;
  const { rows } = await db.query(sql, [req.params.id]);
  const folder = rows[0];

  if (!folder) {
    return res.status(404).json({ message: "Folder not found" });
  }
  res.json(folder);
});

app.post("/folders/:id/files", async (req, res) => {
  const { name, size } = req.body ?? {};
  if (name == null || size == null) {
    return res.status(400).json({ message: "Name and size are required" });
  }

  const sql = `
    INSERT INTO files (name, size, folder_id)
    SELECT $1, $2, id FROM folders WHERE id = $3
    FOR KEY SHARE
    RETURNING *
  `;
  const { rows } = await db.query(sql, [name, size, req.params.id]);
  const file = rows[0];

  if (!file) {
    return res.status(404).json({ message: "Folder not found" });
  }
  res.status(201).json(file);
});

app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: "Invalid request" });
  }
  res.status(500).json({ message: "Internal server error" });
});

export default app;
