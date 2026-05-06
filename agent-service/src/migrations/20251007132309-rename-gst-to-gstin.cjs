'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.renameColumn('Agents', 'gst', 'gstin');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.renameColumn('Agents', 'gstin', 'gst');
  }
};
