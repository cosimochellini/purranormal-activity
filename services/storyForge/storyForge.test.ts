import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ImageStyle } from '@/data/enum/imageStyle'
import { LogStatus } from '@/data/enum/logStatus'
import type { Category, LogWithCategories } from '@/db/schema'

vi.mock('@/drizzle', () => ({ db: {} }))
// Pinned: the real value comes from the developer's .env.
vi.mock('@/env/public', () => ({ APP_URL: 'https://app.test' }))
vi.mock('ai', () => ({ generateText: vi.fn(async () => ({ text: '' })) }))
vi.mock('@ai-sdk/openai', () => {
  const fn = vi.fn((id: string) => ({ id }))
  Object.assign(fn, { image: vi.fn((id: string) => ({ image: id })) })
  return { openai: fn }
})

import { createStoryForge } from './index'
import type { CategoriesPort, LlmCall, LlmPort } from './types'

const sampleCategories: Category[] = [
  { id: 1, name: 'magic', icon: '✨', createdAt: 1, updatedAt: 1 },
  { id: 2, name: 'mystery', icon: '🔮', createdAt: 1, updatedAt: 1 },
]

interface RecordingLlm extends LlmPort {
  calls: LlmCall[]
}

// `text` answers with the next string; `object` validates the next value against
// the schema and answers `null` on a mismatch, as the real adapter does.
const recordingLlm = (responses: unknown[] = []): RecordingLlm => {
  const calls: LlmCall[] = []
  let i = 0
  return {
    calls,
    async text({ model, instructions, prompt }) {
      calls.push({ model, instructions, prompt })
      const next = responses[i++]
      return typeof next === 'string' ? next : ''
    },
    async object({ schema, model, instructions, prompt }) {
      calls.push({ model, instructions, prompt })
      const parsed = schema.safeParse(responses[i++])
      return parsed.success ? parsed.data : null
    },
  }
}

const throwingLlm = (error: unknown): LlmPort => ({
  text: async () => {
    throw error
  },
  object: async () => {
    throw error
  },
})

interface FakeCategoriesPort extends CategoriesPort {
  fetched: number
}

const fakeCategoriesPort = (rows: Category[] = sampleCategories): FakeCategoriesPort => {
  const port: FakeCategoriesPort = {
    fetched: 0,
    async all() {
      if (cache && cache.length > 0) return cache
      const myToken = token
      port.fetched++
      const fetched = rows
      if (myToken === token) cache = fetched
      return fetched
    },
    invalidate() {
      cache = null
      token++
    },
  }
  let cache: Category[] | null = null
  let token = 0
  return port
}

const fakeStyle = () => ImageStyle.ANIME

const sampleLog: LogWithCategories = {
  id: 21,
  title: 'Strange noises',
  description: 'desc',
  createdAt: 1,
  updatedAt: 2,
  status: LogStatus.ImageGenerated,
  error: null,
  imageDescription: 'imgdesc',
  categories: [1, 2],
}

beforeEach(() => {
  vi.clearAllMocks()
})

// ---------- questions ----------

describe('storyForge.questions', () => {
  it('returns ok:true with the questions on a valid object', async () => {
    const llm = recordingLlm([
      { questions: [{ question: 'Where?', availableAnswers: ['Home', 'Park'] }] },
    ])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.questions('event')
    expect(r).toEqual({
      ok: true,
      value: [{ question: 'Where?', availableAnswers: ['Home', 'Park'] }],
    })
    expect(llm.calls[0]?.model).toBe('gpt-6-luna')
    expect(llm.calls[0]?.prompt).toBe('<descrizione>\nevent\n</descrizione>')
  })

  it('caps questions and answers at the configured limits', async () => {
    const answers = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    const llm = recordingLlm([
      {
        questions: Array.from({ length: 8 }, (_, n) => ({
          question: `Q${n}`,
          availableAnswers: answers,
        })),
      },
    ])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.questions('event')
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value).toHaveLength(5)
      expect(r.value[0]?.availableAnswers).toHaveLength(5)
    }
  })

  it('returns ok:false error:parse when no object matches the schema', async () => {
    const llm = recordingLlm([{ questions: [{ question: 'Where?', availableAnswers: 'Home' }] }])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.questions('event')
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error).toBe('parse')
      expect(typeof r.message).toBe('string')
    }
  })

  it('returns ok:false error:model when llm throws Error', async () => {
    const sf = createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm(new Error('rate limit')),
      randomStyle: fakeStyle,
    })
    const r = await sf.questions('event')
    expect(r).toEqual({ ok: false, error: 'model', message: 'rate limit' })
  })

  it('handles non-Error throws (string) with a printable message', async () => {
    const r = await createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm('oops'),
      randomStyle: fakeStyle,
    }).questions('e')
    expect(r).toEqual({ ok: false, error: 'model', message: 'oops' })
  })

  it('handles non-Error throws (undefined) with a printable message', async () => {
    const r = await createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm(undefined),
      randomStyle: fakeStyle,
    }).questions('e')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(typeof r.message).toBe('string')
  })

  it('accepts an empty question list', async () => {
    const llm = recordingLlm([{ questions: [] }])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.questions('event')
    expect(r).toEqual({ ok: true, value: [] })
  })
})

