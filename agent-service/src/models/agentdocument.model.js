

// src/models/agentDocumentModel.js
import { DataTypes } from "sequelize";

const AgentDocumentModel = (sequelize) => {
  return sequelize.define(
    "AgentDocument",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      agent_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
          model: "Agents", // table name must match your Agent model
          key: "id",
        },
        onDelete: "CASCADE",
        onUpdate: "CASCADE",
      },
      //document_type: { type: DataTypes.STRING, allowNull: false },
      documentType: {
        type: DataTypes.ENUM(
          "cancelled_cheque",
          "passbook",
          "pan_certificate",
          "gst_certificate",
          "business_license",
          "agreement"
        ),
        allowNull: false,
      },
      file_path: { type: DataTypes.TEXT, allowNull: false },
      verification_status: {
        type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED"),
        defaultValue: "PENDING",
      },
      reason: {
        type: DataTypes.STRING,
      },
      panNumber: { type: DataTypes.STRING },
      nameOnCard: { type: DataTypes.STRING },
      panVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
      deepvueResponse: { type: DataTypes.JSONB },

    },
    { timestamps: true }
  );
};

export default AgentDocumentModel;
