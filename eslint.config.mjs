import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'

export default defineConfig([
  ...nextVitals,
  {
    // react-three-fiber mutates Three.js objects inside useFrame, which runs outside React's
    // render. The React Compiler rule can't tell, so it flags every frame loop.
    files: ['components/world/**'],
    rules: { 'react-hooks/immutability': 'off' },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
])
