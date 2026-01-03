const { WebhookEvent } = require('../../models');
const logger = require('../../utils/logger');

class WebhookDbService {
    /**
     * Find webhook event by event ID
     */
    async findByEventId(eventId) {
        try {
            const event = await WebhookEvent.findOne({
                where: { eventId }
            });
            return event;
        } catch (error) {
            logger.error('Find webhook by event ID error:', error);
            throw error;
        }
    }

    /**
     * Create webhook event
     */
    async createWebhookEvent(eventData) {
        try {
            const event = await WebhookEvent.create(eventData);
            return event;
        } catch (error) {
            logger.error('Create webhook event error:', error);
            throw error;
        }
    }

    /**
     * Update webhook event
     */
    async updateWebhookEvent(eventId, updateData) {
        try {
            await WebhookEvent.update(updateData, {
                where: { id: eventId }
            });
            return this.findWebhookEventById(eventId);
        } catch (error) {
            logger.error('Update webhook event error:', error);
            throw error;
        }
    }

    /**
     * Find webhook event by ID
     */
    async findWebhookEventById(eventId) {
        try {
            const event = await WebhookEvent.findByPk(eventId);
            return event;
        } catch (error) {
            logger.error('Find webhook event by ID error:', error);
            throw error;
        }
    }

    /**
     * Get failed webhook events
     */
    async getFailedEvents(limit = 100) {
        try {
            const events = await WebhookEvent.findAll({
                where: { status: 'FAILED' },
                order: [['createdAt', 'DESC']],
                limit
            });
            return events;
        } catch (error) {
            logger.error('Get failed webhook events error:', error);
            throw error;
        }
    }

    /**
     * Get webhook events by type
     */
    async getEventsByType(eventType, limit = 100) {
        try {
            const events = await WebhookEvent.findAll({
                where: { eventType },
                order: [['createdAt', 'DESC']],
                limit
            });
            return events;
        } catch (error) {
            logger.error('Get webhook events by type error:', error);
            throw error;
        }
    }
}

module.exports = new WebhookDbService();
