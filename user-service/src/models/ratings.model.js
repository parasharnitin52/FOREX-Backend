import { DataTypes } from "sequelize";

export const createRatingModel = (sequelize) => {
    const RatingModel = sequelize.define(
        "RatingModel",
        {
            id: {
                type: DataTypes.UUID, 
                primaryKey: true, 
                defaultValue: DataTypes.UUIDV4
            },
            user_id: {
                type: DataTypes.UUID,
                allowNull: false,
            },
            listing_id: {
                type: DataTypes.UUID,
                allowNull: true,
            },
            vendor_id:{
                type: DataTypes.UUID,
                allowNull: true,
            },
            star_rated: {
                type: DataTypes.INTEGER,
                allowNull: true,
                defaultValue: 1
            },
            rating_message: {
                type: DataTypes.TEXT,
                allowNull: true
            },
            for_vendor: {
                type: DataTypes.BOOLEAN,
                allowNull: true, 
            },
            for_listing: {
                type: DataTypes.BOOLEAN,
                allowNull: true, 
            },
            status: {
                type: DataTypes.ENUM("pending", "approved", "rejected", "deleted"),
                defaultValue: "pending",
                allowNull: false,
              }
        },
        {
            tableName: 'user_ratings',
            timestamps: true,
            indexes: [
                {
                  unique: true,
                  fields: ["id", "user_id"],
                  name: "ux_id_user_id"
                },
            ],
            underscored: true,
        }
    );
    return RatingModel;
}