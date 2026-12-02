'use strict';
const { sequelize } = require('../modules');

const getPlatformHealth = async (_req, res) => {
  let database = 'healthy';
  try {
    await sequelize.authenticate();
  } catch (error) {
    database = 'unavailable';
    console.error('Platform health database check failed:', error.message);
  }

  const memory = process.memoryUsage();
  return res.json({
    success: true,
    data: {
      status: database === 'healthy' ? 'healthy' : 'degraded',
      database,
      uptime_seconds: Math.floor(process.uptime()),
      node_version: process.version,
      memory_bytes: { rss: memory.rss, heap_used: memory.heapUsed, heap_total: memory.heapTotal },
      checked_at: new Date().toISOString()
    }
  });
};

module.exports = { getPlatformHealth };
