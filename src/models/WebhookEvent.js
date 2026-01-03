'use strict';

module.exports = (sequelize, DataTypes) => {
    const WebhookEvent = sequelize.define('WebhookEvent', {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        uuid: {
            type: DataTypes.UUID,
            defaultValue: DataTypes.UUIDV4,
            unique: true,
            allowNull: false
        },
        eventId: {
            type: DataTypes.STRING,
            unique: true,
            allowNull: false,
            field: 'event_id'
        },
        eventType: {
            type: DataTypes.STRING,
            allowNull: false,
            field: 'event_type'
        },
        payload: {
            type: DataTypes.JSONB,
            allowNull: false
        },
        status: {
            type: DataTypes.ENUM('PENDING', 'PROCESSED', 'FAILED'),
            defaultValue: 'PENDING',
            allowNull: false
        },
        processedAt: {
            type: DataTypes.DATE,
            allowNull: true,
            field: 'processed_at'
        },
        errorMessage: {
            type: DataTypes.TEXT,
            allowNull: true,
            field: 'error_message'
        },
        retryCount: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
            allowNull: false,
            field: 'retry_count'
        }
    }, {
        tableName: 'webhook_events',
        timestamps: true,
        underscored: true
    });

    return WebhookEvent;
};
