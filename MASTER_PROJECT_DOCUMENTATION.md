# JADE TEXTILE EGYPT PANELS - MASTER PROJECT DOCUMENTATION

## 1. PROJECT IDENTITY & PLATFORMS
- Official Name: JADE TEXTILE EGYPT PANELS
- Scope: Electrical panels management, inspection, preventive maintenance, fault tracking, and monitoring (`main`, `sub`, `distribution`, `generator`, `ups`). Strictly NO breaker ON/OFF control (`breaker_control = false`).
- Environment: HONOR 400 via Termux (`~/JADE_CAIRO_PANELS`, `~/.venvs/jade-cairo-panels-py314`, Python 3.14, Flask, SQLAlchemy, Alembic; SQLite dev -> PostgreSQL prod).
- Approved Operational Clients:
  1. Native Flutter client (Android, iOS, Desktop/PC) with app icon, camera/QR, and 24h offline mode.
  2. Official Server Web UI (`/`) approved for production use alongside the native app on Android, iOS, and PC browsers.

## 2. ROLES, PERMISSIONS & ACCESS SCOPES
- Roles: Strictly ONE primary `admin` (protected by SQLite/DB triggers; no second Admin or self-promotion), `technician`, and `visitor`.
- Admin Authority:
  1. Create, edit, suspend/reactivate, or soft-delete `technician` and `visitor` accounts (preserving history and locking deleted usernames).
  2. Grant/revoke independent Technician permissions and define AccessScopes.
  3. Approve (`approved`) or reject (`rejected`) pending records and formal `Change Requests`; review audit logs and monthly reports.
  4. Configure 4-level thresholds (`Safe`, `Normal`, `High`, `Critical`) with history for: main breaker temp (`deg C`), phase currents (`L1, L2, L3` in `A~`), voltages (`380V~` L-L, `220V~` L-N), and Neutral `N` / Earthing `PE` (`L-E` and `N-E` AC voltage).
- Technician Permissions (independent per user):
  `add_panel`, `photograph_panel`, `inspect_panel`, `submit_readings`, `report_fault`, `add_note`, `perform_maintenance`.
  Bound to `AccessScope`; all submissions start as `pending`; no self-approval; approved edits require a `Change Request`.
- Visitor: Strictly `Read-Only` within assigned `AccessScope`.
- AccessScope Dimensions (enforced server-side everywhere):
  `all_factory`, `department`, `floor`, `hall`, `warehouse`, `panel_code`.

## 3. ACCOUNT SECURITY, ADMIN PIN, RECOVERY & TOTP EXCLUSION
- Hashing: Argon2id for passwords and 4-digit Admin PIN; no plaintext secrets.
- Login Lock (IMPLEMENTED): 3 consecutive failed password attempts -> 5-minute account lock, then reset counter.
- IP Block (IMPLEMENTED): 7 failed login attempts within 5 minutes -> 10-minute persistent DB IP block.
- Sessions (IMPLEMENTED): 1 active session per user (new login revokes prior); 10-minute sliding inactivity timeout.
- Admin PIN (IMPLEMENTED): 4 digits required on EVERY sensitive Admin action (per-operation check); 3 failed attempts -> 5-minute lock.
- Admin Recovery (IMPLEMENTED): (1) Current Admin password OR (2) Registered Admin email verification.
- TOTP: Permanently CANCELLED and excluded/deleted.

## 4. NEW PANEL SCHEMA, QR LIFECYCLE & 4-STAGE PHOTOS
| Field | Constraint | Req | JADE TEXTILE Example |
| :--- | :--- | :--- | :--- |
| `panel_number` | Serial / ledger number | Yes | `P-014` |
| `panel_code` | Unique factory code | Yes | `JADE-WEAV-G-DP04` |
| `name` | Operational name | Yes | `Weaving Hall 4 Dist Panel` |
| `panel_type` | `main/sub/distribution/generator/ups` | Yes | `distribution` |
| `location` | `department` + `floor` + `hall/warehouse` | Yes | `Weaving / Ground / Hall-2` |
| `transformer_number` | `1` to `6` (`NULL` if standalone gen) | Cond | `2` (`TR-2`) |
| `fed_from_panel_code` | Upstream panel + feeder breaker | Cond | `JADE-MAIN-TR2-MDP01 (250A)` |
| `voltage_rating` | Operating voltage & wiring | Yes | `380V / 220V (3P+N+PE)` |
| `main_breaker_rating` | Main breaker type & rating | Yes | `MCCB 250A - 3P` |
| `sub_breakers_summary` | Sub-breakers summary (doc only) | Opt | `6x sub-breakers (3x63A, 3x32A)` |
| `cable_and_description` | Feeder cable & notes | Opt | `Armored 4x95mm2 + 50mm2 PE` |
| `qr_code_value` | Auto permanent QR identity | Auto | `JADE-QR:JADE-WEAV-G-DP04` |

