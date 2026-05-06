// controllers/dbManagement.controller.js

import { sequelize } from "../config/config.js";

// POST /db/tables/create
export async function createTable(req, res) {
  const { tableName, columns } = req.body;

  if (!tableName || !Array.isArray(columns)) {
    return res.status(400).json({ error: "Invalid tableName or columns array" });
  }

  try {
    const columnDefs = columns.map(col => `"${col.name}" ${col.type}`).join(", ");
    const query = `CREATE TABLE IF NOT EXISTS "${tableName}" (${columnDefs});`;
    await sequelize.query(query); // No need for QueryTypes here
    res.json({ message: `Table '${tableName}' created successfully.` });
  } catch (error) {
    console.error("Error creating table:", error);
    res.status(500).json({ error: error.message });
  }
}

// POST /db/tables/alter
export async function alterTable(req, res) {
  const { tableName, sql } = req.body;

  if (!tableName || !sql) {
    return res.status(400).json({ error: "tableName and raw SQL are required" });
  }

  try {
    await sequelize.query(sql); // no QueryTypes needed here
    res.json({ message: `Table '${tableName}' altered successfully.` });
  } catch (error) {
    console.error("Error altering table:", error);
    res.status(500).json({ error: error.message });
  }
}

// GET /db/tables/:name
export async function getTableSchema(req, res) {
  const { name } = req.params;

  try {
    const schema = await sequelize.query(
      `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = :name
      `,
      {
        replacements: { name },
        type: sequelize.QueryTypes.SELECT, // required to get proper JSON output
      }
    );
    res.json({ table: name, schema });
  } catch (error) {
    console.error("Error fetching schema:", error);
    res.status(500).json({ error: error.message });
  }
}

// GET /db/tables
export async function listTables(req, res) {
  try {
    const tables = await sequelize.query(
      `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
      `,
      { type: sequelize.QueryTypes.SELECT } // still needed to get result rows
    );

    res.json({ tables: tables.map(row => row.table_name) });
  } catch (error) {
    console.error("Error listing tables:", error);
    res.status(500).json({ error: error.message });
  }
}

// GET /db/columns/:table
export async function getTableColumns(req, res) {
  const { table } = req.params;

  try {
    const columns = await sequelize.query(
      `
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns
        WHERE table_name = :table
      `,
      {
        replacements: { table },
        type: sequelize.QueryTypes.SELECT, // required
      }
    );
    res.json({ table, columns });
  } catch (error) {
    console.error("Error getting columns:", error);
    res.status(500).json({ error: error.message });
  }
}

// POST /db/execute
export async function executeSQL(req, res) {
  const { sql } = req.body;

  if (!sql) {
    return res.status(400).json({ error: "SQL query is required" });
  }

  try {
    const result = await sequelize.query(sql, {
      type: sequelize.QueryTypes.SELECT, // keeps it safe for SELECTs
    });
    res.json({ result });
  } catch (error) {
    console.error("Error executing SQL:", error);
    res.status(500).json({ error: error.message });
  }
}


export async function exportFullDatabase(req, res) {
  try {
    // Step 1: Get all table names
    const tables = await sequelize.query(
      `
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      `,
      { type: sequelize.QueryTypes.SELECT }
    );

    const exportData = {};

    for (const row of tables) {
      const tableName = row.table_name;

      // Step 2: Get table schema
      const schema = await sequelize.query(
        `
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns
          WHERE table_name = :tableName
        `,
        {
          replacements: { tableName },
          type: sequelize.QueryTypes.SELECT,
        }
      );

      // Step 3: Get all data from table
      const data = await sequelize.query(
        `SELECT * FROM "${tableName}"`,
        {
          type: sequelize.QueryTypes.SELECT,
        }
      );

      exportData[tableName] = {
        schema,
        data,
      };
    }

    res.setHeader("Content-Disposition", "attachment; filename=db_export.json");
    res.setHeader("Content-Type", "application/json");
    res.json(exportData);
  } catch (error) {
    console.error("Error exporting full database:", error);
    res.status(500).json({ error: error.message });
  }
}
