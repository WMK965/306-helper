import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'

const output = resolve('dist-pages')
copyFileSync(resolve(output, 'index.html'), resolve(output, '404.html'))
console.log('Created dist-pages/404.html')
