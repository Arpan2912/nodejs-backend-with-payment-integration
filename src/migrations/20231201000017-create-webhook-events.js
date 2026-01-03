'use strict';

module.exports = {
    up: async (queryInterface, Sequelize) => {
        await queryInterface.createTable('webhook_events', {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                primaryKey: true,
                allowNull: false
            },
            uuid: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                unique: true,
                allowNull: false
            },
            event_id: {
                type: Sequelize.STRING(255),
                unique: true,
                allowNull: false
            },
            event_type: {
                type: Sequelize.STRING(100),
                allowNull: false
            },
            payload: {
                type: Sequelize.JSONB,
                allowNull: false
            },
            status: {
                type: Sequelize.ENUM('PENDING', 'PROCESSED', 'FAILED'),
                defaultValue: 'PENDING',
                allowNull: false
            },
            processed_at: {
                type: Sequelize.DATE,
                allowNull: true
            },
            error_message: {
                type: Sequelize.TEXT,
                allowNull: true
            },
            retry_count: {
                type: Sequelize.INTEGER,
                defaultValue: 0,
                allowNull: false
            },
            created_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                allowNull: false
            },
            updated_at: {
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
                allowNull: false
            }
        });

        // Add indexes for performance
        await queryInterface.addIndex('webhook_events', ['event_id'], {
            name: 'idx_webhook_events_event_id'
        });

        await queryInterface.addIndex('webhook_events', ['event_type'], {
            name: 'idx_webhook_events_event_type'
        });

        await queryInterface.addIndex('webhook_events', ['status'], {
            name: 'idx_webhook_events_status'
        });
    },

    down: async (queryInterface, Sequelize) => {
        await queryInterface.removeIndex('webhook_events', 'idx_webhook_events_event_id');
        await queryInterface.removeIndex('webhook_events', 'idx_webhook_events_event_type');
        await queryInterface.removeIndex('webhook_events', 'idx_webhook_events_status');
        await queryInterface.dropTable('webhook_events');
    }
};
