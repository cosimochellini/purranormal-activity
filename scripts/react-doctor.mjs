// Turns React Doctor's score into a threshold: its CLI only gates on severity.
//
// Uses the Node API instead of the CLI because the CLI also reports to Sentry
// and Axiom. The only request left is the one to react.doctor that computes the
// score; when it fails, the score is null and so the check fails too.
import { diagnose } from 'react-doctor/api'

const MIN_SCORE = 90

const { projects } = await diagnose({
  projects: [
    {
      directory: process.cwd(),
      // Would send the dependency list to Socket.dev.
      config: { supplyChain: { enabled: false } },
    },
  ],
})
const [project] = projects
if (!project?.ok) throw project?.error ?? new Error('React Doctor scanned no project')

for (const { severity, filePath, line, rule, message } of project.diagnostics) {
  console.log(`${severity} ${filePath}:${line} ${rule}\n  ${message}`)
}
for (const check of project.skippedChecks) console.log(`incomplete check: ${check}`)

const score = project.score?.score ?? null
console.log(`React Doctor score: ${score ?? 'unavailable'} (minimum ${MIN_SCORE})`)
if (score === null || score < MIN_SCORE || project.skippedChecks.length > 0) process.exitCode = 1
