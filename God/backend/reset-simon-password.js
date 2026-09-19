require('dotenv').config();

const { User } = require('./modules');

async function resetPassword() {
    try {
        const email = 'Simon@identycollections.com';
        const newPassword = 'Simon@12345';

        const user = await User.findOne({
            where: { email }
        });

        if (!user) {
            console.log('❌ Simon was NOT found');
            return;
        }

        user.password = newPassword;

        await user.save();

        console.log('=================================');
        console.log('✅ Simon password reset successfully');
        console.log('Email:', email);
        console.log('Password:', newPassword);
        console.log('=================================');

    } catch (error) {
        console.error('Password reset error:', error);
    } finally {
        process.exit();
    }
}

resetPassword();