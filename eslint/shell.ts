import type { Linter } from 'eslint'
import { clientImport, validationImport } from './third-parties.ts'

const reachable = [
  'types',
  'messages',
  'display',
  'geometry',
  'ink',
  'ink-look',
  'game',
  'generator',
  'tutorial',
  'music',
  'tension',
  'throwing',
  'spiders',
  'pebbles',
  'acoustics',
  'movement',
  'creatures',
  'actions',
  'cavern',
  'echoes',
  'controls',
  'together',
]

const ruleImport = {
  regex: String.raw`^@/core/(?!(${reachable.join('|')})$|contracts/)|(^|/)\.\./core/`,
  message:
    'The shell reaches game rules only through a contract. Put the rule in a manifest under contracts/, ' +
    'its code in the core of that domain, and call it with runOperation.',
}

export const shellConfigs: Linter.Config[] = [
  {
    name: 'app/shell-contract',
    files: ['src/game/**/*.{ts,mts,tsx}', 'src/components/**/*.vue', 'src/views/**/*.vue'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [validationImport, clientImport, ruleImport] },
      ],
    },
  },
]
