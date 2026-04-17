# Indian Thali Tracker — Setup Guide

## Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go app on your phone (iOS / Android)

---

## 1. Install dependencies
```bash
cd demo_food_app
npm install
```

---

## 2. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In the SQL Editor, run the entire contents of `supabase/schema.sql`.
3. Go to **Storage → New bucket**, name it `meal-photos`, set it to **Public**.
4. In Storage → Policies, add:
   - INSERT policy for `authenticated` users
   - SELECT policy for `public` (anon) reads
5. Copy your **Project URL** and **anon key** from Settings → API.

---

## 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

---

## 4. Run the app
```bash
npm start
```

Scan the QR code with Expo Go.

---

## 5. Create a Verifier account (Option B)

Since the signup screen only creates `user` accounts, create verifiers manually:

**Option A — Supabase Dashboard:**
1. Auth → Users → Invite User (enters email/password)
2. After they sign up, go to Table Editor → `users` table and change their `role` to `verifier`

**Option B — SQL:**
```sql
update public.users set role = 'verifier' where email = 'verifier@example.com';
```

---

## Screens at a glance

### User
| Screen | Description |
|---|---|
| Login / Signup | Auth with role = user |
| Home (Today) | 3 meal slots with status badges |
| Upload Meal | Photo + note, submits to review queue |
| History | All past meals sorted newest first |
| Meal Detail | Full nutrition breakdown after review |
| Profile | Edit personal details, sign out |

### Verifier
| Screen | Description |
|---|---|
| Review Queue | Pending meals sorted oldest-first, urgent >20h flagged red |
| Review Screen | Photo + add items + weight → approve |
| Reviewed | Past reviews |
| Profile | Sign out |

---

## Architecture

```
App.js  ─── registers push token, sets up notification handlers
  └── AuthProvider  (AuthContext.js)
        └── AppNavigator
              ├── Auth stack  (Login, Signup, ForgotPassword)
              ├── User stack  (UserTabs + UploadMeal modal + MealDetail)
              └── Verifier stack  (VerifierTabs + Review + MealDetailVerifier)
```

## Supabase tables

| Table | Purpose |
|---|---|
| `users` | Profile + role |
| `food_items` | Master list of Indian foods with per-100g nutrition |
| `meals` | One row per uploaded meal photo |
| `meal_items` | Items identified by verifier, with calculated nutrition |
| `push_tokens` | Expo push tokens for notifications |
