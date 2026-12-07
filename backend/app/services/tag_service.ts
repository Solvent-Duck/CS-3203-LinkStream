import db from '@adonisjs/lucid/services/db'
/**
 * CustomLabels service (custom labels are stored as tags).
 *
 * Tags are shared by every user, so these functions only look at the
 * signed-in user's own links.
 */

/** Lists the tags used on a user's live links, with how many links use each. */
export async function listUserTags(userId: number) {
  const rows = await db
    .from('tags')
    .join('link_tags', 'link_tags.tag_id', 'tags.id')
    .join('links', 'links.id', 'link_tags.link_id')
    .where('links.user_id', userId)
    .whereNull('links.deleted_at')
    .groupBy('tags.id', 'tags.name')
    .orderBy('tags.name', 'asc')
    .select('tags.id', 'tags.name')
    .count('links.id as link_count')

  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    linkCount: Number(row.link_count),
  }))
}
