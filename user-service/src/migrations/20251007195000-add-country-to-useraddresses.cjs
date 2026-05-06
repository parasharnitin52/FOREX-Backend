'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('UserAddresses', 'country', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: 'India' // optional
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('UserAddresses', 'country');
  }
};
