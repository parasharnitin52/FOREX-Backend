export default (sequelize, DataTypes) => {
  const ExchangeRate = sequelize.define(
    "ExchangeRate",
    {
      fromCurrency: {
        type: DataTypes.STRING(3),
        allowNull: false,
      },

      toCurrency: {
        type: DataTypes.STRING(3),
        allowNull: false,
      },

      marketRate: {
        type: DataTypes.DECIMAL(10, 4),
        allowNull: false,
      },

      buyMargin: {
        type: DataTypes.DECIMAL(10, 4),
        allowNull: false,
        defaultValue: 0,
      },

      sellMargin: {
        type: DataTypes.DECIMAL(10, 4),
        allowNull: false,
        defaultValue: 0,
      },

      buyRate: {
        type: DataTypes.DECIMAL(10, 4),
        allowNull: false,
      },

      sellRate: {
        type: DataTypes.DECIMAL(10, 4),
        allowNull: false,
      },

      agentBuyRate: {
        type: DataTypes.DECIMAL(18, 6),
        allowNull: true,
      },
      agentSellRate: {
        type: DataTypes.DECIMAL(18, 6),
        allowNull: true,
      },


      status: {
        type: DataTypes.ENUM("active", "inactive"),
        defaultValue: "active",
      },

      agentMarginBuy: {
        type: DataTypes.DECIMAL(18, 6),
        allowNull: true,
      },

      agentMarginSell: {
        type: DataTypes.DECIMAL(18, 6),
        allowNull: true,
      },

      lastUpdated: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "ExchangeRates",
      timestamps: true,
    }
  );

  return ExchangeRate;
};

// export default (sequelize, DataTypes) => {
//   const ExchangeRate = sequelize.define("ExchangeRate", {
//     fromCurrency: {
//       type: DataTypes.STRING(3),
//       allowNull: false,
//     },
//     toCurrency: {
//       type: DataTypes.STRING(3),
//       allowNull: false,
//     },
//     marketRate: {
//       type: DataTypes.DECIMAL(10, 4),
//       allowNull: false,
//     },
//     buyMargin: {
//       type: DataTypes.DECIMAL(10, 4),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     sellMargin: {
//       type: DataTypes.DECIMAL(10, 4),
//       allowNull: false,
//       defaultValue: 0,
//     },
//     buyRate: {
//       type: DataTypes.DECIMAL(10, 4),
//       allowNull: false,
//     },
//     sellRate: {
//       type: DataTypes.DECIMAL(10, 4),
//       allowNull: false,
//     },
//     status: {
//       type: DataTypes.ENUM("active", "inactive"),
//       defaultValue: "active",
//     },
//     lastUpdated: {
//       type: DataTypes.DATE,
//       defaultValue: DataTypes.NOW,
//     },
//   });

//   return ExchangeRate;
// };
