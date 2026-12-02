# Settings, Tenant Features, and Integrations

## Administration boundaries

- **Super Admin → Platform Settings** controls global policies. The global authenticator policy applies only to Super Admin accounts.
- Platform name, logo, business address, contact details, language, time zone, date format, and currency are platform-wide. Global password, session, lockout, and collection limits are enforced by the backend; tenant security values can tighten the global security floor.
- **Super Admin → Feature Management** controls module availability per tenant or across selected tenants. Module changes are audited.
- **Tenant Admin → Settings** controls that tenant’s organization profile, operating settings, custom roles, and enabled integrations. Tenant settings and module configuration APIs scope data to the signed-in tenant.
- A tenant cannot enable an optional module. The Super Admin must enable it first; the backend rejects disabled-module configuration and API access.
- Agents use a dedicated agent workspace API. Agent sessions are denied access to tenant-wide operational, user-administration, reporting, and configuration endpoints; account history and payment entry are scoped to assigned accounts and the authenticated agent.

## Current feature behavior

- Authenticator-based 2FA (TOTP) is available as a tenant security policy and as a separate global Super Admin policy. Secrets are encrypted at rest. New or unenrolled users receive a short-lived setup-only sign-in, enroll an authenticator app, and then need a valid authenticator code at login.
- Custom tenant roles are based on Manager, Agent, or Finance Officer. Tenant Admins can create, edit, delete, and assign them. A custom role narrows the base role’s existing API access; it cannot add access that the base route role does not permit. Permissions are checked by the backend on authenticated requests.
- In-app notifications are tenant isolated and role scoped. Payment alerts go to tenant admins, managers, and finance officers; overdue account, broken promise, campaign expiry, and below-target agent alerts go to tenant admins and managers. Saved preferences suppress new alerts. The scheduler checks overdue items every 15 minutes, and event keys prevent duplicate alerts. Agent alerts are checked after each tenant’s configured workday, only on configured workdays, against its minimum daily interactions target; a zero target disables them.
- The Reports activity audit trail records successful authenticated create/update/delete requests across API resources, alongside explicit login, MFA, feature, settings, and administrative audit events. The report provides server-side actor/action search and pagination.
- Scheduled reports generate tenant-private aggregate snapshots, available in report history and as CSV. The current snapshot contains account totals/statuses, payment totals, interactions, and active-agent counts. It does not send email.
- Custom report views are saved in tenant-scoped storage with selected data source, columns, and date range. Managers and Tenant Admins can manage views; permitted report users can read them.
- Super Admin can view live process/database health and manage compressed logical database backups. Scheduled backups are off by default, run at the configured platform time when enabled, retain 30 days by default, and are written under `%LOCALAPPDATA%/CollectPro/Backups` (or `PLATFORM_BACKUP_DIR`). Super Admin can run and download backups; restore is a deliberate operator action and is not performed by the app.
- SMTP settings can be saved encrypted and tested with a connection verification. Other integration settings can be saved encrypted, but they do not yet have live provider adapters or connection tests.

## Provider choices and credentials required

Choose a provider and provision its credentials before enabling a live adapter:

| Integration | Required provider details |
| --- | --- |
| SMS | Provider name, API base URL, API key/secret, sender ID, delivery callback URL, and supported countries |
| WhatsApp Business | Meta Business/WABA, phone-number ID, access token, webhook verification token, approved templates, and callback URL |
| Vicidial | API host, account credentials/API user, permitted source IPs, campaign IDs, and event/call-result mapping |
| Yeastar | Product/version and API host, application credentials/token, permitted source IPs, and call/recording event mapping |
| Payment gateway | Gateway, merchant credentials, callback/webhook signature secret, settlement currency, and reference rules |
| Ticketing/support | Provider or decision to use a built-in ticket system, API credentials, queues, and escalation mapping |
| Email delivery | SMTP host, port, TLS mode, username/password, and verified sender address/domain |

The current app only performs a live connection verification for tenant-configured SMTP. Selecting Vicidial, Yeastar, SMS, WhatsApp, a ticket system, or a payment gateway in the form stores configuration; it does not connect to that provider yet.

## Encryption setup

The backend requires `INTEGRATION_ENCRYPTION_KEY`, a 32-byte key encoded as 64 hexadecimal characters. Keep it in the backend secret store or ignored environment file, never in source control. Losing the key makes saved integration credentials unreadable.

## Remaining work

- Implement provider-specific adapters after provider choices are confirmed.
- Connect team working schedules to agent workflow jobs. Payment, broken promise, overdue account, campaign expiry, and agent performance preferences create in-app notifications; outbound email/SMS delivery still requires provider adapters.
- Super Admin API Access creates tenant-bound keys with named consumers and explicit per-resource `read`, `create`, `update`, `delete`, `export`, and `import` scopes. Keys are SHA-256 hashed, shown once, optionally expire, and can be revoked. Backend authentication checks the tenant is active, platform maintenance state, expiry, revocation, and the requested resource/action. Platform administration and authentication endpoints are denied. Keep write scopes narrow and store keys server-side; never embed them in browser code or source control.
- The Agent Dashboard calculates assigned-account, interaction, payment, follow-up, PTP, and assigned-campaign activity from tenant-scoped records. Daily/monthly personal collection targets are not stored in the current data model, so the dashboard labels those as not configured and shows assigned campaign goals instead. Agent payment recording defaults to off and is controlled by Tenant Admin → Payment Configuration.
- The optional Ticketing module has tenant ticket assignment and agent-only updates. Telephony and SMS are feature-gated, while provider-specific call controls and outbound message delivery still require the selected vendor adapters and credentials.
- Backup files rely on the Windows user profile’s LocalAppData access controls and are compressed, not application-encrypted. The current `.sql.gz` can be restored by an operator into a separately prepared database using MySQL tooling. The app itself never performs a live restore.
- Extend report schedules beyond the current aggregate snapshot if tenants need a full custom report package. Email delivery remains off; it must be reviewed and explicitly enabled before sending reports outside a tenant.

