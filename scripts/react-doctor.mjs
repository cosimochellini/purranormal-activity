// Fails on any React Doctor finding, and on a score below the minimum.
//
// Uses the Node API instead of the CLI because the CLI also reports to Sentry
// and Axiom. What is left is the react.doctor request that computes the score;
// when it fails, the score is null and so the check fails too.
import { diagnose } from 'react-doctor/api'

const MIN_SCORE = 95

// React Doctor looks up the local user's permission on the repo through `gh`
// and sends it along. With a token that cannot work the lookup fails, and the
// score request leaves it out.
process.env.GH_TOKEN = 'unused'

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

// The score is computed even when some files or rules could not be linted, and
// those partial failures only show up in the reasons.
const incomplete = { ...project.skippedCheckReasons }
for (const check of project.skippedChecks) incomplete[check] ??= 'skipped'
for (const [check, reason] of Object.entries(incomplete)) {
  console.log(`incomplete check ${check}: ${reason}`)
}

const score = project.score?.score ?? null
console.log(`React Doctor score: ${score ?? 'unavailable'} (minimum ${MIN_SCORE})`)
if (
  score === null ||
  score < MIN_SCORE ||
  project.diagnostics.length > 0 ||
  Object.keys(incomplete).length > 0
) {
  process.exitCode = 1
}
