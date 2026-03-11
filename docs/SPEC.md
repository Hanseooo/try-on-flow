# SPEC.md — TryOnFlow Feature Specification

## Overview

TryOnFlow is a virtual clothing try-on web app. Users upload a photo of themselves along with a clothing item image, then receive a visual composite showing how the item looks on them — powered by Gemini 2.5 Flash Image.

---

## 1. Authentication

### 1.1 Sign Up
- Email/password and social OAuth (Google, GitHub) via Clerk
- On successful sign-up, redirect to `/onboarding`

### 1.2 Sign In
- Email/password and social OAuth via Clerk
- On successful sign-in:
  - If `onboarding_complete = false` → redirect `/onboarding`
  - If `onboarding_complete = true` → redirect `/dashboard`

### 1.3 Sign Out
- Available from navbar dropdown
- Redirects to `/`

### 1.4 Clerk Webhook
- `user.created` → insert row into `users` table
- `user.deleted` → cascade delete all user data (avatars, jobs, wardrobe, blobs)

---

## 2. Onboarding

Triggered after first sign-up. Three steps with a progress indicator.

### Step 1 — Units Preference
- Height unit: `cm` | `ft+in` | `in`
- Weight unit: `kg` | `lbs`
- Persisted immediately, used throughout app

### Step 2 — Measurements
- Required: height, weight
- Optional: chest, waist, hips (in selected unit)
- Body type selector: `slim` | `athletic` | `average` | `plus`
- Skip button available — marks fields as empty, onboarding still completes

### Step 3 — Profile Photo (Avatar)
- Upload a photo to be used as the default try-on photo
- Stored in Vercel Blob, URL saved to `avatars` table
- Avatar photo is validated during onboarding/profile upload and cached for reuse in `/tryon`
- Skippable — user must upload a fresh photo each try-on if skipped
- On complete: set `onboarding_complete = true`, redirect `/dashboard`

---

## 3. Avatar

### 3.1 Single Avatar (v1)
- Each user has one avatar named "Me" created during onboarding
- Avatar stores: name, image URL, all measurements
- Schema is designed to support multiple avatars in future (see DATABASE.md)

### 3.2 Edit Avatar
- Available from `/profile`
- User can update photo, measurements, body type, units at any time
- Re-uploading photo replaces the existing Vercel Blob file

---

## 4. Try-On Wizard

Route: `/tryon`

Three-step wizard with a persistent step indicator. Each step validates before advancing.

### Step 1 — Your Photo
- Option A: Upload a new photo (JPG, PNG, WebP, max 5MB)
- Option B: Use saved avatar photo (shown as a thumbnail if exists)
- If the saved avatar is already validated, Step 1 can continue immediately without re-validating
- On upload or selection, Gemini validates the image:
  - Human must be visible
  - Upper body or full body visible (not face-only)
  - Reasonably lit, not severely blurred
  - No explicit or inappropriate content
- Validation result shown inline — specific error message if invalid
- Cannot advance until image passes validation

### Step 2 — Clothing Item
- Option A: Upload image (JPG, PNG, WebP, max 5MB)
- Option B: Paste a direct image URL
  - Validated server-side: URL reachable, returns image MIME type
- Option C: Pick from Wardrobe (shown only if user has saved items)
- Optional metadata fields:
  - Name (text)
  - Category: `top` | `bottom` | `dress` | `outerwear`
  - Size (free text: S, M, L, XL, 32, etc.)
  - Dimensions (chest, length, sleeve — in user's unit preference)
- Gemini validates the image:
  - Single clothing item visible
  - Item not already on a person
  - Reasonably clear and unobstructed
  - No explicit content
- Duplicate URL soft-warning: "You may have saved this item already"
- Cannot advance until image passes validation

### Step 3 — Review & Submit
- Confirm selected person image and clothing item
- Generation speed target: ~5-10 seconds on normal load
- Usage counter shown: e.g. `8/10 remaining today`
- If daily limit reached, submit is disabled with reset time shown
- If measurements were skipped during onboarding, a warning banner shows:
  > "Your measurements are incomplete. Fit analysis will be generic."
- Submit button: "Try It On →"

---

## 5. Try-On Processing

### 5.1 Try-On Generation
- POST `/api/tryon/quick`
- Validated image URLs are reused directly; local files are uploaded once
- Gemini 2.5 Flash Image called with person image, clothing image, and measurements context
- Prompt instructs Gemini to: composite the garment onto the person AND return fit analysis JSON
- Job saved to `try_on_jobs` with `status: done` on success
- Response returns `{ resultImageUrl, fitAnalysis }` directly

### 5.2 Loading States
- Subtle pulse animation + "Generating your try-on..."

---

## 6. Results Page

Route: `/tryon/[jobId]`

### Layout
- Side-by-side comparison: original photo | try-on result
- On mobile: stacked vertically, result on top

### Fit Analysis Card
Displayed below or beside the images:
```
Fit:        Slightly loose on shoulders
Length:     True to size
Suggestion: Size down for a more fitted look
Style tip:  Pairs well with slim-fit jeans and white sneakers
```

### Actions
- Save to Wardrobe — saves clothing item (if not already saved)
- Try Another Item — returns to wizard Step 2 with same person photo
- Copy Share Link — copies `/tryon/[jobId]` URL to clipboard (viewer must be logged in)

---

## 7. Wardrobe

Route: `/wardrobe`

- Grid of saved clothing items (cards with image thumbnail, name, category, size)
- Filter by category: All | Tops | Bottoms | Dresses | Outerwear
- Each card has: Edit (name, size, tags) and Delete actions
- Max 20 items — when full, inline error on save prompts deletion of old items
- Empty state: "Save items from your try-on results to reuse them here"

---

## 8. Dashboard

Route: `/dashboard`

- "Start a New Try-On" CTA button (prominent, top of page)
- Today's usage counter: `⚡ 6/10 today`
- Grid of past try-on jobs (most recent first)
  - Each card: result image thumbnail, clothing item name, mode badge, date
  - Click → opens `/tryon/[jobId]`
  - Delete job (with confirmation)
- Max 50 jobs stored — when full, oldest failed jobs deleted first, then user warned
- Empty state: friendly illustration + "Try your first outfit →" CTA

---

## 9. Profile

Route: `/profile`

- Edit avatar name, photo, height, weight, body type, chest, waist, hips
- Change unit preferences (re-displays all values in new unit)
- Danger zone: Delete account (confirmation modal, cascades all data)

---

## 10. Landing Page

Route: `/` (unauthenticated)

Sections:
1. Navbar — logo, Sign In, Get Started CTA
2. Hero — headline, subtext, CTA button, demo image/screenshot
3. How It Works — 3 steps: Upload yourself → Pick a garment → See the fit
4. Why It Works — Gemini-powered image generation and fit analysis
5. Supported Categories — Tops, Bottoms, Dresses, Outerwear
6. Footer — minimal

---

## 11. Limits & Quotas

| Resource | Limit |
|---|---|
| Try-ons per day | 10 |
| Wardrobe items | 20 |
| Saved try-on jobs | 50 |
| Image upload size | 5MB |
| Image min dimensions | 300×300px |
| Image formats | JPG, PNG, WebP |

Quota accounting note:
- Daily try-on count increments on successful generation.

---

## 12. Notifications & Feedback

- Toast notifications for: save success, delete confirmation, copy link, errors
- Inline validation errors on wizard steps (not toast)
- Usage counter shown on submit step (Step 3)
- Warning banner if measurements incomplete
