# JADE TEXTILE EGYPT PANELS
# MASTER PROJECT DOCUMENTATION
# الوثيقة الرئيسية للمشروع

==================================================
1. PROJECT IDENTITY
==================================================

Official project name:
JADE TEXTILE EGYPT PANELS

Project type:
Native Android application + secure backend + database.

Purpose:
A professional electrical panels management, inspection,
maintenance, fault tracking, documentation, and monitoring
system for JADE TEXTILE EGYPT.

The application is specifically for electrical panels,
including generator panels.

It is NOT a general equipment management application.

==================================================
2. DEVELOPMENT ENVIRONMENT
==================================================

Current development device:
HONOR 400 Android phone.

Development environment:
Termux.

Current limitation:
The developer currently has no PC or second development device.
All current development, testing, and initial operation must
be possible from the HONOR 400.

Current project directory:
~/JADE_CAIRO_PANELS

Python virtual environment:
~/.venvs/jade-cairo-panels-py314

Current Python environment:
Python 3.14.

Backend:
Python + Flask.

Database:
SQLite during development and initial phone operation.

Future production database:
PostgreSQL.

Future hosting:
Permanent server, after the phone-development stage.

Android client:
Flutter native Android application.

The final application must have:
- Its own Android application icon.
- Independent application installation.
- Native Android application experience.
- Login and authenticated access.
- API communication with backend.
- Camera/photo capabilities.
- QR scanning.
- Offline capabilities according to approved policies.

The application must not be merely a website opened in Chrome.

==================================================
3. PROJECT DEVELOPMENT PRINCIPLES
==================================================

1. Production-oriented implementation.
2. No unsafe shortcuts.
3. Security before convenience.
4. Backups before critical changes.
5. Git checkpoints after verified stages.
6. No unnecessary backup clutter.
7. Test migrations on a separate database first.
8. Never modify the real database without reviewing
   the operation and obtaining approval.
9. Never delete data, secrets, keys, or dependencies
   without a reviewed plan.
10. Review security and functional problems by severity.
11. Critical and high-risk problems must not be deferred.
12. Work step-by-step.
13. Give copy-ready Termux commands.
14. Wait for terminal output before proceeding.
15. Explain what commands do before important operations.
16. Review the result after every major operation.
17. Do not assume access to a PC.
18. Maintain compatibility with current phone environment.
19. Keep future migration to a permanent server in mind.
20. Do not use demo or fake functionality as final production
    implementation.

==================================================
4. USER ROLES
==================================================

There are exactly three roles:

A. ADMIN
B. TECHNICIAN
C. VISITOR

There is only ONE primary Admin.

No second Admin.
No backup Admin account.
No self-promotion.
No Technician can become Admin.
No Visitor can become Admin.

Admin is the sole final authority.

--------------------------------------------------
ADMIN
--------------------------------------------------

Admin can:

- Create Technician accounts.
- Create Visitor accounts.
- Suspend accounts.
- Reactivate accounts.
- Cancel accounts according to approved rules.
- Manage permissions.
- Independently grant or revoke Technician permissions.
- Define access scopes.
- Manage panel records.
- Approve or reject pending submissions.
- Review inspections.
- Review faults.
- Manage maintenance.
- Review audit records.
- Manage security policies.
- Manage temperature thresholds.
- Review notifications.
- View authorized comparisons and reports.
- Manage official records.
- Approve changes to previously approved records.
- Manage synchronization and system policies.
- Perform Admin security actions.

Admin cannot be replaced through ordinary application
permissions or self-promotion.

--------------------------------------------------
TECHNICIAN
--------------------------------------------------

Technician permissions are independent for each account.

Technicians cannot inherit permissions from other technicians.

Technicians cannot delegate permissions.

Possible permissions include:

- Add electrical panels.
- Photograph panels.
- Inspect panels.
- Submit readings.
- Report faults.
- Add notes.
- Perform assigned maintenance.
- Access authorized panel information.
- Access assigned departments or locations.
- Access specific approved data categories.

Editing core panel information, feeder information,
breaker information, or other sensitive records requires
explicit Admin authorization.

