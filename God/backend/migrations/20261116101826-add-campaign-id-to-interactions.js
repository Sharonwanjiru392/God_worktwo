
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('interactions', 'campaign_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'campaigns',
        key: 'campaign_id'
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL'
    });

    await queryInterface.addIndex(
      'interactions',
      ['campaign_id'],
      {
        name: 'idx_interactions_campaign_id'
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      'interactions',
      'idx_interactions_campaign_id'
    );

    await queryInterface.removeColumn('interactions', 'campaign_id');
  }
};
