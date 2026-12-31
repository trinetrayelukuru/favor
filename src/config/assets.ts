// Favor's source of truth for external resources. No provider is started by this module.
type PublicEnv = {
  readonly VITE_MAP_API_KEY?: string
  readonly VITE_PLACES_API_KEY?: string
  readonly VITE_ROUTING_API_KEY?: string
}

const env: PublicEnv = (import.meta as ImportMeta & { env?: PublicEnv }).env ?? {}

export const assets = {
  name: 'favor',
  version: '1.0',
  campus: 'VIT Vellore',
  icon: './icon.svg',
  manifest: './app.webmanifest',
  providers: {
    map: {
      apiKey: env.VITE_MAP_API_KEY?.trim() || null,
      style: 'https://maps.geoapify.com/v1/styles/dark-matter/style.json',
      satellite: null,
      terrain: null,
    },
    places: {
      apiKey: env.VITE_PLACES_API_KEY?.trim() || null,
      baseUrl: 'https://api.geoapify.com',
    },
    routing: {
      apiKey: env.VITE_ROUTING_API_KEY?.trim() || null,
      baseUrl: null,
    },
  },
} as const
