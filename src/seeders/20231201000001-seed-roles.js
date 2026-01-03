'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if roles already exist to avoid duplicates
    const existingRoles = await queryInterface.sequelize.query(
      'SELECT name FROM roles WHERE name IN (\'FREE\', \'SUBSCRIBED\', \'ADMIN\')',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (existingRoles.length === 0) {
      const now = new Date();
      await queryInterface.bulkInsert('roles', [
        {
          uuid: uuidv4(),
          name: 'FREE',
          description: 'Free user with limited access',
          is_active: true,
          is_deleted: false,
          created_at: now,
          updated_at: now
        },
        {
          uuid: uuidv4(),
          name: 'SUBSCRIBED',
          description: 'Paid user with premium access',
          is_active: true,
          is_deleted: false,
          created_at: now,
          updated_at: now
        },
        {
          uuid: uuidv4(),
          name: 'ADMIN',
          description: 'System administrator',
          is_active: true,
          is_deleted: false,
          created_at: now,
          updated_at: now
        }
      ], {});
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('roles', {
      name: ['FREE', 'SUBSCRIBED', 'ADMIN']
    }, {});
  }
};
