import vine from '@vinejs/vine'

// Naming rules for tags defined so the controller and tests share them.
// Changing the values here updates the app and the tests automatically.
// CWE-770: cap how many labels one link can have
export const MIN_TAG_LENGTH = 2
export const MAX_TAG_LENGTH = 15

// CWE-770: cap how many labels one link can have
export const MAX_TAGS_PER_LINK = 10

/* VineJS schema for a single tag name.
 The procedure:
 1. string is cleaned (trimmed and lowercase)
 2. length rules checked on cleaned value
    Ex: DevOps->devops & a->a and FAILS

A function so each caller gets a fresh schema object
Used in LinksController (Store and update) via vine.array(tagNameSchema())
*/

export const tagNameSchema = () =>
  vine
    .string()
    .trim()
    .toLowerCase()
    .minLength(MIN_TAG_LENGTH)
    .maxLength(MAX_TAG_LENGTH)
    // CustomLabels: no spaces inside a label ("dev ops" is rejected)
    .regex(/^\S+$/)

// CWE-770: rejects duplicate labels and lists longer than MAX_TAGS_PER_LINK
export const tagListSchema = () =>
  vine.array(tagNameSchema()).distinct().maxLength(MAX_TAGS_PER_LINK)

