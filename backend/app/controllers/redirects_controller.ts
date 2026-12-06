import type { HttpContext } from '@adonisjs/core/http'
import env from '#start/env'
import { resolveRedirect, isValidSlug } from '#services/redirect_service'

const PRODUCTION_PORTAL = 'https://project-wwc99.vercel.app'
const DEVELOPMENT_PORTAL = 'http://localhost:3000'

function portalBase() {
  const configured = env.get('FRONTEND_URL')
  if (configured) {
    return configured.replace(/\/+$/, '')
  }
  return env.get('NODE_ENV') === 'production' ? PRODUCTION_PORTAL : DEVELOPMENT_PORTAL
}

/**
 * Where an unknown shortcut goes: the dashboard, searching for the alias,
 * so the user can find a similar link or create the missing one.
 */
export function portalFallback(linkSlug: string) {
  return `${portalBase()}/dashboard?search=${encodeURIComponent(linkSlug)}&notFound=true`
}

export default class RedirectsController {
  /**
   * GET /go/:linkSlug
   * Resolves global shortcuts (team_id is null)
   */
  async resolveGlobal({ params, response }: HttpContext) {
    const { linkSlug } = params

    if (!isValidSlug(linkSlug)) {
      return response.redirect(portalFallback(typeof linkSlug === 'string' ? linkSlug : ''))
    }

    const link = await resolveRedirect(linkSlug)
    if (!link) {
      // Fallback: send user to web portal with slug ready to create
      return response.redirect(portalFallback(linkSlug))
    }

    return response.redirect(link.destinationUrl)
  }

  /**
   * GET /go/:teamSlug/:linkSlug
   * Resolves team-scoped shortcuts (e.g., go/sprint/tasks). When no team link
   * matches, a global shortcut whose alias contains a slash (go/eng/onboard)
   * is tried next.
   */
  async resolveScoped({ params, response }: HttpContext) {
    const { teamSlug, linkSlug } = params

    if (!isValidSlug(teamSlug) || !isValidSlug(linkSlug)) {
      return response.redirect(portalFallback(typeof linkSlug === 'string' ? linkSlug : ''))
    }

    const link =
      (await resolveRedirect(linkSlug, teamSlug)) ??
      (await resolveRedirect(`${teamSlug.trim()}/${linkSlug.trim()}`))
    if (!link) {
      return response.redirect(portalFallback(linkSlug))
    }

    return response.redirect(link.destinationUrl)
  }

  /**
   * GET /go/*
   * Aliases with more than two segments (go/eng/docs/setup). Tries the first
   * segment as a team with the rest as its alias, then the whole path as a
   * global alias.
   */
  async resolvePath({ params, response }: HttpContext) {
    const segments: unknown = params['*']
    const parts = Array.isArray(segments) ? segments.filter((part) => part !== '') : []
    const fullSlug = parts.join('/')

    if (parts.length < 2 || !isValidSlug(fullSlug)) {
      return response.redirect(portalFallback(fullSlug))
    }

    const [teamSlug, ...rest] = parts
    const link =
      (await resolveRedirect(rest.join('/'), teamSlug)) ?? (await resolveRedirect(fullSlug))
    if (!link) {
      return response.redirect(portalFallback(fullSlug))
    }

    return response.redirect(link.destinationUrl)
  }
}
