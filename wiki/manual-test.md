# 🧪 Purranormal Activity - Manual Test Cases

> **Document for LLM Tester** | Chrome Mobile
>
> Living document: when a route, a user flow or a piece of UI copy changes, update the matching cases in the same PR (see `AGENTS.md`, "Keeping docs alive").

---

## Table of Contents

1. [Test Environment](#test-environment)
2. [Functional Tests](#functional-tests)
   - [Homepage](#homepage)
   - [Explore Page](#explore-page)
   - [New Log Creation](#new-log-creation)
   - [Event Detail Page](#event-detail-page)
   - [Image Generation](#image-generation)
   - [Edit Page](#edit-page)
3. [UI/UX Tests](#uiux-tests)
4. [Edge Cases](#edge-cases)
5. [Secret & Advanced Features](#secret--advanced-features)
6. [Operator Routes](#operator-routes)

---

## Test Environment

| Parameter    | Value                                                   |
| ------------ | ------------------------------------------------------- |
| **Browser**  | Chrome Mobile                                           |
| **Viewport** | 375x667 (iPhone SE) or 390x844 (iPhone 14)              |
| **Base URL** | `https://purranormal-activity.grandekello.workers.dev/` |
| **Network**  | Also test with "Slow 3G" throttling                     |

---

## Functional Tests

### Homepage

#### TC-HOME-001: Homepage Load

| Field               | Value                                                                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                                             |
| **Prerequisites**   | None                                                                                                                                                 |
| **Steps**           | 1. Navigate to `/`                                                                                                                                   |
| **Expected Result** | - Hero section visible with title "Purranormal Activity"<br>- "Recent Supernatural Sightings" section present<br>- Event list rendered with the page |

#### TC-HOME-002: Navigation to Event Detail

| Field               | Value                                                                  |
| ------------------- | ---------------------------------------------------------------------- |
| **Priority**        | High                                                                   |
| **Prerequisites**   | At least 1 existing event                                              |
| **Steps**           | 1. Navigate to `/`<br>2. Tap on an event card                          |
| **Expected Result** | - Smooth transition to page `/{id}`<br>- Image view transition visible |

#### TC-HOME-003: Infinite Scroll

| Field               | Value                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                          |
| **Prerequisites**   | More than 18 events in database                                                                               |
| **Steps**           | 1. Navigate to `/`<br>2. Scroll down to the end of the list                                                   |
| **Expected Result** | - New events loaded automatically<br>- Loading indicator visible during fetch<br>- No duplicates among events |

---

### Explore Page

#### TC-EXPL-001: Explore Load

| Field               | Value                                                                                                                                                                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                                                                                                                                                                      |
| **Prerequisites**   | None                                                                                                                                                                                                                                                                          |
| **Steps**           | 1. Navigate to `/explore`                                                                                                                                                                                                                                                     |
| **Expected Result** | - Title "Paranormal Archives" visible<br>- Filters loaded (Search, Sort By, Time Range)<br>- Category selector present<br>- "Sightings" heading with a count ("N sightings found.", or "Showing the first 10. Narrow the search to find the others.")<br>- Event list visible |

#### TC-EXPL-002: Search by Text

| Field               | Value                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                                    |
| **Prerequisites**   | Existing events with different titles                                                                                   |
| **Steps**           | 1. Navigate to `/explore`<br>2. Type "magic" in the "Search Mysteries" field                                            |
| **Expected Result** | - List filtered ~400ms after typing stops<br>- Only events containing "magic" visible<br>- URL updated with query param |

#### TC-EXPL-003: Sorting

| Field               | Value                                                                         |
| ------------------- | ----------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                        |
| **Prerequisites**   | At least 3 events                                                             |
| **Steps**           | 1. Navigate to `/explore`<br>2. Select "Oldest First" from "Sort By" dropdown |
| **Expected Result** | - Events reordered from oldest to newest<br>- Order verifiable by dates       |

#### TC-EXPL-004: Time Range Filter

| Field               | Value                                                                         |
| ------------------- | ----------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                        |
| **Prerequisites**   | Events created in different periods                                           |
| **Steps**           | 1. Navigate to `/explore`<br>2. Select "Past Week" from "Time Range" dropdown |
| **Expected Result** | - Only events from the last week visible<br>- If no events, show empty state  |

#### TC-EXPL-005: Category Filter

| Field               | Value                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Priority**        | High                                                                                                                                       |
| **Prerequisites**   | Events with different categories                                                                                                           |
| **Steps**           | 1. Navigate to `/explore`<br>2. Tap on a category icon in the selector                                                                     |
| **Expected Result** | - Category highlighted as selected (screen reader: the category name, "pressed")<br>- List filtered to show only events with that category |

#### TC-EXPL-006: Filter Combination

| Field               | Value                                                                                              |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                               |
| **Prerequisites**   | Varied dataset                                                                                     |
| **Steps**           | 1. Navigate to `/explore`<br>2. Type search text<br>3. Select "Past Month"<br>4. Select a category |
| **Expected Result** | - All filters applied simultaneously<br>- Results consistent with all criteria                     |

#### TC-EXPL-007: No Results

| Field               | Value                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                          |
| **Prerequisites**   | None                                                                                                            |
| **Steps**           | 1. Navigate to `/explore`<br>2. Search "zzzzzzzzz123456789"                                                     |
| **Expected Result** | - Message "No Mystical Mischief Found" with a hint to widen the filters<br>- Graceful UI, not a technical error |

---

### New Log Creation

#### TC-NEW-001: Access New Log Page

| Field               | Value                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                                                                                    |
| **Prerequisites**   | None                                                                                                                                                                                        |
| **Steps**           | 1. Navigate to `/new`                                                                                                                                                                       |
| **Expected Result** | - Title "Record New Purranormal Activity" visible<br>- "Step 1 of 3 · Describe the mischief"<br>- A note that saving needs the Secret<br>- "What happened?" textarea<br>- Button "Continue" |

#### TC-NEW-002: Submit Valid Description (Happy Path)

| Field               | Value                                                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                                                |
| **Prerequisites**   | None                                                                                                                                                    |
| **Steps**           | 1. Navigate to `/new`<br>2. Enter description: "The kitten levitated the food bowl while the chick watched in terror from its bed"<br>3. Tap "Continue" |
| **Expected Result** | - "Conjuring a few questions…" while waiting<br>- "Step 2 of 3 · A few questions", focus moves to that heading<br>- AI-generated questions visible      |

#### TC-NEW-003: Answer Questions and Submit

| Field               | Value                                                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Priority**        | Critical                                                                                                                                                                                                                                   |
| **Prerequisites**   | TC-NEW-002 completed                                                                                                                                                                                                                       |
| **Steps**           | 1. Answer all questions by selecting options<br>2. Enter the correct secret<br>3. Tap "Save event"                                                                                                                                         |
| **Expected Result** | - Loading during processing<br>- "Step 3 of 3 · Saved to the diary" with "Log saved!" and a note that the cover arrives in a few minutes<br>- Success image visible<br>- Magical sound played<br>- "Home" and "View log" buttons available |

#### TC-NEW-004: Remove Question

| Field               | Value                                                                       |
| ------------------- | --------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                      |
| **Prerequisites**   | Being on step 2 ("A few questions")                                         |
| **Steps**           | 1. Tap the X button on a question (screen reader: "Skip question: …")       |
| **Expected Result** | - Question removed from list<br>- Form still valid with remaining questions |

#### TC-NEW-005: "Other" Option

| Field               | Value                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                    |
| **Prerequisites**   | Being on step 2 ("A few questions")                                                                       |
| **Steps**           | 1. Select "Other" for a question<br>2. Type custom text in the appearing area                             |
| **Expected Result** | - Textarea appears under "Other" option<br>- Character counter visible<br>- 150 character limit respected |

#### TC-NEW-006: Go Back

| Field               | Value                                                                   |
| ------------------- | ----------------------------------------------------------------------- |
| **Priority**        | Medium                                                                  |
| **Prerequisites**   | Being on step 2 ("A few questions")                                     |
| **Steps**           | 1. Tap "Back"                                                           |
| **Expected Result** | - Return to initial screen<br>- Original description preserved in field |

---

### Event Detail Page

#### TC-DET-001: View Detail

| Field               | Value                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                      |
| **Prerequisites**   | At least 1 existing event                                                                                                     |
| **Steps**           | 1. Navigate to `/{id}` (e.g., `/1`)                                                                                           |
| **Expected Result** | - Event title visible with glow animation<br>- Generated image loaded<br>- Full description<br>- Categories with icons/badges |

#### TC-DET-002: Non-Existent Event

| Field               | Value                                               |
| ------------------- | --------------------------------------------------- |
| **Priority**        | High                                                |
| **Prerequisites**   | None                                                |
| **Steps**           | 1. Navigate to `/999999`                            |
| **Expected Result** | - Custom 404 page<br>- Design consistent with theme |

#### TC-DET-003: Notification Button

| Field               | Value                                                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Low                                                                                                                                                                                 |
| **Prerequisites**   | Existing event                                                                                                                                                                      |
| **Steps**           | 1. Navigate to `/{id}`<br>2. Tap "Send Notification"<br>3. Enter a wrong secret, tap "Send"<br>4. Enter the correct secret, tap "Send"                                              |
| **Expected Result** | - A modal asks for the secret before anything is sent<br>- Step 3: the error shows under the secret field, nothing is sent<br>- Step 4: success or failure result in the same modal |

---

### Image Generation

#### TC-IMG-001: Image Appears Without Reload

| Field               | Value                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                                     |
| **Prerequisites**   | Just created a new log (status `Created`)                                                                                    |
| **Steps**           | 1. Open `/{id}` for the new log<br>2. Wait without reloading                                                                 |
| **Expected Result** | - Loading overlay visible while generating<br>- Generated image replaces it on its own (polling every 3s, then 6s, then 12s) |

#### TC-IMG-002: Polling Stops

| Field               | Value                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| **Priority**        | Low                                                                                              |
| **Prerequisites**   | A log stuck in `Created` (e.g. queue paused)                                                     |
| **Steps**           | 1. Open `/{id}`<br>2. Wait ~4 minutes                                                            |
| **Expected Result** | - Polling stops after ~3.5 minutes (30 polls)<br>- No error, overlay stays until a manual reload |

#### TC-IMG-003: Generation Error State

| Field               | Value                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                                       |
| **Prerequisites**   | A log with status `Error`                                                                                                    |
| **Steps**           | 1. Open `/{id}`                                                                                                              |
| **Expected Result** | - The "bug" fallback image is shown<br>- No loading overlay<br>- `/{id}/edit` shows "The cover spell failed" with the reason |

---

### Edit Page

#### TC-EDIT-001: Save Changes

| Field               | Value                                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                |
| **Prerequisites**   | Existing event                                                                                      |
| **Steps**           | 1. Open `/{id}/edit`<br>2. Change the title<br>3. Enter the correct secret<br>4. Tap "Save Changes" |
| **Expected Result** | - Change saved<br>- New title visible on `/{id}`                                                    |

#### TC-EDIT-002: Wrong Secret on Save

| Field               | Value                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------ |
| **Priority**        | High                                                                                       |
| **Prerequisites**   | Existing event                                                                             |
| **Steps**           | 1. Open `/{id}/edit`<br>2. Change the title<br>3. Enter a wrong secret, tap "Save Changes" |
| **Expected Result** | - Error "The secret password is incorrect…" shown<br>- Nothing saved                       |

#### TC-EDIT-003: Image Description Change Regenerates

| Field               | Value                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------ |
| **Priority**        | Medium                                                                                     |
| **Prerequisites**   | Existing event with an image                                                               |
| **Steps**           | 1. Open `/{id}/edit`<br>2. Change "Cover description"<br>3. Enter the correct secret, save |
| **Expected Result** | - Event goes back to the generating overlay<br>- A new image appears (TC-IMG-001)          |

#### TC-EDIT-004: Delete Event

| Field               | Value                                                                                                                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                                                                                                                                      |
| **Prerequisites**   | A throwaway event                                                                                                                                                                                                         |
| **Steps**           | 1. Open `/{id}/edit`<br>2. Enter the correct secret<br>3. Tap "Delete", then "Yes, delete forever"                                                                                                                        |
| **Expected Result** | - First tap only asks: "Keep it" / "Yes, delete forever" and "This removes the event and its cover for good."<br>- After confirming: redirect to `/`<br>- Event gone from home and `/explore`; `/{id}` shows the 404 page |

#### TC-EDIT-007: Labelled Fields

| Field               | Value                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                                           |
| **Prerequisites**   | Existing event                                                                                                                   |
| **Steps**           | 1. Open `/{id}/edit`                                                                                                             |
| **Expected Result** | - Visible labels "Title", "Story", "Cover description" (with "Change it and save to paint a new cover."), "Categories", "Secret" |

#### TC-EDIT-005: Cover Upload

| Field               | Value                                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                                                                                                                                                                                                                                                                     |
| **Prerequisites**   | Existing event                                                                                                                                                                                                                                                                                                                                             |
| **Steps**           | 1. Open `/{id}/edit`<br>2. Tap the refresh icon at the bottom-right of the cover (aria-label "Update image") with the secret empty<br>3. Desktop only (the mobile picker offers images only): enter the correct secret, tap the icon, pick a non-image file<br>4. Tap the icon again, pick an image over 5 MB<br>5. Tap the icon again, pick a valid image |
| **Expected Result** | - Step 2: "Enter the secret first"<br>- Step 3: "File must be an image"<br>- Step 4: "File is too large (max 5 MB)"<br>- Step 5: new cover visible                                                                                                                                                                                                         |

#### TC-EDIT-006: Rate Limit on Secret

| Field               | Value                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Low                                                                                                                                 |
| **Prerequisites**   | None                                                                                                                                |
| **Steps**           | 1. Submit a wrong secret 11 times within a minute (any secret-gated form)                                                           |
| **Expected Result** | - Around the 11th try (the limit is approximate, per Cloudflare location): "Too many attempts. Please wait a minute and try again." |

---

## UI/UX Tests

### TC-UX-001: Mobile Responsive Layout

| Field        | Value                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority** | Critical                                                                                                                                              |
| **Verify**   | - No horizontal overflow on 375px viewport<br>- Text readable without zoom<br>- Touch-friendly buttons (min 44x44px)<br>- Adequate padding from edges |

### TC-UX-002: Animations

| Field        | Value                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority** | Medium                                                                                                                                                                                                                                                                                  |
| **Verify**   | - Animated sparkles, fog and blinking eyes in the background<br>- Soft "magical-glow" on page titles; title letters never blur, fade or drift<br>- Smooth page transitions<br>- Hover/tap states on buttons<br>- With the OS "Reduce motion" setting on, all decorative animation stops |

### TC-UX-003: Loading States

| Field        | Value                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Priority** | High                                                                                                                                                                                                                                                                     |
| **Verify**   | - Skeleton loaders during loads<br>- Spinner or indicator during submit; full-page waits show "Summoning the spirits…"<br>- No "flash" of empty content<br>- Screen reader: infinite scroll announces "Loading more sightings…" and, at the end, "All sightings loaded." |

### TC-UX-004: Visual Theme

| Field        | Value                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority** | Medium                                                                                                                                                                                                                                                                                                     |
| **Verify**   | - Consistent night-sky colors (deep purples, black, glowing white/pink accents)<br>- Cards and panels are opaque "pages" with soft shadows, no coloured glow around them<br>- Titles use the storybook serif (Grenze), body text the sans (Atkinson Hyperlegible Next)<br>- Icons visible and recognizable |

### TC-UX-005: Basic Accessibility

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority** | Medium                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **Verify**   | - Sufficient text contrast<br>- Labels associated with form fields; an error is read out with its field<br>- Focus visible on interactive elements<br>- Pinch zoom works; layout holds at 200% zoom<br>- First Tab shows "Skip to content"<br>- Menu: Tab skips its links while closed; Escape, a tap outside or a navigation closes it; the current page is highlighted<br>- Dialogs keep focus inside and close with Escape |

---

## Edge Cases

### Input Validation

#### TC-EDGE-001: Empty Description

| Field               | Value                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                                            |
| **Steps**           | 1. Navigate to `/new`<br>2. Leave description empty<br>3. Tap "Continue"                                            |
| **Expected Result** | - Inline error message visible<br>- Form NOT submitted<br>- Message: "Please describe what mystical event occurred" |

#### TC-EDGE-002: Description Too Short

| Field               | Value                                                              |
| ------------------- | ------------------------------------------------------------------ |
| **Priority**        | High                                                               |
| **Steps**           | 1. Navigate to `/new`<br>2. Enter only spaces<br>3. Tap "Continue" |
| **Expected Result** | - Validation error shown<br>- Form NOT submitted                   |

#### TC-EDGE-003: Description At Max Limit

| Field               | Value                                                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                            |
| **Steps**           | 1. Navigate to `/new`<br>2. Enter 1000 characters, then one more<br>3. Watch the counter "X characters left"      |
| **Expected Result** | - Counter turns orange below 100 left and shows 0 at the limit<br>- The field accepts no character past the limit |

#### TC-EDGE-004: Wrong Secret

| Field               | Value                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Priority**        | Critical                                                                                             |
| **Steps**           | 1. Complete description and questions<br>2. Enter wrong secret: "password123"<br>3. Tap "Save event" |
| **Expected Result** | - Error shown under secret field<br>- Log NOT saved<br>- Ability to retry                            |

#### TC-EDGE-005: Empty Secret

| Field               | Value                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                  |
| **Steps**           | 1. Complete description and questions<br>2. Leave secret empty<br>3. Tap "Save event" |
| **Expected Result** | - Validation error<br>- Secret entry required                                         |

#### TC-EDGE-006: "Other" Text Too Long

| Field               | Value                                                                            |
| ------------------- | -------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                           |
| **Steps**           | 1. Select "Other" for a question<br>2. Attempt to enter more than 150 characters |
| **Expected Result** | - Counter reaches "0 characters left"<br>- Input blocked at 150 characters       |

#### TC-EDGE-007: No Answer Selected

| Field               | Value                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                 |
| **Steps**           | 1. Reach questions section<br>2. DO NOT answer some questions<br>3. Verify "Save event" button state |
| **Expected Result** | - "Save event" button disabled<br>- Hint "Answer or skip every question to save." under it           |

### Network & Performance

#### TC-EDGE-008: Slow Connection

| Field               | Value                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                          |
| **Steps**           | 1. Enable "Slow 3G" throttling<br>2. Submit new log                                             |
| **Expected Result** | - Loading visible during wait<br>- No premature timeout<br>- Operation completed (even if slow) |

#### TC-EDGE-009: Disconnection During Submit

| Field               | Value                                                                                                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                                                                                                                                                                                                               |
| **Steps**           | 1. Tap "Continue"<br>2. Disable network during loading                                                                                                                                                                                                                             |
| **Expected Result** | - User-friendly error shown<br>- Message: "Unable to connect to the server..." (during "Save event" instead: "Unable to save the event. Please check your connection and try again.")<br>- Error shown inline above the button (no dialog); on step 1 the button reads "Try again" |

#### TC-EDGE-010: Double Tap Submit

| Field               | Value                                                                                |
| ------------------- | ------------------------------------------------------------------------------------ |
| **Priority**        | High                                                                                 |
| **Steps**           | 1. Tap quickly 2 times on "Save event"                                               |
| **Expected Result** | - Only 1 request sent<br>- Button disabled during loading<br>- No duplicates created |

### Navigation & State

#### TC-EDGE-011: Refresh During Creation

| Field               | Value                                                           |
| ------------------- | --------------------------------------------------------------- |
| **Priority**        | Medium                                                          |
| **Steps**           | 1. Reach questions section<br>2. Pull-to-refresh or reload page |
| **Expected Result** | - Return to initial screen<br>- No crash<br>- Form reset        |

#### TC-EDGE-012: Browser Back During Flow

| Field               | Value                                                                   |
| ------------------- | ----------------------------------------------------------------------- |
| **Priority**        | Medium                                                                  |
| **Steps**           | 1. Be in questions section<br>2. Use browser back (not app Back button) |
| **Expected Result** | - Navigation handled correctly<br>- No inconsistent state               |

#### TC-EDGE-013: Direct URL to Non-Existent Page

| Field               | Value                                              |
| ------------------- | -------------------------------------------------- |
| **Priority**        | Medium                                             |
| **Steps**           | 1. Navigate to `/page-that-does-not-exist`         |
| **Expected Result** | - Custom 404 page<br>- Style consistent with theme |

### Explore Edge Cases

#### TC-EDGE-014: Special Characters in Search

| Field               | Value                                                                                    |
| ------------------- | ---------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                   |
| **Steps**           | 1. Search `<script>alert('xss')</script>`                                                |
| **Expected Result** | - No script execution<br>- Text treated as normal string<br>- No results or safe results |

#### TC-EDGE-015: Search with Emoji

| Field               | Value                                                         |
| ------------------- | ------------------------------------------------------------- |
| **Priority**        | Low                                                           |
| **Steps**           | 1. Search "🐱 magic"                                          |
| **Expected Result** | - Search executed without errors<br>- Emoji handled correctly |

#### TC-EDGE-016: Filters Preserved in URL

| Field               | Value                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| **Priority**        | Medium                                                                |
| **Steps**           | 1. Set filters on `/explore`<br>2. Copy URL<br>3. Open URL in new tab |
| **Expected Result** | - Filters reapplied automatically<br>- State consistent with URL      |

---

## Secret & Advanced Features

#### TC-ADV-001: Secret Edit Mode Access (Easter Egg)

| Field               | Value                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------- |
| **Priority**        | Low (Hidden Feature)                                                                   |
| **Prerequisites**   | Detail page open                                                                       |
| **Steps**           | 1. Tap the event image in the detail view 5 times                                      |
| **Expected Result** | - Navigates to `/{id}/edit`<br>- Edit form shows a Secret field (no login)             |
| **Notes**           | `components/events/EventImage.tsx` counts clicks, then `navigate({ to: '/$id/edit' })` |

#### TC-ADV-002: "Magical Loading" Overlay (Generation Pending)

| Field               | Value                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Priority**        | High                                                                                                                                                   |
| **Prerequisites**   | Just created a new log (Status `Created`)                                                                                                              |
| **Steps**           | 1. Complete log creation<br>2. Tap "View log"<br>3. Observe image                                                                                      |
| **Expected Result** | - Dark overlay with "magical" progress bar<br>- Witty texts changing every 5s (e.g., "Teaching AI to paint...")<br>- Fallback image visible underneath |
| **Notes**           | Covers the period when AI is still generating image on R2                                                                                              |

#### TC-ADV-003: Mobile Audio Autoplay Handling

| Field               | Value                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Medium                                                                                                        |
| **Prerequisites**   | Real mobile device (iOS/Android)                                                                              |
| **Steps**           | 1. Complete a new log on a phone with the sound muted or autoplay blocked<br>2. Watch the "Log saved!" screen |
| **Expected Result** | - Must not crash if browser blocks autoplay<br>- No ugly native error popup                                   |

#### TC-ADV-004: Social Preview (Telegram/WhatsApp)

| Field               | Value                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| **Priority**        | High                                                                                              |
| **Prerequisites**   | External tool (FB Debugger) or Real App                                                           |
| **Steps**           | 1. Copy link of event with generated image<br>2. Paste in Telegram chat                           |
| **Expected Result** | - Preview title "Day N - <title>" (N = id × 2)<br>- Event image visible<br>- Engaging description |
| **Notes**           | Verifies OpenGraph meta tags in route files work as specified                                     |

---

## Operator Routes

Run with curl against the base URL; `<SECRET>` is the shared secret.

#### TC-OPS-001: Enqueue Pending

| Field               | Value                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------ |
| **Priority**        | Medium                                                                                           |
| **Prerequisites**   | Some events in `Created`                                                                         |
| **Steps**           | 1. `POST /api/script` with body `{"secret":"<SECRET>"}`                                          |
| **Expected Result** | - JSON success response<br>- Up to 50 pending events (lowest ids first) get images shortly after |

#### TC-OPS-002: Retry One Event

| Field               | Value                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------ |
| **Priority**        | Medium                                                                                     |
| **Prerequisites**   | Existing event                                                                             |
| **Steps**           | 1. `POST /api/trigger/{id}` with the secret<br>2. Repeat with an unknown id                |
| **Expected Result** | - Step 1: success; event regenerates<br>- Step 2: `{ success: false, error: "not-found" }` |

#### TC-OPS-003: Wrong Method and Rate Limit

| Field               | Value                                                                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Priority**        | Low                                                                                                                                                             |
| **Prerequisites**   | None                                                                                                                                                            |
| **Steps**           | 1. `POST /api/script` with a wrong secret 11 times in a minute<br>2. `GET /api/script`                                                                          |
| **Expected Result** | - Step 1: `429` from around the 11th call (approximate limit; every call, any method, spends a token)<br>- Step 2, after a minute: `405` with an `Allow` header |