Technicians cannot:

- Manage accounts.
- Promote themselves.
- Delegate permissions.
- View the complete security audit log.
- Delete accounts.
- Approve their own submissions.
- Modify official approved records directly.
- Expand their own access scope.

--------------------------------------------------
VISITOR
--------------------------------------------------

Visitor is read-only.

Visitor access is defined by Admin.

Possible scope:

- Entire factory.
- Department.
- Floor.
- Hall.
- Specific electrical panels.
- Specific data categories.

Visitor cannot modify records.

==================================================
5. PERMISSIONS AND ACCESS SCOPES
==================================================

Permissions must be independently configurable per user.

Access scope may include:

- Entire factory.
- Department.
- Floor.
- Hall.
- Specific panel.
- Panel code.
- Panel name.
- Photos.
- Measurements.
- Feeder routes.
- Inspection information.
- Fault information.
- Maintenance information.

Scopes must be respected by:

- Search.
- QR scanning.
- Panel details.
- Offline data.
- API endpoints.
- Photos.
- Reports.
- Data exports.

Permission checks must be performed on the server.

The client application must never be trusted as the
sole enforcement mechanism.

==================================================
6. ACCOUNT SECURITY
==================================================

--------------------------------------------------
PASSWORDS
--------------------------------------------------

Passwords must be stored using secure password hashing.

Approved project technology:
Argon2id.

Never store plaintext passwords.

Never expose passwords through:

- Logs.
- Git.
- Backups that are publicly accessible.
- Error messages.
- API responses.

--------------------------------------------------
LOGIN SECURITY
--------------------------------------------------

Account-level lock:

3 consecutive failed password attempts:
Lock account login for 5 minutes.

After the lock expires:
Reset the consecutive failed-attempt counter.

This is separate from IP rate limiting.

IP rate limit:

20 failed login attempts within a sliding 10-minute window:
Block that source IP for 5 minutes.

The IP rate limit must be persistent across server restarts.

These are approved policies, subject to implementation
and testing.

--------------------------------------------------
SESSIONS
--------------------------------------------------

Maximum active sessions:
ONE session per account.

When a new device logs in:
The previous session must be invalidated.

Session inactivity timeout:
10 minutes.

The timeout is sliding.

Successful authenticated server activity renews the timeout.

Every authenticated request must validate:

- Account status.
- Session validity.
- Session revocation.
- Session expiration.
- Applicable permissions.

Expired sessions must not be revived.

Concurrency and race conditions must be considered.

--------------------------------------------------
ADMIN PIN
--------------------------------------------------

Admin PIN:
4 digits.

Required for designated sensitive security operations.

Admin PIN verification interval:
10 minutes according to approved policy.

Failed PIN policy:

3 consecutive failed attempts:
Lock PIN verification for 5 minutes.

After the lock expires:
Reset the failed PIN counter to zero.

This policy is APPROVED but implementation is pending.

--------------------------------------------------
ADMIN RECOVERY
--------------------------------------------------

Two approved recovery methods:

1. Current Admin password plus additional verification
   when using a new device.

2. Strong random recovery key created during initial setup.

Recovery key rules:

- Display only once during creation.
- Admin must store it securely outside the phone/server.
- Do not store the original key exposed.
- Recovery key must be single-use.
- Recovery procedure must be carefully tested.

--------------------------------------------------
ADMIN PASSWORD RESET
--------------------------------------------------

Admin password reset:

- Generate one-time temporary password.
- Force password change after login.
- Temporary password must not be reusable.

Forced password change:

- User must change password.
- No temporary password is used in this flow.

--------------------------------------------------
ACCOUNT STATUS
--------------------------------------------------

Admin suspension/reactivation:

- Preserve history.
- Preserve account identity.
- Preserve authorized historical records.
- Preserve scopes and tasks unless policy explicitly
  changes them.

Account deletion:

- Historical records must remain protected.
- Retain deletion marker.
- Username cannot be reused.

==================================================
7. SECURITY REQUIREMENTS
==================================================

Security requirements include:

