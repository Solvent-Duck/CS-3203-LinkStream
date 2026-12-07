/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
    }
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
  }
  links: {
    index: typeof routes['links.index']
    show: typeof routes['links.show']
    store: typeof routes['links.store']
    update: typeof routes['links.update']
    destroy: typeof routes['links.destroy']
  }
  tags: {
    index: typeof routes['tags.index']
  }
  redirects: {
    resolveScoped: typeof routes['redirects.resolve_scoped']
    resolveGlobal: typeof routes['redirects.resolve_global']
    resolvePath: typeof routes['redirects.resolve_path']
  }
}
