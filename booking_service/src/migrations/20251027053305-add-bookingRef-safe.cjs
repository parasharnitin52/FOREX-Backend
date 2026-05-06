'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('booking_documents', 'bookingRef', {
      type: Sequelize.STRING(20),
      allowNull: true,
    }).catch(() => console.log('⚠️ bookingRef already exists, skipping addColumn'));

    await queryInterface.sequelize.query(`
      UPDATE "booking_documents" d
      SET "bookingRef" = b."bookingRef"
      FROM "Bookings" b
      WHERE d."bookingId" = b."id";
    `).catch(err => console.log('⚠️ Skipping data copy:', err.message));

    await queryInterface.changeColumn('booking_documents', 'bookingRef', {
      type: Sequelize.STRING(20),
      allowNull: false,
    }).catch(() => console.log('⚠️ Could not make bookingRef NOT NULL'));
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('booking_documents', 'bookingRef').catch(() => {});
  },
};