- QR Lifecycle: Server generates permanent `JADE-QR:<panel_code>` and printable logo-free `PNG` label (with code/name/dept below frame) shown at top of Panel Details; affixed to outer panel door; scan requires login and enforces scope.
- 4 Mandatory Photo Stages: (1) New panel + main breaker + `L1/L2/L3/N/PE` lugs; (2) Upstream feeding panel + main & feeder breakers; (3) Transformer `TR-1..6` + panel + breaker; (4) Affixed QR sticker on door + test scan + confirmation photo.

## 5. 6-POINT INSPECTION, MAINTENANCE & WARNINGS
All items require written values + photos; safety warnings below 4 & 5 render dynamically in active UI language (`AR/TR/EN`):
1. Main Breaker Temp (`deg C`) + photo.
2. 3-Phase Currents (`A~`): `L1`, `L2`, `L3` + photos.
3. Line Voltage (`380V~`): `L1-L2`, `L1-L3`, `L3-L2` + photos.
4. Phase Voltage (`220V~`): `L1-N`, `L2-N`, `L3-N` + photos + mandatory inline warning on weak/broken main Neutral (`N`) when readings are unbalanced.
5. Earthing (`PE`): Measurement 1 (`L-E: AC Voltage ~`) & Measurement 2 (`N-E: AC Voltage ~`) + photos + mandatory inline warning NEVER to use Ohm or buzzer mode on live `L1/L2/L3` circuits.
6. Bolt Tightness Check: `L1`, `L2`, `L3`, `N`, `PE`.
- Preventive Maintenance (weekly/monthly): includes temp, 3-phase `A~`, `380V/220V`, `L-E` & `N-E` AC voltage + Ohm/buzzer warning, bolt checks, photos, and `pending` Admin approval.
- Thresholds: 4 Admin-controlled levels (`Safe`, `Normal`, `High`, `Critical`) with history; never overwrites past records.

## 6. WORKFLOWS, OFFLINE, UI & LANGUAGES
- Workflows: Technician items `pending` -> Admin `approved`/`rejected`; approved edits need `Change Request`; repeated faults linked; urgent alerts stay active until Admin action; 24h offline expiry; Admin-only monthly comparisons.
- UI & Languages: Blue `#0A4D9C`, White, Orange `#F37021`; `AR (RTL)`, `TR (LTR)`, `EN (LTR)`; language switcher at top-left of Login and inside Settings; restores last active language (no fixed startup default).

## 7. VERIFIED BASELINE & NEXT STEP
- Baseline: Alembic `c7cdd706705d`, primary Admin triggers, verified backup in `backups/`, 79 passing `pytest` tests.
- Next Step (Phase 2 & 3): Add DB models + isolated-test Alembic migration for `user_permissions`, `user_access_scopes` (incl. `warehouse`), persistent IP block (`7/5m -> 10m`), per-action Admin PIN lock (`3 -> 5m`) & Admin recovery email, wired into `routes.py`.

## 8. COMPLETED PRODUCTION STATUS (2026-12-05)
- Alembic Head: `d4e8f9a1b2c3` (19 live tables verified in SQLite, PostgreSQL-ready).
- Transformer Rooms (1..6): Dedicated zoomable image viewer & Admin PIN image upload wired in both Official Server Web UI (`/`) and Native Flutter Client (`flutter_app/`).
- Safety & QR: Logo-free printable QR PNG labels (`/api/panels/<code>/qr.png`), 4-level versioned thresholds (`Safe/Normal/High/Critical`), inline 220V Neutral (`N`) unbalance & live `L1/L2/L3` Ohm/Buzzer warnings in `AR/TR/EN`, and 24h offline sync.
