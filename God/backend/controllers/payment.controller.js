const {Payment,Account,User} = require('../modules');

// =========================
// CREATE PAYMENT
// =========================

const createPayment = async (req, res) => {
    try {

        const {
            account_id,
            amount,
            payment_date,
            payment_method,
            transaction_reference,
            notes
        } = req.body;

        // =========================
        // GET TENANT
        // =========================

        const tenantId = req.user.tenantId;

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        // =========================
        // VALIDATION
        // =========================

        if (!account_id) {
            return res.status(400).json({
                success: false,
                message: 'Account is required'
            });
        }

        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Payment amount must be greater than zero'
            });
        }

        if (!payment_method) {
            return res.status(400).json({
                success: false,
                message: 'Payment method is required'
            });
        }

        // =========================
        // FIND ACCOUNT
        // =========================

        const account = await Account.findOne({
            where: {
                account_id,
                tenant_id: tenantId
            }
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        // =========================
        // CHECK BALANCE
        // =========================

        const currentBalance =
            Number(account.current_balance || 0);

        const paymentAmount =
            Number(amount);

        if (paymentAmount > currentBalance) {
            return res.status(400).json({
                success: false,
                message: 'Payment amount cannot be greater than the current balance',
                current_balance: currentBalance
            });
        }

        // =========================
        // CHECK TRANSACTION REFERENCE
        // =========================

        if (transaction_reference) {

            const existingPayment =
                await Payment.findOne({
                    where: {
                        tenant_id: tenantId,
                        transaction_reference
                    }
                });

            if (existingPayment) {
                return res.status(409).json({
                    success: false,
                    message: 'Transaction reference already exists'
                });
            }
        }

        // =========================
        // CREATE PAYMENT
        // =========================

        const payment = await Payment.create({

            tenant_id: tenantId,

            account_id:
                account.account_id,

            amount:
                paymentAmount,

            payment_date:
                payment_date || new Date(),

            payment_method,

            transaction_reference:
                transaction_reference || null,

            recorded_by:
                req.user.userId || null,

            notes:
                notes || null

        });

        // =========================
        // UPDATE ACCOUNT BALANCE
        // =========================

        const newTotalPaid =
            Number(account.total_paid || 0) +
            paymentAmount;

        const newBalance =
            Math.max(
                currentBalance - paymentAmount,
                0
            );

        await account.update({

            total_paid:
                newTotalPaid,

            current_balance:
                newBalance,

            collection_status:
                newBalance === 0
                    ? 'PAID'
                    : account.collection_status

        });

        // =========================
        // RETURN RESULT
        // =========================

        return res.status(201).json({

            success: true,

            message:
                'Payment recorded successfully',

            payment: {

                payment_id:
                    payment.payment_id,

                account_id:
                    payment.account_id,

                amount:
                    payment.amount,

                payment_date:
                    payment.payment_date,

                payment_method:
                    payment.payment_method,

                transaction_reference:
                    payment.transaction_reference,

                recorded_by:
                    payment.recorded_by,

                notes:
                    payment.notes

            },

            account: {

                account_id:
                    account.account_id,

                account_number:
                    account.account_number,

                customer_name:
                    account.customer_name,

                previous_balance:
                    currentBalance,

                payment_amount:
                    paymentAmount,

                new_balance:
                    newBalance,

                total_paid:
                    newTotalPaid

            }

        });

    } catch (error) {

        console.error(
            'Create payment error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// =========================
// GET ALL PAYMENTS
// =========================

const getAllPayments = async (req, res) => {
    try {

        const tenantId =
            req.user.tenantId;

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const payments =
            await Payment.findAll({

                where: {
                    tenant_id: tenantId
                },

                include: [
                    {
                        model: Account,
                        as: 'account',
                        attributes: [
                            'account_id',
                            'account_number',
                            'customer_name'
                        ]
                    },
                    {
                        model: User,
                        as: 'recordedBy',
                        attributes: [
                            'user_id',
                            'email',
                            'role'
                        ]
                    }
                ],

                order: [
                    ['payment_date', 'DESC']
                ]

            });

        return res.status(200).json({

            success: true,

            count:
                payments.length,

            data:
                payments

        });

    } catch (error) {

        console.error(
            'Get all payments error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// =========================
// GET PAYMENTS BY ACCOUNT
// =========================

const getPaymentsByAccount = async (req, res) => {
    try {

        const {
            account_id
        } = req.params;

        const tenantId =
            req.user.tenantId;

        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        // =========================
        // CHECK ACCOUNT
        // =========================

        const account =
            await Account.findOne({

                where: {
                    account_id,
                    tenant_id: tenantId
                }

            });


        if (!account) {
            return res.status(404).json({
                success: false,
                message: 'Account not found'
            });
        }

        // =========================
        // GET PAYMENTS
        // =========================

        const payments =
            await Payment.findAll({

                where: {
                    account_id,
                    tenant_id: tenantId
                },

                order: [
                    ['payment_date', 'DESC']
                ]

            });

        return res.status(200).json({

            success: true,

            account: {

                account_id:
                    account.account_id,

                account_number:
                    account.account_number,

                customer_name:
                    account.customer_name,

                debt_amount:
                    account.debt_amount,

                total_paid:
                    account.total_paid,

                current_balance:
                    account.current_balance

            },

            count:
                payments.length,

            payments

        });

    } catch (error) {

        console.error(
            'Get account payments error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// =========================
// GET PAYMENT BY ID
// =========================

const getPaymentById = async (req, res) => {
    try {

        const {
            payment_id
        } = req.params;

        const tenantId =
            req.user.tenantId;


        if (!tenantId) {
            return res.status(400).json({
                success: false,
                message: 'Tenant information is missing'
            });
        }

        const payment =
            await Payment.findOne({

                where: {
                    payment_id,
                    tenant_id: tenantId
                },

                include: [
                    {
                        model: Account,
                        as: 'account',
                        attributes: [
                            'account_id',
                            'account_number',
                            'customer_name',
                            'current_balance',
                            'total_paid'
                        ]
                    },
                    {
                        model: User,
                        as: 'recordedBy',
                        attributes: [
                            'user_id',
                            'email',
                            'role'
                        ]
                    }
                ]

            });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            });
        }

        return res.status(200).json({

            success: true,

            data:
                payment

        });

    } catch (error) {

        console.error(
            'Get payment by ID error:',
            error
        );

        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

module.exports = {
    createPayment,
    getAllPayments,
    getPaymentsByAccount,
    getPaymentById
};