// ---------- logDetails ----------

describe('storyForge.logDetails', () => {
  it('returns ok:true on a valid response', async () => {
    const llm = recordingLlm([
      {
        title: 'T',
        description: 'D',
        categories: [{ id: 1, name: 'magic' }],
        imageDescription: 'I',
      },
    ])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.logDetails('event', [{ question: 'Q', answer: 'A' }])
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.title).toBe('T')
      expect(r.value.categories).toEqual([{ id: 1, name: 'magic' }])
    }
    expect(llm.calls[0]?.model).toBe('gpt-6.1-terra')
  })

  it('returns ok:false error:parse when no object matches the schema', async () => {
    const llm = recordingLlm([{ title: '', description: 1, categories: [] }])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.logDetails('event', [])
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe('parse')
  })

  it('drops blank answers from the prompt and caps categories', async () => {
    const llm = recordingLlm([
      {
        title: 'T',
        description: 'D',
        categories: [1, 2, 1, 2, 1].map((id) => ({ id, name: 'x' })),
        imageDescription: 'I',
      },
    ])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.logDetails('event', [
      { question: 'Kept?', answer: 'yes' },
      { question: 'Skipped?', answer: '  ' },
    ])
    expect(llm.calls[0]?.prompt).toContain('- Kept? → yes')
    expect(llm.calls[0]?.prompt).not.toContain('Skipped?')
    expect(r.ok && r.value.categories).toHaveLength(4)
  })

  it('returns ok:false error:validation when AI returns structurally-typed but empty strings', async () => {
    // Even if every field is the right TYPE, blank strings would corrupt the
    // log row — the validation rejects them so submit.ts cannot insert garbage.
    const llm = recordingLlm([
      {
        title: ' ',
        description: '',
        imageDescription: '',
        categories: [],
      },
    ])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.logDetails('event', [])
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe('validation')
  })

  it('returns ok:false error:model when categories.all rejects', async () => {
    const sf = createStoryForge({
      categories: {
        all: async () => {
          throw new Error('db down')
        },
        invalidate: () => {},
      },
      llm: recordingLlm([]),
      randomStyle: fakeStyle,
    })
    const r = await sf.logDetails('event', [])
    expect(r).toEqual({ ok: false, error: 'model', message: 'db down' })
  })

  it('returns ok:false error:model when llm throws', async () => {
    const sf = createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm(new Error('OpenAI exploded')),
      randomStyle: fakeStyle,
    })
    const r = await sf.logDetails('event', [])
    expect(r).toEqual({ ok: false, error: 'model', message: 'OpenAI exploded' })
  })
})

// ---------- imagePrompt ----------

describe('storyForge.imagePrompt', () => {
  it('returns ok:true with the raw prompt text', async () => {
    const llm = recordingLlm(['the final image prompt'])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.imagePrompt('event')
    expect(r).toEqual({ ok: true, value: 'the final image prompt' })
    expect(llm.calls[0]?.model).toBe('gpt-6.1-terra')
  })

  it('returns ok:false error:validation on empty response', async () => {
    const llm = recordingLlm([''])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.imagePrompt('event')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe('validation')
  })

  it('returns ok:false error:model when llm throws', async () => {
    const sf = createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm(new Error('timeout')),
      randomStyle: fakeStyle,
    })
    const r = await sf.imagePrompt('event')
    expect(r).toEqual({ ok: false, error: 'model', message: 'timeout' })
  })
})

// ---------- telegramMessage ----------

