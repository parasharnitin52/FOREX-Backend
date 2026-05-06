'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('role_permissions', 'permissionId').catch(() => {});
    await queryInterface.addColumn('role_permissions', 'moduleName', {
      type: Sequelize.STRING,
      allowNull: false,
    });
    await queryInterface.addColumn('role_permissions', 'actions', {
      type: Sequelize.JSONB,
      allowNull: false,
      defaultValue: {
        view: 0,
        edit: 0,
        create: 0,
        delete: 0,
        approve: 0,
      },
    });
    await queryInterface.addConstraint('role_permissions', {
      fields: ['roleId', 'moduleName'],
      type: 'unique',
      name: 'unique_role_module_combination'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeConstraint('role_permissions', 'unique_role_module_combination').catch(() => {});
    await queryInterface.removeColumn('role_permissions', 'actions').catch(() => {});
    await queryInterface.removeColumn('role_permissions', 'moduleName').catch(() => {});
    await queryInterface.addColumn('role_permissions', 'permissionId', {
      type: Sequelize.UUID,
      allowNull: false,
    });
  }
};
