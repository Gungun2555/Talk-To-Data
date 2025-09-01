// // server/services/nltosql.js
// import OpenAI from "openai";
// import { getSchemaDescription } from "./getSchema.js";
// import dotenv from "dotenv";
// import path from "path";
// import { fileURLToPath } from "url";

// const __dirname = path.dirname(fileURLToPath(import.meta.url));
// dotenv.config({ path: path.join(__dirname, "../.env") });

// const client = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY, // set in .env
// });

// export async function nlToSql(question) {
//   try {
//     const schema = await getSchemaDescription();

//     if (!schema || schema.length < 10) {
//       return { sql: null, from: "openai", error: "Schema not available" };
//     }

//     const prompt = `
// You are an expert SQL developer.
// Generate only a SQL query (Postgres dialect) based on this schema:

// ${schema}

// Question: "${question}"

// Rules:
// - Always include a numeric value with LIMIT (e.g., LIMIT 10).
// - Output ONLY the SQL query, no explanation, no markdown.
// `;

//     const response = await client.chat.completions.create({
//       model: "gpt-4o-mini", // or "gpt-4.1-mini" if you want
//       messages: [{ role: "user", content: prompt }],
//       temperature: 0,
//       max_tokens: 256,
//     });

//     const sql = response.choices[0]?.message?.content?.trim();

//     if (!sql) {
//       return { sql: null, from: "openai", error: "No SQL generated" };
//     }

//     let cleanedSql = sql
//       .replace(/```/g, "") // remove markdown fences
//       .replace(/\s+/g, " ") // collapse whitespace
//       .trim();

//     // ✅ keep the model's LIMIT, only ensure it's valid
//     if (!/LIMIT\s+\d+/i.test(cleanedSql)) {
//       cleanedSql = cleanedSql.replace(/;$/, " LIMIT 10;");
//     }

//     // remove extra semicolons and ensure exactly one
//     cleanedSql = cleanedSql.replace(/;+$/, "");
//     cleanedSql = cleanedSql + ";";

//     return { sql: cleanedSql, from: "openai", error: null };
//   } catch (err) {
//     return { sql: null, from: "openai", error: err.message };
//   }
// }

// server/services/nltosql.js
import OpenAI from "openai";
import { getSchemaDescription } from "./getSchema.js";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // set in .env
});

export async function nlToSql(question) {
  try {
    const schema = await getSchemaDescription();

    if (!schema || schema.length < 10) {
      return { sql: null, from: "openai", error: "Schema not available" };
    }

    const prompt = `
You are an expert SQL developer.
Generate only a SQL query (Postgres dialect) based on this schema:

${schema}

Question: "${question}"

Rules:
- Output ONLY the SQL query, no explanation, no markdown.
- Do NOT add LIMIT unless explicitly asked in the question (e.g., "limit 5", "top 10").
`;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_tokens: 256,
    });

    const sql = response.choices[0]?.message?.content?.trim();

    if (!sql) {
      return { sql: null, from: "openai", error: "No SQL generated" };
    }

    console.log("🔹 Raw SQL from OpenAI:", sql);

    let cleanedSql = sql
      .replace(/```/g, "") // remove markdown fences
      .replace(/\s+/g, " ") // collapse whitespace
      .trim();

    // 🚫 Remove LIMIT unless user explicitly asked in the question
    if (!/limit\s*\d+/i.test(question) && !/top\s*\d+/i.test(question)) {
      cleanedSql = cleanedSql.replace(/\s+LIMIT\s+\d+/gi, "");
    }

    // Ensure exactly one semicolon at the end
    cleanedSql = cleanedSql.replace(/;+$/, "");
    cleanedSql = cleanedSql + ";";

    console.log("✅ Cleaned SQL sent to DB:", cleanedSql);

    return { sql: cleanedSql, from: "openai", error: null };
  } catch (err) {
    console.error("❌ nlToSql Error:", err.message);
    return { sql: null, from: "openai", error: err.message };
  }
}
