import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, extname, join, normalize } from 'node:path'
import { describe, expect, it } from 'vitest'

// The docs are living documents (see AGENTS.md, "Keeping docs alive"). This
// suite is their mechanical half: anything a doc names that the repo can
// confirm — a path, a link, a pnpm script, an env var, a route, a glossary
// symbol — must exist. A rename that forgets its docs fails here.

const root = process.cwd()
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

const withoutFences = (text: string) => text.replace(/```[\s\S]*?```/g, '')
const codeSpans = (text: string) =>
  [...withoutFences(text).matchAll(/`([^`\n]+)`/g)].map((m) => m[1].trim())

const rootEntries = new Set(readdirSync(root))
// Build output and local-only folders: named in docs, absent in a fresh clone.
const UNCHECKED_ROOTS = new Set(['dist', 'node_modules', '.wrangler', 'coverage'])

const resolveRepoPath = (token: string): string | null => {
  const path = token.replace(/^@\//, '').replace(/(:\d+)+$/, '')
  const first = path.split('/')[0]
  if (!path.includes('/') || !rootEntries.has(first) || UNCHECKED_ROOTS.has(first)) return null
  return path
}
const repoPathExists = (path: string) =>
  ['', '.ts', '.tsx', '/index.ts'].some((ext) => existsSync(join(root, path + ext)))

// GitHub's heading anchor: lowercase, punctuation dropped, spaces to dashes.
const anchorsOf = (markdown: string) =>
  new Set(
    [...withoutFences(markdown).matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) =>
      m[1]
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\- ]/gu, '')
        .replace(/ /g, '-'),
    ),
  )

describe('living docs: paths and links', () => {
  it.each(docs)('every repo path named in $path exists', ({ text }) => {
    const missing = codeSpans(text)
      .filter((token) => !/[\s*<>[\]{}]/.test(token))
      .map(resolveRepoPath)
      .filter((path): path is string => path !== null && !repoPathExists(path))
    expect(missing).toEqual([])
  })

  it.each(docs)('every relative link in $path resolves', ({ path, text }) => {
    const broken = [...text.matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((href) => !/^(https?:|mailto:|#)/.test(href))
      .filter((href) => {
        const [file, anchor] = href.split('#')
        const target = normalize(join(dirname(path), file))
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
  const BUILTINS = new Set(['install', 'exec', 'add', 'dlx', 'i'])

  it.each(docs)('every `pnpm <script>` in $path exists', ({ text }) => {
    // Commands live in code: inline spans and fenced blocks, not prose.
    const code = [...codeSpans(text), ...(text.match(/```[\s\S]*?```/g) ?? [])].join('\n')
    const unknown = [...code.matchAll(/\bpnpm (?:run )?([a-z][\w:-]*)/g)]
      .map((m) => m[1])
      .filter((name) => !BUILTINS.has(name) && !scripts.includes(name))
    expect(unknown).toEqual([])
  })

  it('README documents every script', () => {
    const readme = docText('README.md')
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
      ...(read('env/public.ts').match(/type PublicEnvKey =[^\n]+/)?.[0] ?? '').matchAll(
        /'([A-Z0-9_]+)'/g,
      ),
    ],
  ].map((m) => m[1])

  it('.env.example lists exactly the variables the code reads', () => {
    expect([...exampleKeys].sort()).toEqual([...new Set(codeKeys)].sort())
  })

  it('AGENTS.md documents every variable', () => {
    const agents = docText('AGENTS.md')
    expect(exampleKeys.filter((key) => !agents.includes(`\`${key}\``))).toEqual([])
  })

  it('worker-configuration.d.ts was generated from .env.example (`pnpm cf-typegen`)', () => {
    const envBlock = read('worker-configuration.d.ts').match(
      /interface __BaseEnv_Env \{([^}]*)\}/,
    )?.[1]
    const typedVars = [...(envBlock ?? '').matchAll(/^\s*([A-Z0-9_]+): string;/gm)].map((m) => m[1])
    expect(typedVars.filter((key) => !exampleKeys.includes(key))).toEqual([])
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

  it.each(['README.md', 'AGENTS.md'])('%s lists every route', (path) => {
    const text = docText(path)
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
      return SOURCE_EXT.test(entry.name) ? [path] : []
    })
  const corpus = [...SOURCE_DIRS.flatMap(walk), ...ROOT_FILES].map(read).join('\n')

  const IDENTIFIER = /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:\(.*\))?$/
  // `config.test.ts`, `backlog.md`: file names, covered by the path check.
  const FILE_NAME = /\.(md|ts|tsx|mts|json|jsonc|css|yaml|yml)$/
  const known = new Map<string, boolean>()
  const inCorpus = (word: string) => {
    if (!known.has(word)) {
      const escaped = word.replace(/\$/g, '\\$')
      known.set(word, new RegExp(`(?<![\\w$])${escaped}(?![\\w$])`).test(corpus))
    }
    return known.get(word)
  }

  it.each(['CONTEXT.md', 'AGENTS.md'])(
    'every identifier named in %s exists in the code',
    (path) => {
      const missing = codeSpans(docText(path))
        .filter((token) => IDENTIFIER.test(token) && !FILE_NAME.test(token))
        .flatMap((token) => token.replace(/\(.*\)$/, '').split('.'))
        .filter((part) => part.length >= 3 && !inCorpus(part))
      expect([...new Set(missing)]).toEqual([])
    },
  )
})
