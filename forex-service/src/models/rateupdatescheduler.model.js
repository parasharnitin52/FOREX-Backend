export default (sequelize, DataTypes) => {
  const RateUpdateScheduler = sequelize.define(
    "RateUpdateScheduler",
    {
      autoUpdate: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },

      frequency: {
        type: DataTypes.STRING,
        defaultValue: "5m", // could be "5m", "1h", "1d"
      },

      lastUpdatedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      nextUpdateAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },

      totalUpdatesToday: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },

      failedUpdates: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },

      averageUpdateTime: {
        type: DataTypes.FLOAT,
        defaultValue: 0,
      },

      lastResetDate: {
        type: DataTypes.STRING, // "YYYY-MM-DD"
        allowNull: true,
      },
    },
    {
      tableName: "RateUpdateSchedulers",
      timestamps: true,
    }
  );

  return RateUpdateScheduler;
};


// export default (sequelize, DataTypes) => {
//   const RateUpdateScheduler = sequelize.define(
//     "RateUpdateScheduler",
//     {
//       autoUpdate: {
//         type: DataTypes.BOOLEAN,
//         defaultValue: false,
//       },
//       frequency: {
//         type: DataTypes.STRING,
//         defaultValue: "5m", // could be "5m", "1h", "1d"
//       },
//       lastUpdatedAt: {
//         type: DataTypes.DATE,
//         allowNull: true,
//       },
//       nextUpdateAt: {
//         type: DataTypes.DATE,
//         allowNull: true,
//       },
//       totalUpdatesToday: {
//         type: DataTypes.INTEGER,
//         defaultValue: 0,
//       },
//       failedUpdates: {
//         type: DataTypes.INTEGER,
//         defaultValue: 0,
//       },
//       averageUpdateTime: {
//         type: DataTypes.FLOAT,
//         defaultValue: 0,
//       },
//        lastResetDate: {
//         type: DataTypes.STRING, // "YYYY-MM-DD"
//         allowNull: true,
//       },
//     },
//     {
//       tableName: "RateUpdateSchedulers", // ✅ ensures plural name matches migration
//       timestamps: true, // ✅ adds createdAt + updatedAt
//     }
//   );

//   return RateUpdateScheduler;
// };
