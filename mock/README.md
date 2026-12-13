# SAKAY mock API (JSON Server)

Fictional data only. Passwords are plain text and tokens are fake, so use this for the class demo only.

    cd mock
    npm install
    npm run mock        # http://localhost:3001/api

Then, in a second terminal:

    cd website          # or mobile
    npm install
    npm run dev         # website: http://localhost:3000   (mobile: add -- --port 3002)

Demo accounts: rider@example.test / password123 (passenger), driver@example.test / password123 (driver).
Changes are saved into db.json. Restore the original file to reset the data.

Endpoints: POST /api/auth/login, POST /api/auth/register, and GET/POST/PATCH/DELETE on /api/users, /api/requests, /api/trips, /api/rides.

## Cancellation restriction rule
Three consecutive passenger or driver cancellations inside a rolling two-hour window create a temporary 48-hour booking restriction. A completed ride resets the consecutive streak; merely requesting a ride does not.
- The frontend evaluates the event stream in `website/app/utils/cancellationPolicy.ts` and records events through the existing JSON Server `/cancellations` endpoint.
- Cancellation records include the user ID and role, ride ID, reason, optional Other description, optional driver evidence data URL, and timestamp.
- Restriction fields are stored on the matching `/users/:id` record: `consecutiveCancellations`, `isRestricted`, `restrictionReason`, `restrictionStartedAt`, and `restrictionExpiresAt` (with `bannedUntil` retained for compatibility).
- Restricted users can sign in. The frontend checks the saved expiration before passenger booking confirmation and driver online/accept actions. Eligibility returns automatically after expiry.
- Driver evidence is stored as a Base64 data URL in `cancellations`; uploads are limited to JPG/JPEG, PNG, WEBP, and 5 MB.
