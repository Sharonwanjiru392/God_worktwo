
"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable(
            "payment_reversals",
            {
                reversal_id: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    autoIncrement: true,
                    primaryKey: true,
                },

                tenant_id: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: {
                        model: "tenants",
                        key: "tenant_id",
                    },
                    onUpdate: "CASCADE",
                    onDelete: "RESTRICT",
                },

                payment_id: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: {
                        model: "payments",
                        key: "payment_id",
                    },
                    onUpdate: "CASCADE",
                    onDelete: "RESTRICT",
                },

                amount: {
                    type: Sequelize.DECIMAL(15, 2),
                    allowNull: false,
                },

                reason: {
                    type: Sequelize.TEXT,
                    allowNull: false,
                },

                status: {
                    type: Sequelize.ENUM(
                        "PENDING",
                        "APPROVED",
                        "REJECTED"
                    ),
                    allowNull: false,
                    defaultValue: "PENDING",
                },

                requested_by: {
                    type: Sequelize.INTEGER,
                    allowNull: false,
                    references: {
                        model: "users",
                        key: "user_id",
                    },
                    onUpdate: "CASCADE",
                    onDelete: "RESTRICT",
                },

                reviewed_by: {
                    type: Sequelize.INTEGER,
                    allowNull: true,
                    defaultValue: null,
                    references: {
                        model: "users",
                        key: "user_id",
                    },
                    onUpdate: "CASCADE",
                    onDelete: "RESTRICT",
                },

                review_notes: {
                    type: Sequelize.TEXT,
                    allowNull: true,
                    defaultValue: null,
                },

                reviewed_at: {
                    type: Sequelize.DATE,
                    allowNull: true,
                    defaultValue: null,
                },

                createdAt: {
                    type: Sequelize.DATE,
                    allowNull: false,
                    defaultValue: Sequelize.literal(
                        "CURRENT_TIMESTAMP"
                    ),
                },

                updatedAt: {
                    type: Sequelize.DATE,
                    allowNull: false,
                    defaultValue: Sequelize.literal(
                        "CURRENT_TIMESTAMP"
                    ),
                },
            }
        );

        // Tenant-specific reversal history.
        await queryInterface.addIndex(
            "payment_reversals",
            ["tenant_id", "payment_id"],
            {
                name: "idx_reversals_tenant_payment",
            }
        );

        // Pending reversal requests and filtering.
        await queryInterface.addIndex(
            "payment_reversals",
            ["tenant_id", "status"],
            {
                name: "idx_reversals_tenant_status",
            }
        );

        // Reversal request history.
        await queryInterface.addIndex(
            "payment_reversals",
            ["tenant_id", "createdAt"],
            {
                name: "idx_reversals_tenant_created",
            }
        );

        // Prevent multiple pending or approved reversals
        // while allowing rejected requests to remain.
        await queryInterface.sequelize.query(`
            ALTER TABLE payment_reversals
            ADD COLUMN active_payment_id INT
            GENERATED ALWAYS AS (
                CASE
                    WHEN status IN ('PENDING', 'APPROVED')
                    THEN payment_id
                    ELSE NULL
                END
            ) STORED,
            ADD UNIQUE INDEX uq_reversal_active_payment (
                tenant_id,
                active_payment_id
            )
        `);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable(
            "payment_reversals"
        );
    },
};
