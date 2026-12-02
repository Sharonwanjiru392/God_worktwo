
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createUser } from '../../../services/userService';
import { getTenantRoles } from '../../../services/tenantRoleService';

const CreateUser = () => {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        email: '',
        role: 'AGENT',
        first_name: '',
        last_name: '',
        extension_number: '',
        custom_role_id: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [invitationLink, setInvitationLink] = useState('');
    const [customRoles,setCustomRoles]=useState([]);
    useEffect(()=>{getTenantRoles().then(r=>setCustomRoles(r.data||[])).catch(()=>setCustomRoles([]));},[]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError('');
        setSuccess('');
        setInvitationLink('');

        if (!formData.email.trim()) {
            setError('Email address is required.');
            return;
        }

        if (
            formData.role === 'AGENT' &&
            !formData.first_name.trim()
        ) {
            setError("The agent's first name is required.");
            return;
        }

        if (
            formData.role === 'AGENT' &&
            !formData.last_name.trim()
        ) {
            setError("The agent's last name is required.");
            return;
        }

        try {
            setLoading(true);

            const payload = {
                email: formData.email.trim(),
                role: formData.role,
                custom_role_id: formData.custom_role_id ? Number(formData.custom_role_id) : null,
            };

            if (formData.role === 'AGENT') {
                payload.first_name = formData.first_name.trim();
                payload.last_name = formData.last_name.trim();
                payload.extension_number =
                    formData.extension_number.trim() || null;
            }

            const response = await createUser(payload);

            setSuccess(
                response?.message || 'User created successfully.'
            );

            if (response?.data?.invitation_link) {
                setInvitationLink(response.data.invitation_link);
            }

            setFormData({
                email: '',
                role: 'AGENT',
                first_name: '',
                last_name: '',
                extension_number: '',
                custom_role_id: '',
            });
        } catch (err) {
            console.error('Create user error:', err);

            setError(
                err.response?.data?.message ||
                'Failed to create user.'
            );
        } finally {
            setLoading(false);
        }
    };

    const inputClass =
        'w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-white';

    const labelClass =
        'mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300';

    return (
        <div className="mx-auto w-full max-w-3xl">
            <div className="mb-6">
                <button
                    type="button"
                    onClick={() => navigate('/users')}
                    className="mb-4 text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                    ← Back to Users
                </button>

                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Create User
                </h1>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Create a user account and generate an invitation
                    for password setup.
                </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
                <div className="p-6">
                    {error && (
                        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-400">
                            {success}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>
                        <div className="mb-5">
                            <label htmlFor="email" className={labelClass}>
                                Email Address
                            </label>

                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="agent@example.com"
                                disabled={loading}
                                className={inputClass}
                            />
                        </div>

                        <div className="mb-6">
                            <label htmlFor="role" className={labelClass}>
                                Role
                            </label>

                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={(e)=>setFormData(previous=>({...previous,role:e.target.value,custom_role_id:''}))}
                                disabled={loading}
                                className={inputClass}
                            >
                                <option value="AGENT">Agent</option>
                                <option value="MANAGER">Manager</option>
                                <option value="FINANCE_OFFICER">
                                    Finance Officer
                                </option>
                            </select>
                        </div>

                        <div className="mb-6">
                            <label htmlFor="custom_role_id" className={labelClass}>Custom permissions</label>
                            <select id="custom_role_id" name="custom_role_id" value={formData.custom_role_id} onChange={handleChange} disabled={loading} className={inputClass}>
                                <option value="">Standard {formData.role.replaceAll('_',' ')} access</option>
                                {customRoles.filter(role=>role.base_role===formData.role).map(role=><option key={role.tenant_role_id} value={role.tenant_role_id}>{role.name}</option>)}
                            </select>
                        </div>

                        {formData.role === 'AGENT' && (
                            <div className="mb-6 space-y-5 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
                                <div>
                                    <h2 className="font-semibold text-slate-900 dark:text-white">
                                        Agent Information
                                    </h2>

                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        These details will be used to
                                        create the agent profile and link
                                        it to this user account.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="first_name"
                                            className={labelClass}
                                        >
                                            First Name
                                        </label>

                                        <input
                                            id="first_name"
                                            name="first_name"
                                            type="text"
                                            required
                                            value={formData.first_name}
                                            onChange={handleChange}
                                            placeholder="First name"
                                            disabled={loading}
                                            className={inputClass}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="last_name"
                                            className={labelClass}
                                        >
                                            Last Name
                                        </label>

                                        <input
                                            id="last_name"
                                            name="last_name"
                                            type="text"
                                            required
                                            value={formData.last_name}
                                            onChange={handleChange}
                                            placeholder="Last name"
                                            disabled={loading}
                                            className={inputClass}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="extension_number"
                                        className={labelClass}
                                    >
                                        Extension Number (Optional)
                                    </label>

                                    <input
                                        id="extension_number"
                                        name="extension_number"
                                        type="text"
                                        value={formData.extension_number}
                                        onChange={handleChange}
                                        placeholder="e.g. 101"
                                        disabled={loading}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-4 dark:border-blue-900/50 dark:bg-blue-900/20">
                            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
                                Account activation
                            </p>

                            <p className="mt-1 text-sm text-blue-700 dark:text-blue-400">
                                The account will be created as pending.
                                The user can set their password using the
                                generated invitation link.
                            </p>
                        </div>

                        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => navigate('/users')}
                                disabled={loading}
                                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={loading}
                                className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? 'Creating...' : 'Create User'}
                            </button>
                        </div>
                    </form>

                    {invitationLink && (
                        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-900/20">
                            <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                                Development Invitation Link
                            </p>

                            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
                                Email delivery is not connected yet.
                                Use this link to test account activation.
                            </p>

                            <div className="mt-3 break-all rounded-lg bg-white p-3 text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                                {invitationLink}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CreateUser;