- Server-side authentication.
- Server-side authorization.
- Secure password hashing.
- CSRF protection where applicable.
- Secure cookies in production.
- Strong production secret key.
- Secure configuration separation.
- Audit logging.
- Session revocation.
- Account suspension checks.
- Rate limiting.
- PIN protection.
- Recovery protection.
- Database integrity.
- Foreign key enforcement.
- Secure file handling.
- Safe photo storage.
- Input validation.
- Output validation.
- Protection against unauthorized data access.
- Protection against permission escalation.
- Protection against self-approval.
- Protection against unauthorized record deletion.
- Secure backups.
- No secrets in Git.
- No secrets in application logs.

TOTP has been CANCELLED.

The project must not require TOTP.

Before removing any TOTP-related code, dependencies,
database fields, or configuration, perform a complete
review and approved removal plan.

==================================================
8. ELECTRICAL PANEL DOMAIN
==================================================

The application manages JADE TEXTILE EGYPT electrical panels.

Supported panel types include:

- Main electrical panels.
- Sub-panels.
- Distribution panels.
- Generator panels.

No unrelated equipment management.

Each panel may contain:

- Panel number.
- Panel code.
- Panel name.
- Panel type.
- Location.
- Department.
- Floor.
- Hall.
- Description.
- Main breaker information.
- Photos.
- QR code.
- Feeder information.
- Related panels.
- Inspection history.
- Fault history.
- Maintenance history.
- Approval history.

==================================================
9. QR CODE SYSTEM
==================================================

Each electrical panel has a stable QR identity.

QR rules:

- QR must identify the same panel permanently.
- Reprinting must reproduce the same panel identity.
- QR must not contain a logo.
- QR scanning requires login.
- QR access respects user permissions.
- QR access respects user scopes.
- QR must not expose unauthorized panel information.
- QR must not bypass authentication.
- QR must not bypass approval policies.

==================================================
10. PANEL PHOTOGRAPHING WORKFLOW
==================================================

When adding a new panel, photograph the relevant sequence.

1. New panel and its main breaker.

2. Intermediate panel, its main breaker, and the breaker
   supplying the new panel.

3. Transformer photographs when applicable:
   - Transformer exterior.
   - Transformer interior where required.
   - Transformer panel.
   - Relevant breaker.

Photos must be associated with the correct panel and
feeder relationship.

==================================================
11. BREAKER OPERATIONS
==================================================

The application does NOT provide a feature to turn
main breakers or sub-breakers ON or OFF.

No breaker switching control is part of the application.

The application records information, inspections,
faults, maintenance, and documentation.

==================================================
12. INSPECTION AND MEASUREMENTS
==================================================

Inspection requirements:

Main breaker temperature:
- Numeric measurement in degrees Celsius.
- Required supporting photograph according to inspection rules.

Phase currents:
- Three phase-current photographs.

Voltage:
- 220V measurement photograph according to approved
  inspection workflow.

Earth resistance:
- Photograph of measurement.

Inspection data may include:

- Date and time.
- Technician.
- Panel.
- Main breaker.
- Temperature.
- Phase current evidence.
- Voltage evidence.
- Earth resistance evidence.
- Notes.
- Photos.
- Status.
- Approval information.

==================================================
13. TEMPERATURE THRESHOLDS
==================================================

Admin controls the main breaker temperature threshold.

Threshold changes must have history.

Temperature categories:

- Critical.
- High.
- Normal.
- Safe.

Admin may revise the final classification.

Original classification and measurements must remain
preserved for audit/history.

Threshold changes must not silently rewrite historical
measurements.

==================================================
14. INSPECTION APPROVAL
==================================================

Technician submissions are pending.

Examples:

- Measurements.
- Photos.
- Notes.
- Fault reports.
- Inspection records.

Pending submissions must not modify official approved
records.

Admin approval is required before pending submissions
become official.

No self-approval.

After approval:

Changes require a formal change request.

Change request must include:

- Original value.
- Proposed value.
- Reason.
- Requester.
- Date/time.
- Admin decision.
- Final approved value.
- Audit history.

==================================================
15. FAULT MANAGEMENT
==================================================

Fault records may contain:

