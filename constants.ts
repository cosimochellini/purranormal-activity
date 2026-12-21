/**
 * Application-wide constants for validation, limits, and UI configuration
 */

// Character limits for form validations
export const CHARACTER_LIMITS = {
  /** Maximum characters for log titles */
  TITLE: 100,
  /** Maximum characters for log descriptions */
  DESCRIPTION: 1000,
  /**
   * Maximum characters for refinement descriptions. Same as `DESCRIPTION`:
   * step 1 feeds step 2, and step 1 is public, so every extra char is paid
   * OpenAI input from anyone.
   */
  REFINEMENT_DESCRIPTION: 1000,
  /** Maximum characters for questions in prompts */
  QUESTION: 90,
  /** Maximum characters for answers in prompts */
  ANSWER: 120,
  /** Maximum characters for generated titles */
  GENERATED_TITLE: 60,
  /** Target range (characters) for generated descriptions; max stays under the edit form's 1100 */
  GENERATED_DESCRIPTION_MIN: 700,
  GENERATED_DESCRIPTION: 950,
  /**
   * Maximum WORDS (not characters) for AI-written image prompts: ~750 chars,
   * under the edit form's 1000-char cap on `imageDescription`
   */
  IMAGE_PROMPT_WORDS: 120,
  /** Maximum characters for telegram description */
  TELEGRAM_DESCRIPTION: 500,
  /** Maximum characters for telegram link text */
  TELEGRAM_LINK: 100,
} as const

// Array limits
export const ARRAY_LIMITS = {
  /** Maximum number of follow-up answers */
  MAX_ANSWERS: 5,
  /** Minimum required items for arrays */
  MIN_REQUIRED: 1,
  /** Maximum number of questions in prompts */
  MAX_QUESTIONS: 5,
  /** Maximum number of categories to select */
  MAX_CATEGORIES: 4,
} as const

// Manual cover uploads (`uploadCover` server function)
export const UPLOAD_LIMITS = {
  /** Maximum size of a manually uploaded cover image, in bytes (5 MB) */
  MAX_BYTES: 5 * 1024 * 1024,
} as const

// UI configuration
/**
 * Language of AI-generated content (titles, descriptions, follow-up questions):
 * the storyForge prompts write Italian while the UI copy is English.
 */
export const CONTENT_LANG = 'it'

export const UI_CONFIG = {
  /** Default textarea rows for initial log form */
  TEXTAREA_ROWS_SMALL: 4,
  /** Default textarea rows for edit forms */
  TEXTAREA_ROWS_LARGE: 6,
  /** Progress calculation duration in seconds */
  PROGRESS_DURATION_SECONDS: 40,
  /** Maximum percentage value */
  MAX_PERCENTAGE: 100,
  /** Base delay between image-status polls on a pending log's detail page */
  POLL_INTERVAL_MS: 3000,
  /** Polls at each speed tier before backing off (3s, then 6s, then 12s) */
  POLL_FAST_ATTEMPTS: 10,
  /**
   * Hard cap on polls. 10×3s + 10×6s + 10×12s ≈ 3.5 minutes, which has to
   * outlast a failed first attempt plus the queue's 30s retry delay plus a
   * second generation — a 60s budget would give up on logs that do succeed.
   */
  POLL_MAX_ATTEMPTS: 30,
} as const

// Validation messages
export const VALIDATION_MESSAGES = {
  TITLE_REQUIRED: 'Please provide a title for your paranormal event',
  TITLE_TOO_LONG: `Title must be ${CHARACTER_LIMITS.TITLE} characters or less`,
  DESCRIPTION_REQUIRED: 'Please describe what mystical event occurred',
  DESCRIPTION_TOO_LONG: `Description must be ${CHARACTER_LIMITS.DESCRIPTION} characters or less`,
  DESCRIPTION_TOO_SHORT: 'Please provide more details about the mystical event',
  DESCRIPTION_REFINEMENT_TOO_LONG: `Description must be ${CHARACTER_LIMITS.REFINEMENT_DESCRIPTION} characters or less`,
  CATEGORIES_REQUIRED: 'Please select at least one category for this event',
  ANSWERS_TOO_MANY: `You can provide up to ${ARRAY_LIMITS.MAX_ANSWERS} answers`,
  CATEGORY_REQUIRED: 'At least one category must be selected',
  SECRET_INVALID: 'The secret password is incorrect. Please check and try again.',
  SECRET_REQUIRED: 'Secret password is required',
  TOO_MANY_ATTEMPTS: 'Too many attempts. Please wait a minute and try again.',
} as const

// `Cache-Control` values for SSR pages (see `services/edgeCache.server.ts`).
// `s-maxage` is what opts a page into the edge cache; browsers always revalidate.
export const CACHE_CONTROL = {
  PAGE: 'public, max-age=0, s-maxage=60',
  NO_STORE: 'no-store',
} as const
