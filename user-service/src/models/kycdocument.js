// models/KycDocument.js
import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const KycDocument = sequelize.define("KycDocument", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  panNumber: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  panVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  rawResponse: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
}, {
  tableName: "kyc_documents",
});

export default KycDocument;
