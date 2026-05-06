'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Bookings', 'deliveryStatus', {
      type: Sequelize.ENUM('delivered', 'undelivered'),
      allowNull: false,
      defaultValue: 'undelivered',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Bookings', 'deliveryStatus');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_Bookings_deliveryStatus";');
  }
};
