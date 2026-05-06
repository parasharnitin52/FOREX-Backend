// src/migrations/20250903-create-rateUpdateScheduler.js
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable("RateUpdateSchedulers", {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    autoUpdate: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
    },
    frequency: {
      type: Sequelize.STRING, // e.g. '5m', '15m', '1h'
      allowNull: false,
      defaultValue: "5m",
    },
    lastUpdatedAt: {
      type: Sequelize.DATE,
    },
    nextUpdateAt: {
      type: Sequelize.DATE,
    },
    totalUpdatesToday: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
    failedUpdates: {
      type: Sequelize.INTEGER,
      defaultValue: 0,
    },
    averageUpdateTime: {
      type: Sequelize.FLOAT,
      defaultValue: 0,
    },
    createdAt: {
      allowNull: false,
      type: Sequelize.DATE,
    },
    updatedAt: {
      allowNull: false,
      type: Sequelize.DATE,
    },
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable("RateUpdateSchedulers");
}
