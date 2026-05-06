// import { Parser } from "json2csv";
// import fs from "fs";

// export const exportToCSV = (data, fields, filePath) => {
//   try {
//     const parser = new Parser({ fields });
//     const csv = parser.parse(data);
//     fs.writeFileSync(filePath, csv);
//     return filePath;
//   } catch (error) {
//     throw new Error("Error exporting data to CSV: " + error.message);
//   }
// };

export const exportToCSV = (data, fields) => {
  if (!data || data.length === 0) return "";

  // CSV header
  const header = fields.join(",") + "\n";

  // CSV rows
  const rows = data.map(item => {
    return fields.map(field => {
      let value = item[field];

      if (value === null || value === undefined) value = "";
      if (typeof value === "string" && value.includes(",")) value = `"${value}"`; // handle commas
      return value;
    }).join(",");
  }).join("\n");

  return header + rows;
};

