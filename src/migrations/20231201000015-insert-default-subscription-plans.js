'use strict';
const { v4: uuidv4 } = require('uuid');

module.exports = {
    up: async (queryInterface, Sequelize) => {
        // Check if subscription plans already exist to avoid duplicates
        const existingPlans = await queryInterface.sequelize.query(
            'SELECT id FROM subscription_plans LIMIT 1',
            { type: queryInterface.sequelize.QueryTypes.SELECT }
        );

        if (existingPlans.length === 0) {
            const now = new Date();
            await queryInterface.bulkInsert('subscription_plans', [
                {
                    uuid: uuidv4(),
                    name: 'Free Plan',
                    price: 0.00,
                    currency: 'USD',
                    duration_days: 0,
                    is_active: true,
                    is_deleted: false,
                    created_at: now,
                    updated_at: now
                },
                {
                    uuid: uuidv4(),
                    name: 'Premium Monthly',
                    price: 29.00,
                    currency: 'USD',
                    duration_days: 30,
                    is_active: true,
                    is_deleted: false,
                    created_at: now,
                    updated_at: now
                },
                {
                    uuid: uuidv4(),
                    name: 'Premium Yearly',
                    price: 299.00,
                    currency: 'USD',
                    duration_days: 365,
                    is_active: true,
                    is_deleted: false,
                    created_at: now,
                    updated_at: now
                }
            ], {});
        }
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.bulkDelete('subscription_plans', {
            name: ['Free Plan', 'Premium Monthly', 'Premium Yearly']
        }, {});
    }
};
