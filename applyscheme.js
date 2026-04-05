const express = require("express");
const router = express.Router();
const multer = require("multer");
const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "postgres",
  password: "2005",
  port: 5432,
});

// multer setup
const upload = multer(); // no storage since just parsing fields

// APPLY FOR SCHEME
router.post("/applyscheme", upload.none(), async (req, res) => {
  try {
    const { user_id, scheme_id, village_id, details, status = "Pending" } = req.body;

    console.log("req.body →", req.body); // Debug: check what comes here

    if (!user_id || !scheme_id || !village_id || !details) {
      return res.status(400).json({ error: "user_id, scheme_id, village_id, and details are required" });
    }

    // Fetch user, scheme, village names (as before)
    const userQuery = await pool.query("SELECT name FROM users WHERE user_id = $1", [user_id]);
    const schemeQuery = await pool.query("SELECT name FROM schemes WHERE scheme_id = $1", [scheme_id]);
    const villageQuery = await pool.query("SELECT name FROM villages WHERE village_id = $1", [village_id]);

    if (userQuery.rows.length === 0) return res.status(404).json({ error: "User not found" });
    if (schemeQuery.rows.length === 0) return res.status(404).json({ error: "Scheme not found" });
    if (villageQuery.rows.length === 0) return res.status(404).json({ error: "Village not found" });

    const username = userQuery.rows[0].name;
    const scheme_name = schemeQuery.rows[0].name;
    const village_name = villageQuery.rows[0].name;

    const result = await pool.query(
      `INSERT INTO applications
        (user_id, username, scheme_id, scheme_name, village_id, village_name, status, details, documents)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'[]')
      RETURNING application_id`,
      [user_id, username, scheme_id, scheme_name, village_id, village_name, status, details]
    );

    res.json({ message: "Application submitted successfully", application_id: result.rows[0].application_id });
  } catch (err) {
    console.error("applyscheme ERROR →", err);
    res.status(500).json({ error: err.message });
  }
});



// GET USER'S APPLICATIONS
router.get("/myapplications/:user_id", async (req, res) => {
  try {
    const user_id = req.params.user_id;
    const result = await pool.query(
      "SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC",
      [user_id]
    );
    res.json({ data: result.rows });
  } catch (err) {
    console.error("myapplications ERROR →", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
