import { test } from '@japa/runner'
import vine from '@vinejs/vine'
import { tagListSchema, MAX_TAGS_PER_LINK } from '../../app/validators/tag.js'

// CWE-770: Allocation of Resources Without Limits or Throttling
const validateTags = (value: unknown) => vine.compile(tagListSchema()).validate(value)
const tagNames = (count: number) => Array.from({ length: count }, (_, i) => `tag${i}`)

test.group('Tag list limits (CWE-770)', () => {
  test('accepts up to the maximum number of tags', async ({ assert }) => {
    const tags = tagNames(MAX_TAGS_PER_LINK)
    assert.deepEqual(await validateTags(tags), tags)
  })

  test('rejects one tag over the maximum', async ({ assert }) => {
    await assert.rejects(() => validateTags(tagNames(MAX_TAGS_PER_LINK + 1)))
  })

  test('rejects a very large tag list', async ({ assert }) => {
    await assert.rejects(() => validateTags(tagNames(5000)))
  })

  test('rejects duplicate tags', async ({ assert }) => {
    await assert.rejects(() => validateTags(['devops', 'devops']))
  })
})
