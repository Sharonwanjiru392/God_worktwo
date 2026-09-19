'use strict';

module.exports = {
    async up() {
        // Account numbers are not guaranteed to be unique
        // within the same tenant and portfolio.
        // This migration intentionally performs no database change.
    },

    async down() {
        // Nothing to undo.
    }
};