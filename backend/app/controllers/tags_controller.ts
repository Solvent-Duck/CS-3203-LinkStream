import type { HttpContext } from '@adonisjs/core/http'
import { listUserTags } from '#services/tag_service'

export default class TagsController {
  /**
   * GET /api/v1/tags
   * Lists the signed-in user's labels with link counts.
   */
  async index({ auth, response }: HttpContext) {
    const user = auth.getUserOrFail()
    return response.ok(await listUserTags(user.id))
  }
}