- Panel.
- Fault description.
- Photos.
- Priority.
- Severity.
- Assigned technician.
- Target date.
- Status.
- Delay information.
- Repeated fault relationship.
- Previous related faults.
- Notes.
- Admin review.
- Resolution information.

Admin can assign faults and define target dates.

Repeated faults must be linked to previous relevant records.

Serious faults must be prioritized.

==================================================
16. PREVENTIVE MAINTENANCE
==================================================

Preventive maintenance must support:

- Weekly checklists.
- Monthly checklists.
- Assigned technicians.
- Due dates.
- Panel-specific tasks.
- Completion evidence.
- Photos.
- Notes.
- Pending review.
- Admin approval where required.
- Maintenance history.

==================================================
17. NOTIFICATIONS
==================================================

Admin notifications are required for:

- New panel submissions.
- Panel edits.
- Inspection submissions.
- Fault submissions.
- Maintenance submissions.
- Urgent temperature conditions.
- Serious faults.
- Important changes.

Notifications must work when the application is closed,
subject to Android notification permissions and final
notification infrastructure.

Urgent notifications:

- Must remain visible/pending until reviewed or action
  is recorded according to the approved workflow.
- Must have review history.
- Must have action history.

Admin controls:

- Notification recipients.
- Notification preferences.
- Notification history.
- Review status.

==================================================
18. OFFLINE MODE
==================================================

Offline access is limited.

Offline permission expiry:
24 hours after the last successful server permission check.

After expiry:

- Local protected data must be blocked.
- User must reconnect.
- Permissions must be revalidated.

Offline mode must never expand permissions.

Offline data must respect:

- Account.
- Role.
- Permissions.
- Scope.
- Expiry.
- Revocation policies.

Offline submissions must synchronize safely.

Conflict handling must be reviewed.

Pending data must not overwrite approved official records.

==================================================
19. REPORTS AND ANALYTICS
==================================================

Admin-only comparisons and monthly analytics.

Examples:

- Panel inspection history.
- Temperature trends.
- Repeated faults.
- Maintenance history.
- Monthly activity.
- Pending submissions.
- Fault statistics.
- Panel status summaries.

Comparison and monthly analytics are not Technician
permissions.

Reports must respect data integrity and audit policies.

==================================================
20. USER INTERFACE AND BRANDING
==================================================

Brand:
JADE TEXTILE EGYPT.

Visual direction:

- Factory environment.
- Electrical energy theme.
- Blue.
- White.
- Orange accents.
- Clear cards.
- Recognizable icons.
- Professional production UI.

Languages:

- Arabic.
- Turkish.
- English.

Arabic:
RTL.

Turkish and English:
LTR.

Reference screens previously selected:

- Splash/start screen.
- Login screen.
- Home/dashboard.
- Panel details.

Main planned screens:

- Dashboard.
- Panel list.
- Panel details.
- QR scanning.
- Search.
- Search by location.
- Search by department.
- Add panel.
- Inspections.
- Faults.
- Maintenance.
- Pending approvals.
- Notifications.
- Admin security.
- Account management.
- Reports.

Do not invent a logo unless an official source is provided.

Do not use temporary placeholder screens as final UI.

==================================================
21. BACKEND ARCHITECTURE
==================================================

Backend:
Python + Flask.

Database layer:
SQLAlchemy.

Database migrations:
Alembic.

Forms/security:
Flask-WTF.

Password hashing:
Argon2.

QR:
qrcode library.

Image processing:
Pillow.

Cryptography:
cryptography library.

Planned application modules:

app/
    auth/
    admin/
    technician/
    visitor/
    panels/
    inspections/
    security/
    services/
    models/

Configuration:

Development:
SQLite.

Production:
Environment-based configuration.
Strong secret key.
Production database URL.
Secure cookies.
Production migration safeguards.

==================================================
22. DATABASE
==================================================

Current development database:

instance/jade_cairo_panels.db

SQLite protections:

- Foreign keys enabled.
- Busy timeout.
- WAL mode.

Production database target:

PostgreSQL.

Database changes must use reviewed Alembic migrations.

Rules:

