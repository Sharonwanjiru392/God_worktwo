
"use strict";

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn(
            "payments",
            "status",
            {
                type: Sequelize.ENUM(
                    "RECORDED",
                    "REVERSED"
                ),
                allowNull: false,
                defaultValue: "RECORDED",
            }
        );

        await queryInterface.addColumn(
            "payments",
            "reversed_at",
            {
                type: Sequelize.DATE,
                allowNull: true,
                defaultValue: null,
            }
        );

        await queryInterface.addIndex(
            "payments",
            ["tenant_id", "status", "payment_date"],
            {
                name: "idx_payments_tenant_status_date",
            }
        );
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.removeIndex(
            "payments",
            "idx_payments_tenant_status_date"
        );

        await queryInterface.removeColumn(
            "payments",
            "reversed_at"
        );

        await queryInterface.removeColumn(
            "payments",
            "status"
        );
    },
};
