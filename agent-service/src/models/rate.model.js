import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const rateModel = (sequelize) => {
  return sequelize.define(
    "Rate",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true, // ensures proper increment
      },
      fromCurrency: { 
        type: DataTypes.STRING(3), 
        allowNull: false,
        defaultValue: "USD"
      },
      toCurrency: { 
        type: DataTypes.STRING(3), 
        allowNull: false,
        defaultValue: "INR"
      },
      adminBuyRate:{
        type:DataTypes.DECIMAL(18,6),
        allowNull:true
      },
      adminSellRate:{
        type:DataTypes.DECIMAL(18,6),
        allowNull:true
      },
      // adminRate: { 
      //   type: DataTypes.DECIMAL(12, 4), 
      //   allowNull: false 
      // },
      agentMarginBuy: { 
        type: DataTypes.DECIMAL(10, 4), 
        allowNull: true,
        defaultValue: 0
      },
      agentMarginSell: { 
        type: DataTypes.DECIMAL(10, 4), 
        allowNull: true,
        defaultValue: 0
      },
      agentBuyRate: { 
        type: DataTypes.DECIMAL(18, 6), 
        allowNull: true
      },
      agentSellRate: { 
        type: DataTypes.DECIMAL(18, 6), 
        allowNull: true
      },
      lastUpdated: { 
        type: DataTypes.DATE, 
        defaultValue: DataTypes.NOW 
      }
    },
    { 
      timestamps: true,
      indexes: [
        { unique: true, fields: ["fromCurrency", "toCurrency"] }
      ]
    }
  );
};

export default rateModel;



// import { DataTypes } from "sequelize";
// import sequelize from "../config/db.js";

// const rateModel = (sequelize)=>{
//   return sequelize.define("Rate", {
//   from_currency: { 
//     type: DataTypes.STRING, 
//     allowNull: false ,
//     defaultValue: "USD"
//   },
//   to_currency: { 
//     type: DataTypes.STRING, 
//     allowNull: false,
//     defaultValue: "INR"
//   },
//   admin_rate: { 
//     type: DataTypes.DECIMAL(12, 4), 
//     allowNull: false 
//   },
//   agent_margin_buy: { 
//     type: DataTypes.DECIMAL(5, 2), 
//     allowNull: false 
//   },
//   agent_margin_sell: { 
//     type: DataTypes.DECIMAL(5, 2), 
//     allowNull: false 
//   },
//   last_updated: { 
//     type: DataTypes.DATE, 
//     defaultValue: DataTypes.NOW 
//   }
// }, { 
//   timestamps: true,
//   indexes: [
//     {
//       unique: true,
//       fields: ['from_currency', 'to_currency']
//     }
//   ]
// });

// }

// export default rateModel;
