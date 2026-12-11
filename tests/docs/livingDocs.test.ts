import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// The docs are living documents (see AGENTS.md, "Keeping docs alive"). This
// suite is their mechanical half: anything a doc names that the repo can
// confirm — a path, a link, a pnpm script, an env var, a route, a glossary
// symbol — must exist. A rename that forgets its docs fails here.

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')

const DOC_PATHS = [
  'AGENTS.md',
  'README.md',
  'CONTEXT.md',
  'backlog.md',
  'wiki/manual-test.md',
  '.github/pull_request_template.md',
]
const docs = DOC_PATHS.map((path) => ({ path, text: read(path) }))
const docText = (path: string) => docs.find((d) => d.path === path)?.text ?? ''

// The body of a `#…` heading, up to the next heading of any level.
const sectionOf = (markdown: string, heading: string) =>
  markdown.match(new RegExp(`^#+ ${heading}$([\\s\\S]*?)^#`, 'm'))?.[1] ?? ''
const withoutFences = (text: string) => text.replace(/```[\s\S]*?```/g, '')
const codeSpans = (text: string) =>
  [...withoutFences(text).matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim())

// Top-level folders a doc path can start with. Listed, not read from disk, so a
// deleted or renamed folder fails instead of silently skipping its paths. Other
// first segments (`adapters/…`, `newLog/`) are relative mentions, not checked.
const REPO_ROOTS = new Set([
  '.claude',
  '.github',
  'components',
  'data',
  'db',
  'drizzle',
  'env',
  'hooks',
  'images',
  'public',
  'services',
  'start',
  'tests',
  'types',
  'utils',
  'wiki',
])
// A bare file name (`consumer.ts`) must be the name of some file in the repo.
const FILE_NAME = /^[\w-][\w.$-]*\.(md|ts|tsx|mts|json|jsonc|css|yaml|yml)$/
const SKIPPED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  '.wrangler',
  'coverage',
  '.tanstack',
  'worktrees',
])
const walkNames = (dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [entry.name]
    return SKIPPED_DIRS.has(entry.name) ? [] : walkNames(join(dir, entry.name))
  })
const repoFileNames = new Set(walkNames('.'))

const missingRepoPath = (token: string): boolean => {
  const path = token.replace(/^(@|\.)\//, '').replace(/(:\d+)+$/, '')
  if (!path.includes('/')) return FILE_NAME.test(path) && !repoFileNames.has(path)
  if (!REPO_ROOTS.has(path.split('/')[0])) return false
  return !['', '.ts', '.tsx', '/index.ts'].some((ext) => existsSync(join(root, path + ext)))
}

// GitHub's heading anchors: lowercase, punctuation dropped (`-` and `_` kept),
// spaces to dashes, `-1`, `-2`… appended to repeated headings.
const anchorsOf = (markdown: string) => {
  const seen = new Map<string, number>()
  return new Set(
    [...withoutFences(markdown).matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => {
      const slug = m[1]
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\-_ ]/gu, '')
        .replace(/ /g, '-')
      const count = seen.get(slug) ?? 0
      seen.set(slug, count + 1)
      return count === 0 ? slug : `${slug}-${count}`
    }),
  )
}

