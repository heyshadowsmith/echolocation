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
  ],
})
