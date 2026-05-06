import { DataTypes } from "sequelize";

export const createDocumentModel = (sequelize) => {
  const Document = sequelize.define("Doc", {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    bookingRef: {
      type: DataTypes.STRING(255),
      allowNull: true,
      references: {
        model: "Bookings",
        key: "bookingRef",
      },
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
    // bookingId: {
    //   type: DataTypes.INTEGER,
    //   allowNull: false,
    //   references: {
    //     model: "Bookings",
    //     key: "id",
    //   },
    //   onDelete: "CASCADE",
    //   onUpdate: "CASCADE",
    // },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    documentType: {
      type: DataTypes.ENUM("passport_first", "passport_last", "ticket", "pan", "visa","currency_declaration","cheque","passbook"),
      allowNull: false,
    },
    filePath: {
      type: DataTypes.TEXT,
      allowNull: false, // S3 key
    },
    status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "REJECTED", "UPLOADED"),
      defaultValue: "UPLOADED",
    },
    reason: {
      type: DataTypes.STRING, // optional rejection reason
    },
  }, {
    tableName: "booking_documents",
    timestamps: true,
  });

  return Document;
};
