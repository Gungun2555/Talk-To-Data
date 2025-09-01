// server/routes/query.js
import express from "express";
import pool from "../db.js"; // ✅ reuse the shared pool
import { nlToSql } from "../services/nlToSql.js";

const router = express.Router();

router.post("/query", async (req, res) => {
  try {
    const { prompt } = req.body;
    console.log("📩 Prompt received:", prompt);

    // Generate SQL from NL prompt
    const { sql, from, error: sqlError } = await nlToSql(prompt);

    if (!sql) {
      return res.status(500).json({ error: sqlError || "No SQL generated" });
    }

    let result;
    try {
      result = await pool.query(sql + " LIMIT 100");
    } catch (err) {
      console.error("⚠️ SQL execution error:", err.message);
      return res.status(500).json({ error: "Invalid SQL generated", sql });
    }

    res.json({
      answer: `Fetched ${result.rowCount} row(s). (via ${from})`,
      sql,
      rows: result.rows,
      error: sqlError,
    });
  } catch (error) {
    console.error("❌ Query error:", error.message);
    res.status(500).json({ error: "Failed to process query" });
  }
});

export default router;
