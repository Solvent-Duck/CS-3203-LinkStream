import { test } from '@japa/runner'
import db from '@adonisjs/lucid/services/db'
import Link from '#models/link'
import Tag from '#models/tag'
import User from '#models/user'
import { MAX_TAGS_PER_LINK } from '#validators/tag'

const TABLES = [
  'link_tags',
  'auth_access_tokens',
  'links',
  'tags',
  'team_members',
  'teams',
  'users',
]

function isolateDatabase(group: { each: { setup: (hook: () => Promise<void>) => void } }) {
  group.each.setup(async () => {
    for (const table of TABLES) {
      await db.from(table).delete()
    }
  })
}

async function createUser(email: string) {
  return User.create({ fullName: 'Label Owner', email, password: 'password-123' })
}

/** Creates a link for a user and attaches labels by name. */
async function createLabeledLink(user: User, slug: string, labels: string[]) {
  const link = await Link.create({
    slug,
    destinationUrl: 'https://example.com',
    title: slug,
    userId: user.id,
    teamId: null,
    isActive: true,
    healthStatus: 'healthy',
    clickCount: 0,
  })
  const tags = await Tag.fetchOrCreateMany(
    'name',
    labels.map((name) => ({ name }))
  )
  await link.related('tags').attach(tags.map((tag) => tag.id))
  return link
}

test.group('CustomLabels / list my labels', (group) => {
  isolateDatabase(group)

  test('lists only my labels with link counts', async ({ client, assert }) => {
    const me = await createUser('me@example.com')
    const other = await createUser('other@example.com')
    await createLabeledLink(me, 'a', ['devops', 'api'])
    await createLabeledLink(me, 'b', ['devops'])
    await createLabeledLink(other, 'c', ['secret'])

    const response = await client.get('/api/v1/tags').loginAs(me)

    response.assertOk()
    const body = response.body() as { name: string; linkCount: number }[]
    assert.deepEqual(
      body.map(({ name, linkCount }) => ({ name, linkCount })),
      [
        { name: 'api', linkCount: 1 },
        { name: 'devops', linkCount: 2 },
      ]
    )
  })

  test('requires login', async ({ client }) => {
    const response = await client.get('/api/v1/tags')
    response.assertUnauthorized()
  })
})


test.group('CustomLabels / label rules', (group) => {
  isolateDatabase(group)

  test('rejects a label with a space in it', async ({ client, assert }) => {
    const me = await createUser('me@example.com')

    const response = await client
      .post('/api/v1/links')
      .json({
        slug: 'spaced-label',
        destinationUrl: 'https://example.com',
        title: 'Spaced label',
        tags: ['dev ops'],
      })
      .loginAs(me)

    response.assertStatus(422)
    assert.isNull(await Link.findBy('slug', 'spaced-label'))
  })

  test('still accepts labels with spaces around them', async ({ client }) => {
    const me = await createUser('me@example.com')

    const response = await client
      .post('/api/v1/links')
      .json({
        slug: 'trimmed-label',
        destinationUrl: 'https://example.com',
        title: 'Trimmed label',
        tags: ['  DevOps '],
      })
      .loginAs(me)

    response.assertCreated()
    response.assertBodyContains({ tags: [{ name: 'devops' }] })
  })
})

test.group('CustomLabels / limits (CWE-770)', (group) => {
  isolateDatabase(group)

  test('rejects a link with too many labels and saves nothing', async ({ client, assert }) => {
    const me = await createUser('me@example.com')

    const response = await client
      .post('/api/v1/links')
      .json({
        slug: 'too-many-labels',
        destinationUrl: 'https://example.com',
        title: 'Too many labels',
        tags: Array.from({ length: MAX_TAGS_PER_LINK + 1 }, (_, i) => `tag${i}`),
      })
      .loginAs(me)

    response.assertStatus(422)
    assert.isNull(await Link.findBy('slug', 'too-many-labels'))
    assert.isNull(await Tag.findBy('name', 'tag0'))
  })
})