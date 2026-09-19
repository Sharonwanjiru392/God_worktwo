require('dotenv').config();

const bcrypt = require('bcryptjs');
const { User } = require('./modules');

async function test() {
    try {
        const email = 'Simon@identycollections.com';
        const password = 'Simon@12345';

        const user = await User.findOne({
            where: { email }
        });

        if (!user) {
            console.log('❌ Simon was NOT found');
            return;
        }

        console.log('=================================');
        console.log('✅ Simon found');
        console.log('User ID:', user.user_id);
        console.log('Email:', user.email);
        console.log('Role:', user.role);
        console.log('Status:', user.status);
        console.log('Password hash length:', user.password.length);
        console.log('Password hash starts with:', user.password.substring(0, 7));

        const result = await bcrypt.compare(password, user.password);

        console.log('Password matches:', result);
        console.log('=================================');

    } catch (error) {
        console.error('Test error:', error);
    } finally {
        process.exit();
    }
}

test();