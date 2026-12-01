import { defineConfig } from 'urn-forge/config'

export default defineConfig({
  tsconfig: 'tsconfig.app.json',
  domains: [
    {
      manifest: 'contract/acoustics.manifest.yaml',
      out: 'src/core/contract',
      core: 'src/core/acoustics.ts',
      shell: ['src/core/contacts.ts', 'src/core/ink.ts', 'src/core/sounds.ts'],
      features: 'contract/features',
    },
    {
      manifest: 'contract/movement/movement.manifest.yaml',
      out: 'src/core/contract/movement',
      core: 'src/core/movement.ts',
      shell: ['src/core/display.ts', 'src/core/player.ts', 'src/core/walls.ts'],
      features: 'contract/movement/features',
    },
    {
      manifest: 'contract/creatures/creatures.manifest.yaml',
      out: 'src/core/contract/creatures',
      core: 'src/core/creatures.ts',
      shell: [
        'src/core/contacts.ts',
        'src/core/eyes.ts',
        'src/core/hunters.ts',
        'src/core/slaying.ts',
        'src/core/spiders.ts',
      ],
      features: 'contract/creatures/features',
    },
    {
      manifest: 'contract/actions/actions.manifest.yaml',
      out: 'src/core/contract/actions',
      core: 'src/core/actions.ts',
      shell: ['src/core/acts.ts'],
      features: 'contract/actions/features',
    },
    {
      manifest: 'contract/cavern/cavern.manifest.yaml',
      out: 'src/core/contract/cavern',
      core: 'src/core/cavern.ts',
      shell: ['src/core/generator.ts', 'src/core/ledges.ts'],
      features: 'contract/cavern/features',
    },
    {
      manifest: 'contract/echoes/echoes.manifest.yaml',
      out: 'src/core/contract/echoes',
      core: 'src/core/echoes.ts',
      shell: [
        'src/core/music.ts',
        'src/core/reveal.ts',
        'src/core/sonar.ts',
        'src/core/tension.ts',
        'src/core/world.ts',
        'src/game/camera.ts',
        'src/game/effects.ts',
      ],
      features: 'contract/echoes/features',
    },
    {
      manifest: 'contract/controls/controls.manifest.yaml',
      out: 'src/core/contract/controls',
      core: 'src/core/controls.ts',
      shell: ['src/game/gestures.ts', 'src/game/input.ts', 'src/game/session.ts'],
      features: 'contract/controls/features',
    },
  ],
})