describe('living docs: paths and links', () => {
  it.each(docs)('every repo path and file name in $path exists', ({ text }) => {
    const missing = codeSpans(text)
      .filter((token) => !/[\s*<>[\]{}]/.test(token))
      .filter(missingRepoPath)
    expect(missing).toEqual([])
  })

  it.each(docs)('every relative link in $path resolves', ({ path, text }) => {
    const broken = [...text.matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((href) => !/^(https?:|mailto:)/.test(href))
      .filter((href) => {
        const [file, anchor] = href.split('#')
        const target = file ? normalize(join(dirname(path), file)) : path
        if (!existsSync(join(root, target))) return true
        return (
          anchor !== undefined && extname(target) === '.md' && !anchorsOf(read(target)).has(anchor)
        )
      })
    expect(broken).toEqual([])
  })
})

describe('living docs: package.json scripts', () => {
  const scripts = Object.keys(JSON.parse(read('package.json')).scripts as Record<string, string>)
  // pnpm commands that are not package scripts.
  const BUILTINS = new Set(
    'add approve audit config create dedupe dlx env exec fetch i init install licenses link list ls outdated patch prune publish pack rebuild remove setup store unlink update why'.split(
      ' ',
    ),
  )

  it.each(docs)('every `pnpm <script>` in $path exists', ({ text }) => {
    // Commands live in code: inline spans and fenced blocks, not prose.
    const code = [...codeSpans(text), ...(text.match(/```[\s\S]*?```/g) ?? [])].join('\n')
    const unknown = [...code.matchAll(/\bpnpm (?:run )?([a-z][\w:-]*)/g)]
      .map((m) => m[1])
      .filter((name) => !BUILTINS.has(name) && !scripts.includes(name))
    expect(unknown).toEqual([])
  })

  // `pnpm deploy` runs pnpm's own workspace command, never the `deploy` script.
  const SHADOWED = new Set(['deploy', 'publish', 'pack', 'link', 'update', 'remove', 'patch'])
  it.each(docs)('scripts shadowed by pnpm commands use `pnpm run` in $path', ({ text }) => {
    const shadowed = [...text.matchAll(/\bpnpm ([a-z][\w:-]*)/g)]
      .map((m) => m[1])
      .filter((name) => SHADOWED.has(name) && scripts.includes(name))
    expect(shadowed).toEqual([])
  })

  it('README "Scripts" documents every script', () => {
    const readme = docText('README.md').match(/^## Scripts$([\s\S]*?)^## /m)?.[1] ?? ''
    const undocumented = scripts
      .filter((name) => name !== 'prepare')
      .filter((name) => !new RegExp(`pnpm (?:run )?${name}(?![\\w:-])`).test(readme))
    expect(undocumented).toEqual([])
  })
})

describe('living docs: environment variables', () => {
  const exampleKeys = [...read('.env.example').matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1])
  const codeKeys = [
    ...[...read('env/server.ts').matchAll(/(?:required|warnOptional)\('([A-Z0-9_]+)'/g)],
    ...[
      ...(read('env/public.ts').match(/type PublicEnvKey =[\s\S]*?\n\n/)?.[0] ?? '').matchAll(
        /'([A-Z0-9_]+)'/g,
      ),
    ],
  ].map((m) => m[1])

  it('.env.example lists exactly the variables the code reads', () => {
    expect([...exampleKeys].sort()).toEqual([...new Set(codeKeys)].sort())
  })

  // AGENTS.md explains each variable; README "Production config" is the deploy checklist.
  it.each([
    ['AGENTS.md', 'Environment Variables'],
    ['README.md', 'Production config'],
  ])('%s "%s" documents every variable', (path, heading) => {
    const text = sectionOf(docText(path), heading)
    expect(exampleKeys.filter((key) => !text.includes(`\`${key}\``))).toEqual([])
  })

  it('worker-configuration.d.ts was generated from .env.example (`pnpm cf-typegen`)', () => {
    const envBlock = read('worker-configuration.d.ts').match(
      /interface __BaseEnv_Env \{([^}]*)\}/,
    )?.[1]
    expect(envBlock).toBeDefined()
    const typedVars = [...(envBlock ?? '').matchAll(/^\s*([A-Z0-9_]+): string;/gm)].map((m) => m[1])
    expect([...typedVars].sort()).toEqual([...exampleKeys].sort())
  })
})

describe('living docs: routes', () => {
  const routeBlock = read('start/routeTree.gen.ts').match(
    /export interface FileRoutesByFullPath \{([^}]*)\}/,
  )?.[1]
  const routes = [
    ...new Set(
      [...(routeBlock ?? '').matchAll(/'([^']+)':/g)].map((m) =>
        m[1].length > 1 ? m[1].replace(/\/$/, '') : m[1],
      ),
    ),
  ]

  it('finds the route tree', () => {
    expect(routes).toContain('/')
  })

  it.each([
    ['README.md', 'Core Routes'],
    ['AGENTS.md', 'Routes'],
  ])('%s "%s" lists every route', (path, heading) => {
    const text = sectionOf(docText(path), heading)
    expect(routes.filter((route) => !text.includes(`\`${route}\``))).toEqual([])
  })
})

describe('living docs: glossary symbols', () => {
  const SOURCE_DIRS = [
    'start',
    'services',
    'utils',
    'components',
    'env',
    'db',
    'drizzle',
    'hooks',
    'types',
    'data',
    'tests',
  ]
  const ROOT_FILES = [
    'constants.ts',
    'package.json',
    'pnpm-workspace.yaml',
    'wrangler.jsonc',
    'vite.config.mts',
    'vitest.config.ts',
    'biome.json',
    'test-setup.ts',
    '.env.example',
  ]
  const SOURCE_EXT = /\.(ts|tsx|mts|json|jsonc|css|yaml)$/

  const walk = (dir: string): string[] =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      const path = `${dir}/${entry.name}`
      if (entry.isDirectory()) return path === 'tests/docs' ? [] : walk(path)
      return SOURCE_EXT.test(entry.name) && !entry.name.includes('.test.') ? [path] : []
    })
  const corpus = [...SOURCE_DIRS.flatMap(walk), ...ROOT_FILES].map(read).join('\n')

  const IDENTIFIER = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:\(.*\))?$/
  const known = new Map<string, boolean>()
  const inCorpus = (word: string) => {
    if (!known.has(word)) {
      const escaped = word.replace(/\$/g, '\\$')
      known.set(word, new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(corpus))
    }
    return known.get(word)
  }

  // Names a doc mentions precisely because they no longer exist.
  const RETIRED = new Set(['Discover', 'Stats', 'Secrets'])
  it.each(DOC_PATHS)('every identifier named in %s exists in the code', (path) => {
    const missing = codeSpans(docText(path))
      // File names (`backlog.md`, `config.test.ts`) are covered by the path check.
      .filter((token) => IDENTIFIER.test(token) && !FILE_NAME.test(token))
      .flatMap((token) => token.replace(/\(.*\)$/, '').split('.'))
      .filter((part) => part.length >= 3 && !RETIRED.has(part) && !inCorpus(part))
    expect([...new Set(missing)]).toEqual([])
  })
})
