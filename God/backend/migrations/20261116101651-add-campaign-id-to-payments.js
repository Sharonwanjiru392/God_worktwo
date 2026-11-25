
'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('payments', 'campaign_id', {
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
      'payments',
      ['campaign_id'],
      {
        name: 'idx_payments_campaign_id'
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.removeIndex(
      'payments',
      'idx_payments_campaign_id'
    );

    await queryInterface.removeColumn('payments', 'campaign_id');
  }
};