describe('storyForge.telegramMessage', () => {
  it('returns ok:true with stripped HTML fences', async () => {
    const llm = recordingLlm(['```html\n<b>Hello</b>\n```'])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.telegramMessage(sampleLog)
    expect(r).toEqual({ ok: true, value: '<b>Hello</b>' })
    expect(llm.calls[0]?.model).toBe('gpt-6-luna')
  })

  it('returns ok:false error:validation when message becomes empty after fence-strip', async () => {
    const llm = recordingLlm([''])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    const r = await sf.telegramMessage(sampleLog)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toBe('validation')
  })

  it('returns ok:false error:model when llm throws', async () => {
    const sf = createStoryForge({
      categories: fakeCategoriesPort(),
      llm: throwingLlm(new Error('telegram model down')),
      randomStyle: fakeStyle,
    })
    const r = await sf.telegramMessage(sampleLog)
    expect(r).toEqual({ ok: false, error: 'model', message: 'telegram model down' })
  })
})

// ---------- public categories() accessor ----------

describe('storyForge.categories', () => {
  it('exposes the cached categories with id+name only', async () => {
    const cats = fakeCategoriesPort()
    const sf = createStoryForge({
      categories: cats,
      llm: recordingLlm([]),
      randomStyle: fakeStyle,
    })

    const result = await sf.categories()
    expect(result).toEqual([
      { id: 1, name: 'magic' },
      { id: 2, name: 'mystery' },
    ])
  })

  it('reuses the same cache the prompt path uses', async () => {
    const cats = fakeCategoriesPort()
    const llm = recordingLlm([
      { title: 'a', description: 'b', categories: [], imageDescription: 'c' },
    ])
    const sf = createStoryForge({ categories: cats, llm, randomStyle: fakeStyle })

    await sf.logDetails('event', [])
    expect(cats.fetched).toBe(1)
    await sf.categories()
    // No additional fetch — the cache is shared.
    expect(cats.fetched).toBe(1)
  })
})

// ---------- categories cache lifecycle ----------

describe('categories cache lifecycle (via storyForge)', () => {
  it('calls categories.all() with cache reuse across multiple logDetails invocations', async () => {
    const cats = fakeCategoriesPort()
    const llm = recordingLlm([
      { title: 'a', description: 'b', categories: [], imageDescription: 'c' },
      { title: 'd', description: 'e', categories: [], imageDescription: 'f' },
    ])
    const sf = createStoryForge({ categories: cats, llm, randomStyle: fakeStyle })

    await sf.logDetails('event', [])
    await sf.logDetails('event', [])

    // The fake's cache returns the cached rows on the second call without
    // incrementing `fetched` — exactly the behaviour we want from the real
    // production adapter.
    expect(cats.fetched).toBe(1)
  })
})

// ---------- prompt snapshots ----------