- Test migration on separate database first.
- Backup main database before critical migration.
- Check migration upgrade.
- Check migration downgrade where applicable.
- Verify database integrity.
- Verify foreign keys.
- Verify triggers.
- Verify table structure.
- Verify row preservation.
- Never test destructive migration on the main database.
- Never perform manual schema changes without approval.

==================================================
23. CURRENT DATABASE MIGRATION STATUS
==================================================

Current verified Alembic revision:

c7cdd706705d

Migration description:

Allow primary Admin suspension while preserving account
protection.

Current migration head:

c7cdd706705d

Verified on main database:

- SQLite integrity_check: OK.
- Foreign key check: clean.
- Admin identity protection trigger exists.
- Admin soft-delete protection trigger exists.
- Admin direct-delete protection trigger exists.

Triggers:

protect_primary_admin_identity
prevent_primary_admin_soft_delete
prevent_primary_admin_delete

Main database currently contains no real accounts.

Verified table counts at last check:

admin_security_settings: 0
alembic_version: 1
login_security_states: 0
security_events: 0
user_sessions: 0
users: 0

Migration verification was successful.

==================================================
24. CURRENT GIT STATUS
==================================================

Git branch:
main

Latest verified commit:

b77a866b2e75bedf44028cee8d619f45017c11b0

Commit message:

enforce strong production secret key

Working tree was clean at last verified checkpoint.

Existing verified tag:

verified-db-migration-c7cdd706705d

Git must be used for checkpoints.

Sensitive files must never be committed.

==================================================
25. BACKUPS
==================================================

Backups must be created before:

- Database migrations.
- Database restructuring.
- Critical account/security changes.
- Destructive operations.
- Database restoration.
- Production configuration changes that may affect
  data integrity.

Verified backup:

backups/jade_panels_pre_migration_20261130_170749.db

SHA256:

53c57c46a374982179e48f7eb65123202245a4aebb730d2eb
4e025992e2e1b23

Backup file permissions:

600.

The backup was verified.

SQLite integrity:
OK.

Foreign key check:
Clean.

A SQLite Backup API restoration test was completed
successfully on a separate temporary database.

Never expose backup files publicly.

==================================================
26. CURRENT PROJECT STATUS
==================================================

Completed and verified milestones:

- Initial project structure.
- Platform requirements.
- Application structure and configuration.
- Database engine and session management.
- Security/account model foundations.
- Database migrations.
- Primary Admin protection.
- Primary Admin suspension policy.
- Migration testing on separate database.
- Main database migration.
- Database integrity verification.
- Foreign key verification.
- Backup restoration testing.
- Strong production secret-key policy.
- Git checkpoint verification.

Not yet completed:

- Full Config and Production Security review.
- Full backend security review.
- Complete permission engine.
- Account management workflows.
- Login implementation review.
- Session implementation review.
- Admin PIN implementation.
- Admin recovery implementation.
- IP rate-limit implementation.
- Panel data model completion.
- QR workflows.
- Feeder relationships.
- Inspection workflow.
- Approval workflow.
- Fault management.
- Preventive maintenance.
- Notifications.
- Offline system.
- API architecture and endpoints.
- Flutter application.
- Native Android integration.
- Camera integration.
- QR scanner.
- Arabic/Turkish/English UI.
- Reports.
- Comprehensive testing.
- Production deployment.
- Permanent server migration.

Do not treat approved requirements as implemented features.

==================================================
27. NEXT DEVELOPMENT STEP
==================================================

Next stage:

REVIEW CONFIGURATION AND PRODUCTION SECURITY.

Read-only review first.

Review:

- Config files.
- Development vs production settings.
- Environment variable handling.
- Secret key requirements.
- Database URL handling.
- Secure cookies.
- Session configuration.
- CSRF.
- Debug mode.
- Production migration guard.
- Logging.
- Error handling.
- Sensitive information exposure.
- File paths.
- Upload security.

Do not print secret values.

Do not modify files during initial review.

After review:

1. List findings.
2. Classify severity.
3. Explain risks.
4. Propose fixes.
5. Obtain approval for important changes.
6. Backup where necessary.
7. Implement.
8. Test.
9. Verify.
10. Create Git checkpoint.

