# Screenshots

These images were captured from the **running** LibraTrack application at `http://localhost:5173` at 1440×900 after `npm run seed` (Chromium headless via the Chrome DevTools Protocol). They are real screenshots, not mockups.

| File | Screen |
|---|---|
| `01-landing.png` | Public landing page with live library statistics |
| `02-login.png` | Sign-in page with development-only demo account shortcuts |
| `03-dashboard-admin.png` | Administrator dashboard with charts and recent activity |
| `04-dashboard-member.png` | Member dashboard with loans and recommendations |
| `05-catalog.png` | Searchable, filterable, paginated book catalog |
| `06-book-details.png` | Book detail page with borrow/renew actions |
| `07-loans.png` | Loan management table with return/renew actions |
| `08-members.png` | Member administration (role and status controls) |
| `09-dark-mode.png` | Dashboard rendered with the persisted dark theme |
| `10-notifications.png` | Notification centre |
| `11-mobile-dashboard.png` | Member dashboard at 390×844 (responsive check) |
| `12-mobile-catalog.png` | Book catalog at 390×844 (responsive check) |

To re-capture after UI changes, start the app (`npm run dev`, then `npm run seed` if needed) and use a headless browser at the routes listed above. Log in through the API and place the returned JWT in `localStorage.libratrack-token` for authenticated screens.
