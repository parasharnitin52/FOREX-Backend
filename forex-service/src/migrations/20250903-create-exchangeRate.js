export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable("ExchangeRates", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    fromCurrency: {
      type: Sequelize.STRING(3),
      allowNull: false,
    },
    toCurrency: {
      type: Sequelize.STRING(3),
      allowNull: false,
    },
    marketRate: {
      type: Sequelize.DECIMAL(10, 4),
      allowNull: false,
    },
    buyMargin: {
      type: Sequelize.DECIMAL(10, 4),
      allowNull: false,
      defaultValue: 0,
    },
    sellMargin: {
      type: Sequelize.DECIMAL(10, 4),
      allowNull: false,
      defaultValue: 0,
    },
    buyRate: {
      type: Sequelize.DECIMAL(10, 4),
      allowNull: false,
    },
    sellRate: {
      type: Sequelize.DECIMAL(10, 4),
      allowNull: false,
    },
    status: {
      type: Sequelize.ENUM("active", "inactive"),
      defaultValue: "active",
    },
    lastUpdated: {
      type: Sequelize.DATE,
      defaultValue: Sequelize.NOW,
    },
    createdAt: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
    updatedAt: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable("ExchangeRates");
}