==================================================
28. DEVELOPMENT ROADMAP
==================================================

PHASE 1:
Configuration and production security review.

PHASE 2:
Backend security and authentication.

PHASE 3:
Roles and permission engine.

PHASE 4:
Admin account management and recovery.

PHASE 5:
Panels, panel data, feeder relationships, QR.

PHASE 6:
Inspections and measurements.

PHASE 7:
Approval and change-request system.

PHASE 8:
Fault management.

PHASE 9:
Preventive maintenance.

PHASE 10:
Notifications.

PHASE 11:
Offline access and synchronization.

PHASE 12:
API design and integration tests.

PHASE 13:
Flutter native Android application.

PHASE 14:
Arabic, Turkish, and English interface.

PHASE 15:
Camera, QR, local storage, offline UI.

PHASE 16:
Reports and analytics.

PHASE 17:
Full security and functional testing.

PHASE 18:
Initial phone operation.

PHASE 19:
Permanent server migration.

PHASE 20:
Production deployment and monitoring.

==================================================
29. TESTING REQUIREMENTS
==================================================

Testing must cover:

- Authentication.
- Password validation.
- Account locks.
- IP rate limiting.
- Session expiry.
- Session revocation.
- Concurrent sessions.
- PIN lock.
- Recovery.
- Account suspension.
- Permission enforcement.
- Scope enforcement.
- QR access.
- Panel creation.
- Panel edits.
- Photos.
- Inspections.
- Pending submissions.
- Approvals.
- Change requests.
- Faults.
- Maintenance.
- Notifications.
- Offline expiry.
- Offline synchronization.
- Database integrity.
- Foreign keys.
- Migration upgrades.
- Backup restoration.
- API security.
- Android application behavior.

Tests must be repeatable.

Test data must be isolated from real records.

==================================================
30. PROJECT TIME ESTIMATE
==================================================

Previous rough estimate:

At approximately 5 hours of work per day:

MVP:
Approximately 45-65 working days.

Fuller implementation:
Approximately 80-120 working days.

These are estimates, not guarantees.

Phone-only development may require additional time
for Android build tooling and Flutter setup.

No critical security feature should be rushed merely
to meet a date.

==================================================
31. IMPORTANT APPROVED DECISIONS
==================================================

- Exactly one Admin.
- Technician and Visitor are the only other roles.
- No self-promotion.
- No second Admin.
- Technician permissions are independent.
- Admin controls permissions and scopes.
- Visitor is read-only.
- Technician submissions are pending.
- Admin approval required for official records.
- No self-approval.
- Approved record edits require change requests.
- Offline permissions expire after 24 hours.
- Offline never expands permissions.
- One active session per account.
- Sliding 10-minute session timeout.
- Account login lock: 3 failures, 5 minutes.
- IP limit: 20 failures in 10 minutes, 5-minute block.
- Admin PIN: 4 digits.
- PIN lock: 3 failures, 5 minutes.
- Reset PIN failure counter after lock expires.
- TOTP cancelled.
- Admin recovery key is single-use.
- QR remains stable for the panel.
- QR does not contain a logo.
- QR access requires login.
- No breaker ON/OFF functionality.
- Admin-only comparisons and monthly analytics.
- Main breaker temperature threshold controlled by Admin.
- Official records must preserve history.
- Native Flutter Android application required.
- Development currently runs on HONOR 400 through Termux.
- Future permanent server migration is planned.

==================================================
32. DOCUMENT MAINTENANCE
==================================================

This document is the master project reference.

Update it when:

- A requirement is approved.
- A requirement is cancelled.
- Architecture changes.
- Security policies change.
- Database migration is completed.
- Git checkpoint is created.
- A development phase is completed.
- A feature becomes implemented and verified.

Always distinguish between:

APPROVED:
The user approved the design.

IMPLEMENTED:
Code has been written.

TESTED:
Tests have been performed.

VERIFIED:
Evidence confirms the result.

Do not mark a feature implemented merely because
its design was discussed.

==================================================
END OF MASTER DOCUMENT
==================================================
