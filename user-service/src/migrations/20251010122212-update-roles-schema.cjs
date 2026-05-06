'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('roles', 'permissions').catch(() => {});
    await queryInterface.removeColumn('roles', 'updatedAt').catch(() => {});

    await queryInterface.addColumn('roles', 'description', {
      type: Sequelize.STRING,
      allowNull: true,
    }).catch(() => {});

    await queryInterface.addConstraint('roles', {
      fields: ['roleName'],
      type: 'unique',
      name: 'roles_roleName_key',
    }).catch(() => {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('roles', 'description').catch(() => {});

    await queryInterface.addColumn('roles', 'permissions', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: {},
    }).catch(() => {});

    await queryInterface.addColumn('roles', 'updatedAt', {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    }).catch(() => {});

    await queryInterface.removeConstraint('roles', 'roles_roleName_key').catch(() => {});
  }
};
