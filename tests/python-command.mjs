import { spawnSync } from 'node:child_process'

const candidates = process.platform === 'win32'
  ? ['python', 'python3', 'py']
  : ['python3', 'python']

export const pythonCommand = candidates.find(command => spawnSync(command, ['--version'], { stdio: 'ignore' }).status === 0)

if (!pythonCommand) {
  throw new Error('Python 3 is required to run the content generation assertions')
}

export const pythonEnv = {
  ...process.env,
  PYTHONUTF8: '1',
  PYTHONIOENCODING: 'utf-8',
}
