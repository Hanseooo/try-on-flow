# EDGE_CASES.md — TryOnFlow Limits & Error Handling

---

## 1. Image Upload & Validation

### Client-Side Checks (before any upload)

| Check | Condition | Error Message |
|---|---|---|
| File type | Not JPG, PNG, or WebP | "Please upload a JPG, PNG, or WebP image." |
| File size | > 5MB | "Image must be under 5MB." |
| Dimensions | < 300×300px | "Image is too small. Use a clearer, larger photo." |

### Server-Side Gemini Validation — Person Photo

| Condition | Error Message Shown |
|---|---|
| No human visible | "We couldn't detect a person in this photo. Please use a photo where you're clearly visible." |
| Face only (no body) | "Please use a photo that shows at least your upper body." |
| Too blurry or dark | "This photo is too blurry or dark. Try a clearer, well-lit photo." |
| Inappropriate content | "This image can't be used. Please upload an appropriate photo." |
| Gemini API error | "Photo validation failed. Please try again." |

### Server-Side Gemini Validation — Clothing Item

| Condition | Error Message Shown |
|---|---|
| No clothing item detected | "We couldn't detect a clothing item. Please upload a clear image of a single garment." |
| Multiple items / full outfit | "Please upload an image of a single clothing item." |
| Item already on a person | "For best results, use a flat lay or mannequin image — not a photo of someone wearing it." |
| Inappropriate content | "This image can't be used." |
| Gemini API error | "Clothing validation failed. Please try again." |

### Clothing URL Input

| Condition | Error Message Shown |
|---|---|
| URL unreachable | "This URL couldn't be reached. Check the link and try again." |
| URL does not return an image | "This link doesn't point to an image. Paste a direct image URL (ending in .jpg, .png, etc.)." |
| URL returns image > 5MB | "The image at this URL is too large (max 5MB)." |
| URL host rejects `HEAD` | Fallback to `GET` preflight before rejecting |
| Duplicate URL (soft warning) | "You may have already saved an item with this URL." (non-blocking) |

---

## 2. Daily Usage Limits

### Limits

| Mode | Daily Limit | Reset |
|---|---|---|
| Try-on (Gemini) | 10 per user | Midnight (UTC) |

### UI Handling

- Usage counter shown on submit step: e.g. `✅ 8/10 remaining today`
- At 1 remaining: `⚠️ 1/10 remaining today`
- At 0 remaining: submit action is disabled
  - Message: `🚫 Daily limit reached (0/10) — Resets at midnight`
- If limit is hit via API (race condition): return `{ error: "daily_limit_reached" }` → toast: "You've reached your daily try-on limit."
- Quota increments after successful generation.

---

## 3. Gemini Generation Failures

### Gemini Timeout / Slow Response

- If generation exceeds server timeout, request fails with user-safe error
- UI shows:
  ```
  ❌ Try-on failed
  Generation timed out. Please try again.
  [ Try Again ]
  ```

### Gemini Returns Error Response

- API returns normalized error payload
- UI shows inline/banner error and keeps current wizard selections

### Gemini Returns Low-Quality or Malformed Output

- If response is missing expected fields, fallback to result image without fit analysis
- If image output is malformed/unusable, mark job failed and show retry

### User Closes Tab During Generation

- In-flight request is interrupted client-side
- User can retry from wizard with same selections

---

## 4. Storage Limits

### Wardrobe Full (20 items)

Triggered on save attempt when user already has 20 clothing items.

- API returns `{ error: "wardrobe_full" }`
- Inline error shown: "Your wardrobe is full (20/20). Delete an item to save a new one."
- Redirects user attention to `/wardrobe` to manage items

### Try-On History Full (50 active jobs)

Triggered on job creation attempt.

Auto-cleanup order before rejecting:
1. Delete oldest `failed` jobs (soft delete)
2. If still full after cleanup, show warning toast: "Your history is full. Older failed try-ons were removed to make space."
3. If 50 are all successful: "Your history is full (50/50). Delete old try-ons from your dashboard to continue."

Current behavior:
- Cleanup of oldest failed jobs runs before rejecting new job creation.

---

## 5. Authentication & Session Edge Cases

| Scenario | Handling |
|---|---|
| Session expires mid-wizard | Clerk auto-refreshes tokens silently in most cases |
| True session expiry (long idle) | Redirect to `/sign-in?redirect_url=/tryon` — wizard state is lost |
| Accessing another user's job URL | API checks `job.user_id === currentUser.id`; returns 403 → "You don't have access to this try-on." |
| Clerk webhook `user.deleted` fails | Retry via Clerk's webhook retry policy; log failure for manual cleanup |
| User deletes account | Confirmation modal required; cascade deletes all Turso rows and Vercel Blob files |

---

## 6. Onboarding Edge Cases

| Scenario | Handling |
|---|---|
| User skips measurements | `height`, `weight` are null; try-on proceeds with generic fit analysis |
| User skips profile photo | `avatar.image_url` is null; user must upload fresh photo on every try-on |
| User skips entire onboarding | `onboarding_complete` still set to true after hitting "Skip" on final step |
| User navigates away mid-onboarding | Progress is not saved; restarted from Step 1 on return (data not yet persisted until final step) |
| User tries to access /tryon before onboarding | Middleware redirects to `/onboarding` |

---

## 7. Gemini API Failures

| Scenario | Handling |
|---|---|
| 429 Rate limit hit | Retry after 2s (once); if still 429, show: "AI is busy right now. Please try again in a moment." |
| 500 / unexpected error | Show: "Something went wrong with AI validation. Please try again." |
| Response missing expected fields | Fallback: skip fit analysis, show result image with message: "Fit analysis unavailable for this try-on." |
| Gemini returns malformed image | Mark job failed, show error with retry option |

---

## 8. Vercel Blob Failures

| Scenario | Handling |
|---|---|
| Upload fails (network) | Retry once automatically; if still failing, show: "Image upload failed. Check your connection and try again." |
| Blob URL unreachable on results page | Show broken image placeholder with: "Result image unavailable." |
| Blob quota approaching | Not handled in v1 — manual monitoring required |

---

## 9. General UX Guardrails

| Scenario | Handling |
|---|---|
| Double-submit (clicking Try It On twice) | Button disabled on first click until response or error |
| Browser back during loading | Warn: "Leaving this page may cancel your try-on." |
| Invalid file type drag-and-dropped | Show inline error in upload zone, do not accept file |
| Extremely large image dimensions | Resize to max 2048px on longest edge before uploading to Blob |
| No internet connection | Standard fetch error caught, toast: "You appear to be offline." |
