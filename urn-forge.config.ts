import { defineConfig } from 'urn-forge/config'

export default defineConfig({
  tsconfig: 'tsconfig.app.json',
  shell: ['src/game', 'src/components', 'src/views'],
  domains: [
    {
      manifest: 'contract/domain.manifest.yaml',
      out: 'src/core/contract',
      core: 'src/core/acoustics.ts',
      features: 'contract/features',
    },
    {
      manifest: 'contract/movement/domain.manifest.yaml',
      out: 'src/core/contract/movement',
      core: 'src/core/movement.ts',
      features: 'contract/movement/features',
    },
    {
      manifest: 'contract/creatures/domain.manifest.yaml',
      out: 'src/core/contract/creatures',
      core: 'src/core/creatures.ts',
      features: 'contract/creatures/features',
    },
    {
      manifest: 'contract/actions/domain.manifest.yaml',
      out: 'src/core/contract/actions',
      core: 'src/core/actions.ts',
      features: 'contract/actions/features',
    },
    {
      manifest: 'contract/cavern/domain.manifest.yaml',
      out: 'src/core/contract/cavern',
      core: 'src/core/cavern.ts',
      features: 'contract/cavern/features',
    },
    {
      manifest: 'contract/echoes/domain.manifest.yaml',
      out: 'src/core/contract/echoes',
      core: 'src/core/echoes.ts',
      features: 'contract/echoes/features',
    },
    {
      manifest: 'contract/controls/domain.manifest.yaml',
      out: 'src/core/contract/controls',
      core: 'src/core/controls.ts',
      features: 'contract/controls/features',
    },
  ],
})
