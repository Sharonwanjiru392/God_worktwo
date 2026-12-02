'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('quality_evaluations', {
      evaluation_id: { type: Sequelize.INTEGER, autoIncrement: true, primaryKey: true, allowNull: false },
      tenant_id: { type: Sequelize.INTEGER, allowNull: false },
      agent_id: { type: Sequelize.INTEGER, allowNull: false },
      interaction_id: { type: Sequelize.INTEGER, allowNull: true },
      evaluator_id: { type: Sequelize.INTEGER, allowNull: false },
      score: { type: Sequelize.INTEGER, allowNull: false },
      result: { type: Sequelize.STRING(24), allowNull: false, defaultValue: 'PASS' },
      notes: { type: Sequelize.TEXT, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
    });
    await queryInterface.addIndex('quality_evaluations', ['tenant_id','createdAt'], { name: 'idx_quality_eval_tenant_created' });
    await queryInterface.addIndex('quality_evaluations', ['tenant_id','agent_id'], { name: 'idx_quality_eval_tenant_agent' });
  },
  async down(queryInterface) { await queryInterface.dropTable('quality_evaluations'); }
};
