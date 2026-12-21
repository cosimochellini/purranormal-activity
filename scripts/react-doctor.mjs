// React Doctor gates on severity, not on its score, so this turns the score
// into a threshold. The score comes from the react.doctor API: when that is
// unreachable the score is null and the check fails rather than passing blind.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const MIN_SCORE = 90

const dir = mkdtempSync(join(tmpdir(), 'react-doctor-'))
const reportPath = join(dir, 'report.json')
try {
  const args = ['--yes', '--blocking', 'none', '--json', '--json-out', reportPath]
  const { status, error } = spawnSync('react-doctor', args, {
    stdio: ['ignore', 'ignore', 'inherit'],
    // `react-doctor` is a .cmd shim on Windows.
    shell: process.platform === 'win32',
  })
  if (error || status !== 0) throw error ?? new Error(`react-doctor exited with ${status}`)

  const { diagnostics, summary } = JSON.parse(readFileSync(reportPath, 'utf8'))
  for (const { severity, filePath, line, rule, message } of diagnostics) {
    console.log(`${severity} ${filePath}:${line} ${rule}\n  ${message}`)
  }

  const passed = summary.score !== null && summary.score >= MIN_SCORE
  console.log(`React Doctor score: ${summary.score ?? 'unavailable'} (minimum ${MIN_SCORE})`)
  if (!passed) process.exitCode = 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
