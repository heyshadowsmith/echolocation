import { defineConfig } from 'urn-forge/config'

export default defineConfig({
  tsconfig: 'tsconfig.app.json',
  domains: [
    {
      manifest: 'contracts/acoustics/acoustics.manifest.yaml',
      out: 'src/core/contracts/acoustics',
      core: 'src/core/acoustics.ts',
      shell: ['src/core/contacts.ts', 'src/core/ink.ts', 'src/core/sounds.ts'],
      features: 'contracts/acoustics/features',
    },
    {
      manifest: 'contracts/movement/movement.manifest.yaml',
      out: 'src/core/contracts/movement',
      core: 'src/core/movement.ts',
      shell: ['src/core/display.ts', 'src/core/player.ts', 'src/core/walls.ts'],
      features: 'contracts/movement/features',
    },
    {
      manifest: 'contracts/creatures/creatures.manifest.yaml',
      out: 'src/core/contracts/creatures',
      core: 'src/core/creatures.ts',
      shell: [
        'src/core/contacts.ts',
        'src/core/eyes.ts',
        'src/core/hunters.ts',
        'src/core/slaying.ts',
        'src/core/spiders.ts',
      ],
      features: 'contracts/creatures/features',
    },
    {
      manifest: 'contracts/actions/actions.manifest.yaml',
      out: 'src/core/contracts/actions',
      core: 'src/core/actions.ts',
      shell: ['src/core/acts.ts'],
      features: 'contracts/actions/features',
    },
    {
      manifest: 'contracts/cavern/cavern.manifest.yaml',
      out: 'src/core/contracts/cavern',
      core: 'src/core/cavern.ts',
      shell: [
        'src/core/generator.ts',
        'src/core/ledges.ts',
        'src/core/rooms.ts',
        'src/core/secrets.ts',
      ],
      features: 'contracts/cavern/features',
    },
    {
      manifest: 'contracts/echoes/echoes.manifest.yaml',
      out: 'src/core/contracts/echoes',
      core: 'src/core/echoes.ts',
      shell: [
        'src/core/music.ts',
        'src/core/reveal.ts',
        'src/core/rooms.ts',
        'src/core/sonar.ts',
        'src/core/tension.ts',
        'src/core/world.ts',
        'src/game/camera.ts',
        'src/game/effects.ts',
      ],
      features: 'contracts/echoes/features',
    },
    {
      manifest: 'contracts/controls/controls.manifest.yaml',
      out: 'src/core/contracts/controls',
      core: 'src/core/controls.ts',
      shell: ['src/game/gestures.ts', 'src/game/input.ts', 'src/game/session.ts'],
      features: 'contracts/controls/features',
    },
    {
      manifest: 'contracts/party/party.manifest.yaml',
      out: 'src/core/contracts/party',
      core: 'src/core/party.ts',
      shell: ['src/core/together.ts', 'src/game/party.ts'],
      features: 'contracts/party/features',
    },
  ],
})
