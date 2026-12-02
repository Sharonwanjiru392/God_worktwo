'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const columns = await queryInterface.describeTable('users');
    if (columns.agent_preferences) return;
    await queryInterface.addColumn('users','agent_preferences',{ type: Sequelize.JSON, allowNull: true });
  },
  async down(queryInterface) {
    const columns = await queryInterface.describeTable('users');
    if (columns.agent_preferences) await queryInterface.removeColumn('users','agent_preferences');
  }
};
