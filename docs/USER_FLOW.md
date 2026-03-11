# USER_FLOW.md — TryOnFlow User Flows & Wireframes

---

## 1. New User Flow

```
Landing Page (/)
  │
  │ clicks "Get Started"
  ▼
Sign Up (/sign-up)
  │ Clerk handles email/social OAuth
  ▼
Onboarding (/onboarding)
  │
  ├── Step 1: Units
  ├── Step 2: Measurements
  └── Step 3: Profile Photo (optional)
         │
         ▼
   onboarding_complete = true
         │
         ▼
Dashboard (/dashboard)
```

---

## 2. Returning User Flow

```
Sign In (/sign-in)
  │ Clerk handles auth
  ▼
  ├── onboarding_complete = false → /onboarding
  └── onboarding_complete = true  → /dashboard
```

---

## 3. Try-On Wizard Flow

```
Dashboard
  │ clicks "Start a New Try-On"
  ▼
/tryon — Step 1: Your Photo
  ├── Upload image OR use avatar
  ├── If avatar was pre-validated in onboarding/profile, step can continue immediately
  └── Gemini validation must pass

  ▼
/tryon — Step 2: Clothing Item
  ├── Upload image / paste URL / choose wardrobe item
  └── Gemini validation must pass

  ▼
/tryon — Step 3: Review & Submit
  ├── Show selected assets
  ├── Show daily usage counter (e.g. 8/10)
  ├── Show incomplete measurement warning if needed
  └── Submit: "Try It On"
```

---

## 4. Generation Processing

```
Submit → POST /api/tryon/quick
  │ validated URLs reused when available
  │
  ▼
/tryon — Loading
  "Generating your try-on..."
  [pulse animation]
  (~5-10 seconds target)
  │
  ├── success → results page
  └── failure → inline error + retry
```

---

## 5. Results Page

```
/tryon/[jobId]
  ├── Before/after image comparison
  ├── Fit analysis card
  └── Actions:
      - Save to Wardrobe
      - Try Another Item
      - Copy Share Link
```

---

## 6. Dashboard

```
/dashboard
  ├── Start new try-on CTA
  ├── Daily usage: 6/10
  └── Recent try-on history cards
```

---

## 7. Wardrobe

```
/wardrobe
  ├── Saved item grid
  ├── Category filters
  └── Edit/Delete actions per item
```

---

## 8. Profile

```
/profile
  ├── Avatar photo update
  ├── Measurements and units update
  └── Delete account (danger zone)
```

---

## 9. Navigation Structure

```
Navbar (authenticated)
  Logo → /dashboard
  Try On → /tryon
  Wardrobe → /wardrobe
  Profile → /profile
  Sign Out

Navbar (unauthenticated)
  Sign In → /sign-in
  Get Started → /sign-up
```
