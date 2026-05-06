'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Add 'youGet' column
    await queryInterface.addColumn('Bookings', 'youGet', {
      type: Sequelize.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: 0
    });
  },

  async down(queryInterface, Sequelize) {
    // Remove 'youGet' column
    await queryInterface.removeColumn('Bookings', 'youGet');
  }
};
