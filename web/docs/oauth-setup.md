# Google & Facebook Sign-In Setup

The app code is already fully wired for both — `signInWithOAuth({ provider: "google" | "facebook" })` is called
from `src/app/(auth)/signin/page.tsx` and `src/app/(auth)/signup/page.tsx`, and `src/app/auth/callback/route.ts`
already exchanges the returned code for a session. Nothing left to build in code. What's below is entirely
external account setup + Supabase Dashboard configuration.

Your Supabase callback URL (needed by both providers below):
`https://lwoumcvbqvpvjxzbmysh.supabase.co/auth/v1/callback`

## Google

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a project (or pick an existing one).
2. **APIs & Services → OAuth consent screen**: choose "External", fill in app name ("Loksewa Plus"), support email,
   and add your production domain once you have one. You can start in "Testing" mode with your own email as a
   test user, then publish later.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**
   - Authorized redirect URIs: add the Supabase callback URL above
   - Save — you'll get a **Client ID** and **Client Secret**.
4. In **Supabase Dashboard → Authentication → Providers → Google**: toggle it on, paste the Client ID and Client
   Secret, save.

## Facebook

1. Go to [Facebook for Developers](https://developers.facebook.com/) → **My Apps → Create App** → choose
   "Consumer" or "Authenticate and request data from users with Facebook Login" as the use case.
2. Add the **Facebook Login** product to the app.
3. **Facebook Login → Settings**: add the Supabase callback URL above to "Valid OAuth Redirect URIs".
4. **App Settings → Basic**: copy the **App ID** and **App Secret**.
5. In **Supabase Dashboard → Authentication → Providers → Facebook**: toggle it on, paste the App ID and App
   Secret, save.
6. Facebook apps start in "Development mode" (only you and added testers can log in). Submit for App Review
   with the `public_profile` and `email` permissions before opening it to real users.

## Verifying

Once both are configured, the existing "Continue with Google" / "Continue with Facebook" buttons on `/signin`
and `/signup` will work immediately — no redeploy or code change needed, since the app already calls the real
flow and just needs the provider enabled on Supabase's side.
