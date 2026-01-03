'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add module_id column to permissions table
    await queryInterface.addColumn('permissions', 'module_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'modules',
        key: 'id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    // Add index for better query performance
    await queryInterface.addIndex('permissions', ['module_id'], {
      name: 'idx_permissions_module'
    });
  },

  down: async (queryInterface, Sequelize) => {
    // Remove index first
    await queryInterface.removeIndex('permissions', 'idx_permissions_module');
    
    // Remove column
    await queryInterface.removeColumn('permissions', 'module_id');
  }
};
