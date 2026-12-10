import type { IconName } from '../components/Icon'
import { copy } from '../content/copy'

interface AppRoute {
  path: string
  label: string
  icon: IconName
  parent: string | null
  status: 'ready' | 'placeholder'
  description: string
  day: string
  main?: boolean
  hidden?: boolean
}

export const routes = {
  home: {
    path: '/',
    label: copy.home,
    icon: 'home',
    parent: null,
    status: 'ready',
    description: copy.subline,
    day: 'Day 7',
    main: true,
  },
  progress: {
    path: '/progress',
    label: copy.progress,
    icon: 'refresh',
    parent: 'home',
    status: 'ready',
    description: copy.descriptions.progress,
    day: 'Day 7',
  },
  play: {
    path: '/play',
    label: copy.play,
    icon: 'board',
    parent: 'home',
    status: 'ready',
    description: copy.headline,
    day: 'Day 1',
    main: true,
  },
  stats: {
    path: '/stats',
    label: copy.stats,
    icon: 'stats',
    parent: 'home',
    status: 'ready',
    description: copy.descriptions.blunders,
    day: 'Days 3, 8 and 9',
    main: true,
  },
  versions: {
    path: '/versions',
    label: copy.versions,
    icon: 'versions',
    parent: 'home',
    status: 'ready',
    description: copy.descriptions.versions,
    day: 'Day 10',
    main: true,
  },
  review: {
    path: '/review',
    label: copy.review,
    icon: 'review',
    parent: 'play',
    status: 'ready',
    description: copy.descriptions.analysis,
    day: 'Day 8',
  },
  settings: {
    path: '/settings',
    label: copy.settings,
    icon: 'settings',
    parent: 'home',
    status: 'ready',
    description: copy.descriptions.settings,
    day: 'frontend revamp',
    main: true,
  },
  about: {
    path: '/about',
    label: copy.about,
    icon: 'about',
    parent: 'home',
    status: 'ready',
    description: copy.descriptions.about,
    day: 'frontend revamp',
  },
  compare: {
    path: '/versions/compare',
    label: 'Compare versions',
    icon: 'versions',
    parent: 'versions',
    status: 'ready',
    description: 'See how your clone has changed.',
    day: 'Day 10',
  },
  export: {
    path: '/versions/transfer',
    label: copy.featureLabels.export,
    icon: 'versions',
    parent: 'versions',
    status: 'placeholder',
    description: copy.descriptions.export,
    day: 'Day 10',
  },
  drills: {
    path: '/stats/drills',
    label: copy.featureLabels.drills,
    icon: 'board',
    parent: 'stats',
    status: 'placeholder',
    description: copy.descriptions.drills,
    day: 'after Day 10',
  },
  analysis: {
    path: '/review/analysis',
    label: copy.featureLabels.analysis,
    icon: 'review',
    parent: 'review',
    status: 'placeholder',
    description: copy.descriptions.analysis,
    day: 'Day 8',
  },
  chesscom: {
    path: '/import/chesscom',
    label: copy.featureLabels.chesscom,
    icon: 'home',
    parent: 'home',
    status: 'placeholder',
    description: copy.descriptions.chesscom,
    day: 'after Day 10',
  },
  facts: {
    path: '/stats/facts',
    label: copy.featureLabels.facts,
    icon: 'stats',
    parent: 'stats',
    status: 'ready',
    description: copy.descriptions.facts,
    day: 'Day 3',
  },
  openings: {
    path: '/stats/openings',
    label: copy.featureLabels.openings,
    icon: 'stats',
    parent: 'stats',
    status: 'ready',
    description: copy.descriptions.openings,
    day: 'Day 3',
  },
  losses: {
    path: '/stats/losses',
    label: copy.featureLabels.losses,
    icon: 'stats',
    parent: 'stats',
    status: 'ready',
    description: copy.descriptions.losses,
    day: 'Day 3',
  },
  blunders: {
    path: '/stats/blunders',
    label: copy.featureLabels.blunders,
    icon: 'stats',
    parent: 'stats',
    status: 'ready',
    description: copy.descriptions.blunders,
    day: 'Days 8 and 9',
  },
  past: {
    path: '/versions/past',
    label: copy.featureLabels.past,
    icon: 'versions',
    parent: 'versions',
    status: 'ready',
    description: copy.descriptions.past,
    day: 'Day 10',
  },
  update: {
    path: '/versions/update',
    label: copy.featureLabels.update,
    icon: 'refresh',
    parent: 'versions',
    status: 'ready',
    description: copy.descriptions.update,
    day: 'Day 10',
  },
  notFound: {
    path: '*',
    label: copy.NotFoundPage.pageNotFound,
    icon: 'help',
    parent: 'home',
    status: 'ready',
    description: copy.NotFoundPage.thatRouteDoesNotExistReturnTo,
    day: '',
    hidden: true,
  },
} satisfies Record<string, AppRoute>

export type RouteId = keyof typeof routes
export const routeList: AppRoute[] = Object.values(routes)
export function routeAt(path: string): AppRoute | undefined {
  return routeList.find((route) => route.path === path)
}
