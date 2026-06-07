# ChainWork — Test Account Credentials

## How to sign in
- Regular users: http://localhost:3000/login
- Admin only: http://localhost:3000/admin/login

## Admin Account
| Field | Value |
|-------|-------|
| Email | admin@chainwork.test |
| Password | Admin@12345 |
| Login URL | /admin/login |
| Access | Full admin panel, KYC review, fraud alerts, disputes, users, reports |

## Freelancer Accounts
| Name | Email | Password | Notes |
|------|-------|----------|-------|
| Ayesha Khan | ayesha@test.com | Test@12345 | Skills: React, TypeScript, UI Design. Rating 4.8 |
| Ali | ali@test.com | Test@12345 | Skills: Solidity, Smart Contracts, Web3. Rating 4.6 |

## Client Accounts
| Name | Email | Password | Notes |
|------|-------|----------|-------|
| Client One | client1@test.com | Test@12345 | Company: Acme Inc |
| Client Two | client2@test.com | Test@12345 | — |

## Test Fraud Account (for fraud detection demo)
| Field | Value |
|-------|-------|
| Email | fraud@test.com |
| Password | Test@12345 |
| Purpose | Triggers fraud detection — empty profile, 6 rapid gigs, round pricing |

## Notes
- All seeded accounts have kycStatus: approved (no KYC pending)
- fraud@test.com has kycStatus: pending and fraudScore 65+
- To reset fraud alerts: sign in as admin → Fraud Alerts → Scan now
- Seeded accounts cannot receive real emails (fake addresses)
- For email verification demo: register a new account with a real email

## Demo sequence
1. Admin login → /admin/login
2. Freelancer login → /login as ayesha@test.com
3. Client login → /login as client1@test.com
4. Fresh signup demo → /register with a real email you own
