module.exports = (sequelize, DataTypes) => sequelize.define('QualityEvaluation', {
  evaluation_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tenant_id: { type: DataTypes.INTEGER, allowNull: false },
  agent_id: { type: DataTypes.INTEGER, allowNull: false },
  interaction_id: { type: DataTypes.INTEGER, allowNull: true },
  evaluator_id: { type: DataTypes.INTEGER, allowNull: false },
  score: { type: DataTypes.INTEGER, allowNull: false },
  result: { type: DataTypes.STRING(24), allowNull: false, defaultValue: 'PASS' },
  notes: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'quality_evaluations', timestamps: true, indexes: [{ fields: ['tenant_id','createdAt'] }, { fields: ['tenant_id','agent_id'] }] });