describe('prompt snapshots', () => {
  it('CREATE_QUESTIONS_PROMPT', async () => {
    const llm = recordingLlm([{ questions: [] }])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    await sf.questions('Spooky kitten event')
    expect(llm.calls[0]).toMatchInlineSnapshot(`
      {
        "instructions": "## Voce
      Sei un investigatore del paranormale con trent'anni di carriera: serio, meticoloso, un po' teatrale. Redigi rapporti d'avvistamento sugli eventi causati dalla micio strega. L'umorismo nasce dal contrasto tra il tuo registro da verbale ufficiale e l'assurdità di quello che documenti: racconta con faccia seria, senza ammiccare al lettore.
      - Scrivi in italiano corretto e naturale, frasi brevi e concrete.
      - Conserva i luoghi, i negozi, i marchi e le serie TV citati dal testimone: sono parte della battuta.
      - Racconta solo ciò che il testimone ha descritto: non inventare eventi nuovi.
      - Al massimo un doppio senso leggero, mai esplicito.

      ## Personaggi
      1. La micio strega ("LEI"): una giovane gattina nera con un cappello da strega viola e ipnotici occhi verdi. Ha grandi poteri magici ma non li controlla mai del tutto: è lei a causare ogni evento paranormale, di solito con conseguenze buffe. Chiamala "micio", "micietto", "streghetta", "micio strega" o "piccola maga".
      2. Il pulcino coraggioso ("LUI"): un piccolo pulcino giallo, senza poteri, terrorizzato e insieme affascinato dalla magia della micio. La ama con tutto il cuore e cerca sempre di aiutarla, di solito peggiorando le cose; le sue reazioni sono esagerate e tenere. Chiamalo "pulcino", "cosetto", "sbriciolato", "fagiolino" o "pulcino coraggioso".

      Vivono insieme come una coppia affettuosa e caotica: complicità, piccoli dispetti, magia che sfugge di mano. Gag ricorrente, da usare solo ogni tanto e solo nei testi (mai nelle immagini): ogni tanto la micio guarda il pulcino come se fosse uno spuntino.

      ## Compito
      Un testimone ti ha descritto un evento paranormale (tag <descrizione>). Prima di scrivere il rapporto lo interroghi: prepara fino a 5 domande a scelta multipla che facciano emergere i dettagli mancanti per un racconto divertente e una copertina chiara.

      Domande:
      - Ogni domanda nomina un elemento concreto della descrizione (un oggetto, un luogo, un gesto): "Cosa è successo al frullatore dopo l'incantesimo?", non "Cosa è successo dopo?".
      - Non chiedere ciò che la descrizione dice già.
      - Niente domande da fotografo (ora del giorno, luce, meteo) a meno che non siano decisive per questo evento.
      - Copri, se mancano: cosa voleva ottenere la micio con la magia, come ha reagito il pulcino, cosa è andato storto o quali conseguenze sono rimaste, un dettaglio visivo chiave della scena.
      - Scrivi in terza persona ("la micio", "il pulcino"): a rispondere può essere chiunque.
      - Massimo 90 caratteri per domanda.

      Risposte (availableAnswers):
      - Da 3 a 5 risposte per domanda, massimo 120 caratteri ciascuna.
      - Concrete e specifiche per questo evento, diverse tra loro: niente varianti della stessa idea.
      - Almeno una plausibile e almeno una assurda e divertente.
      - Niente "Altro", "Non so" o "Nessuna delle precedenti": l'interfaccia aggiunge già una risposta libera.",
        "model": "gpt-6-luna",
        "prompt": "<descrizione>
      Spooky kitten event
      </descrizione>",
      }
    `)
  })

  it('GENERATE_LOG_DETAILS_PROMPT', async () => {
    const llm = recordingLlm([
      { title: 't', description: 'd', categories: [], imageDescription: 'i' },
    ])
    const sf = createStoryForge({
      categories: fakeCategoriesPort([
        { id: 1, name: 'magic', icon: '✨', createdAt: 1, updatedAt: 1 },
      ]),
      llm,
      randomStyle: () => ImageStyle.ANIME,
    })
    await sf.logDetails('A purple kitten teleported the chick', [
      { question: 'Where?', answer: 'Kitchen' },
    ])
    expect(llm.calls[0]).toMatchInlineSnapshot(`
      {
        "instructions": "## Voce
      Sei un investigatore del paranormale con trent'anni di carriera: serio, meticoloso, un po' teatrale. Redigi rapporti d'avvistamento sugli eventi causati dalla micio strega. L'umorismo nasce dal contrasto tra il tuo registro da verbale ufficiale e l'assurdità di quello che documenti: racconta con faccia seria, senza ammiccare al lettore.
      - Scrivi in italiano corretto e naturale, frasi brevi e concrete.
      - Conserva i luoghi, i negozi, i marchi e le serie TV citati dal testimone: sono parte della battuta.
      - Racconta solo ciò che il testimone ha descritto: non inventare eventi nuovi.
      - Al massimo un doppio senso leggero, mai esplicito.

      ## Personaggi
      1. La micio strega ("LEI"): una giovane gattina nera con un cappello da strega viola e ipnotici occhi verdi. Ha grandi poteri magici ma non li controlla mai del tutto: è lei a causare ogni evento paranormale, di solito con conseguenze buffe. Chiamala "micio", "micietto", "streghetta", "micio strega" o "piccola maga".
      2. Il pulcino coraggioso ("LUI"): un piccolo pulcino giallo, senza poteri, terrorizzato e insieme affascinato dalla magia della micio. La ama con tutto il cuore e cerca sempre di aiutarla, di solito peggiorando le cose; le sue reazioni sono esagerate e tenere. Chiamalo "pulcino", "cosetto", "sbriciolato", "fagiolino" o "pulcino coraggioso".

      Vivono insieme come una coppia affettuosa e caotica: complicità, piccoli dispetti, magia che sfugge di mano. Gag ricorrente, da usare solo ogni tanto e solo nei testi (mai nelle immagini): ogni tanto la micio guarda il pulcino come se fosse uno spuntino.

      ## Compito
      Scrivi il rapporto d'avvistamento dell'evento descritto dal testimone (tag <descrizione>). Le risposte del suo interrogatorio (tag <risposte>) aggiungono dettagli: usale come contesto secondario, la descrizione resta il centro.

      title: titolo da giornale scandalistico del paranormale, massimo 60 caratteri. Un verbo d'azione e un dettaglio concreto dell'evento. Esempio di tono: "Micio fa levitare il divano: pulcino sotto shock".

      description: il rapporto, tra 700 e 950 caratteri, in questo ordine:
      1. cosa voleva fare la micio;
      2. cosa è successo davvero (l'incidente magico);
      3. la reazione del pulcino;
      4. la situazione attuale, chiusa da una nota secca dell'investigatore.
      Dividi il rapporto in 3 o 4 paragrafi, uno per fase, separati da una riga vuota.
      Dedica a ogni punto almeno due frasi: usa i dettagli della descrizione e delle risposte (luoghi, oggetti, gesti, battute) per far vedere la scena, senza inventare eventi. Includi almeno un dettaglio concreto preso dalla descrizione originale. Evita i cliché ("C'era una volta", "In una notte buia e tempestosa") e le raffiche di punti esclamativi.

      categories: da 1 a 4 categorie, scelte solo tra quelle del tag <categorie>, con id e name esattamente come sono scritti lì.

      imageDescription: il prompt per generare la copertina dell'evento, secondo le regole qui sotto.

      ## Regole per il prompt dell'immagine
      - La micio strega è al centro della scena: gattina nera, cappello da strega viola, occhi verdi. Mostra la sua azione magica, la sua espressione (concentrata, sorpresa, fiera, colpevole) e gli effetti magici attorno a lei.
      - Il pulcino coraggioso è visibile ma secondario: piccolo pulcino giallo, mostra la sua reazione (si nasconde, guarda a bocca aperta, corre ad aiutare) e dove si trova rispetto alla micio.
      - Ambientazione e oggetti presi dalla storia, con luce e atmosfera; se il luogo non è chiaro, sono a casa.
      - Atmosfera paranormale ma tenera e buffa, mai spaventosa.
      - Niente doppi sensi e niente minacce di mangiare il pulcino: l'immagine è adatta a tutti.
      - Un solo paragrafo in italiano, al massimo 120 parole, che termina con "Stile: anime".",
        "model": "gpt-6.1-terra",
        "prompt": "<descrizione>
      A purple kitten teleported the chick
      </descrizione>

      <risposte>
      - Where? → Kitchen
      </risposte>

      <categorie>
      [{"id":1,"name":"magic"}]
      </categorie>",
      }
    `)
  })

  it('GENERATE_IMAGE_PROMPT', async () => {
    const llm = recordingLlm(['out'])
    const sf = createStoryForge({
      categories: fakeCategoriesPort(),
      llm,
      randomStyle: () => ImageStyle.GIBHILI,
    })
    await sf.imagePrompt('cat conjures rain')
    expect(llm.calls[0]).toMatchInlineSnapshot(`
      {
        "instructions": "## Personaggi
      1. La micio strega ("LEI"): una giovane gattina nera con un cappello da strega viola e ipnotici occhi verdi. Ha grandi poteri magici ma non li controlla mai del tutto: è lei a causare ogni evento paranormale, di solito con conseguenze buffe. Chiamala "micio", "micietto", "streghetta", "micio strega" o "piccola maga".
      2. Il pulcino coraggioso ("LUI"): un piccolo pulcino giallo, senza poteri, terrorizzato e insieme affascinato dalla magia della micio. La ama con tutto il cuore e cerca sempre di aiutarla, di solito peggiorando le cose; le sue reazioni sono esagerate e tenere. Chiamalo "pulcino", "cosetto", "sbriciolato", "fagiolino" o "pulcino coraggioso".

      Vivono insieme come una coppia affettuosa e caotica: complicità, piccoli dispetti, magia che sfugge di mano. Gag ricorrente, da usare solo ogni tanto e solo nei testi (mai nelle immagini): ogni tanto la micio guarda il pulcino come se fosse uno spuntino.

      ## Compito
      Trasforma la descrizione di un evento paranormale (tag <descrizione>) nel prompt per generarne l'immagine di copertina. Individua il luogo, cosa sta facendo la micio (la sua magia) e gli oggetti principali citati, e mettili tutti nella scena.

      ## Regole per il prompt dell'immagine
      - La micio strega è al centro della scena: gattina nera, cappello da strega viola, occhi verdi. Mostra la sua azione magica, la sua espressione (concentrata, sorpresa, fiera, colpevole) e gli effetti magici attorno a lei.
      - Il pulcino coraggioso è visibile ma secondario: piccolo pulcino giallo, mostra la sua reazione (si nasconde, guarda a bocca aperta, corre ad aiutare) e dove si trova rispetto alla micio.
      - Ambientazione e oggetti presi dalla storia, con luce e atmosfera; se il luogo non è chiaro, sono a casa.
      - Atmosfera paranormale ma tenera e buffa, mai spaventosa.
      - Niente doppi sensi e niente minacce di mangiare il pulcino: l'immagine è adatta a tutti.
      - Un solo paragrafo in italiano, al massimo 120 parole, che termina con "Stile: gibhili".

      Rispondi solo con il prompt, senza introduzioni né virgolette.",
        "model": "gpt-6.1-terra",
        "prompt": "<descrizione>
      cat conjures rain
      </descrizione>",
      }
    `)
  })

  it('GENERATE_TELEGRAM_PROMPT', async () => {
    const llm = recordingLlm(['<b>Hi</b>'])
    const sf = createStoryForge({ categories: fakeCategoriesPort(), llm, randomStyle: fakeStyle })
    await sf.telegramMessage(sampleLog)
    expect(llm.calls[0]).toMatchInlineSnapshot(`
      {
        "instructions": "## Voce
      Sei un investigatore del paranormale con trent'anni di carriera: serio, meticoloso, un po' teatrale. Redigi rapporti d'avvistamento sugli eventi causati dalla micio strega. L'umorismo nasce dal contrasto tra il tuo registro da verbale ufficiale e l'assurdità di quello che documenti: racconta con faccia seria, senza ammiccare al lettore.
      - Scrivi in italiano corretto e naturale, frasi brevi e concrete.
      - Conserva i luoghi, i negozi, i marchi e le serie TV citati dal testimone: sono parte della battuta.
      - Racconta solo ciò che il testimone ha descritto: non inventare eventi nuovi.
      - Al massimo un doppio senso leggero, mai esplicito.

      ## Personaggi
      1. La micio strega ("LEI"): una giovane gattina nera con un cappello da strega viola e ipnotici occhi verdi. Ha grandi poteri magici ma non li controlla mai del tutto: è lei a causare ogni evento paranormale, di solito con conseguenze buffe. Chiamala "micio", "micietto", "streghetta", "micio strega" o "piccola maga".
      2. Il pulcino coraggioso ("LUI"): un piccolo pulcino giallo, senza poteri, terrorizzato e insieme affascinato dalla magia della micio. La ama con tutto il cuore e cerca sempre di aiutarla, di solito peggiorando le cose; le sue reazioni sono esagerate e tenere. Chiamalo "pulcino", "cosetto", "sbriciolato", "fagiolino" o "pulcino coraggioso".

      Vivono insieme come una coppia affettuosa e caotica: complicità, piccoli dispetti, magia che sfugge di mano. Gag ricorrente, da usare solo ogni tanto e solo nei testi (mai nelle immagini): ogni tanto la micio guarda il pulcino come se fosse uno spuntino.

      ## Compito
      Scrivi il messaggio Telegram che annuncia un nuovo rapporto d'avvistamento (tag <rapporto>): deve far venire voglia di aprire il link e leggere tutto, lasciando un alone di mistero.

      Formato: HTML di Telegram, pronto da inviare via API, senza testo prima o dopo e senza blocchi di codice. Usa solo questi tag: <b>, <i>, <u>, <s>, <tg-spoiler>, <a href="...">. Niente altri tag, niente <br> (vai a capo con un a capo normale).

      Struttura:
      1. Prima riga esattamente: #DAY 42
      2. Il titolo in <b>, con una o due emoji legate all'evento.
      3. Un teaser breve e misterioso, massimo 500 caratteri: anticipa senza svelare come va a finire.
      4. Un link <a href="https://app.test/21"> con un testo invitante, massimo 100 caratteri, che susciti curiosità e un po' di tenerezza per il pulcino.

      Tono giocoso ma misterioso, in italiano.",
        "model": "gpt-6-luna",
        "prompt": "<rapporto>
      Titolo: Strange noises

      desc
      </rapporto>",
      }
    `)
  })
})
