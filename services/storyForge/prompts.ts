// cspell:disable
import { ARRAY_LIMITS, CHARACTER_LIMITS } from '@/constants'
import type { ImageStyle } from '@/data/enum/imageStyle'
import type { LogWithCategories } from '@/db/schema'
import { APP_URL } from '@/env/public'

/**
 * Every builder returns `instructions` (role, characters, rules) and `prompt`
 * (only the user's data, wrapped in tags so the model tells it apart from the
 * rules). Shared blocks come first and per-call values (style, id) mostly last, so the
 * provider can cache the stable prefix.
 */
export interface PromptParts {
  instructions: string
  prompt: string
}

interface AnswerInput {
  question: string
  answer: string
}

const CHARACTERS = `
## Personaggi
1. La micio strega ("LEI"): una giovane gattina nera con un cappello da strega viola e ipnotici occhi verdi. Ha grandi poteri magici ma non li controlla mai del tutto: è lei a causare ogni evento paranormale, di solito con conseguenze buffe. Chiamala "micio", "micietto", "streghetta", "micio strega" o "piccola maga".
2. Il pulcino coraggioso ("LUI"): un piccolo pulcino giallo, senza poteri, terrorizzato e insieme affascinato dalla magia della micio. La ama con tutto il cuore e cerca sempre di aiutarla, di solito peggiorando le cose; le sue reazioni sono esagerate e tenere. Chiamalo "pulcino", "cosetto", "sbriciolato", "fagiolino" o "pulcino coraggioso".

Vivono insieme come una coppia affettuosa e caotica: complicità, piccoli dispetti, magia che sfugge di mano. Gag ricorrente, da usare solo ogni tanto e solo nei testi (mai nelle immagini): ogni tanto la micio guarda il pulcino come se fosse uno spuntino.
`.trim()

const VOICE = `
## Voce
Sei un investigatore del paranormale con trent'anni di carriera: serio, meticoloso, un po' teatrale. Redigi rapporti d'avvistamento sugli eventi causati dalla micio strega. L'umorismo nasce dal contrasto tra il tuo registro da verbale ufficiale e l'assurdità di quello che documenti: racconta con faccia seria, senza ammiccare al lettore.
- Scrivi in italiano corretto e naturale, frasi brevi e concrete.
- Conserva i luoghi, i negozi, i marchi e le serie TV citati dal testimone: sono parte della battuta.
- Racconta solo ciò che il testimone ha descritto: non inventare eventi nuovi.
- Al massimo un doppio senso leggero, mai esplicito.
`.trim()

// Brands, shops and TV series stay in the image prompt on purpose (owner's call):
// they are part of the joke, and a refusal only costs one regenerated cover.
const imageRules = (style: ImageStyle) =>
  `
## Regole per il prompt dell'immagine
- La micio strega è al centro della scena: gattina nera, cappello da strega viola, occhi verdi. Mostra la sua azione magica, la sua espressione (concentrata, sorpresa, fiera, colpevole) e gli effetti magici attorno a lei.
- Il pulcino coraggioso è visibile ma secondario: piccolo pulcino giallo, mostra la sua reazione (si nasconde, guarda a bocca aperta, corre ad aiutare) e dove si trova rispetto alla micio.
- Ambientazione e oggetti presi dalla storia, con luce e atmosfera; se il luogo non è chiaro, sono a casa.
- Atmosfera paranormale ma tenera e buffa, mai spaventosa.
- Niente doppi sensi e niente minacce di mangiare il pulcino: l'immagine è adatta a tutti.
- Un solo paragrafo in italiano, al massimo ${CHARACTER_LIMITS.IMAGE_PROMPT_WORDS} parole, che termina con "Stile: ${style}".
`.trim()

const tag = (name: string, body: string) => `<${name}>\n${body}\n</${name}>`

// --- refine: follow-up questions ---------------------------------------------

const QUESTIONS_INSTRUCTIONS = `
${VOICE}

${CHARACTERS}

## Compito
Un testimone ti ha descritto un evento paranormale (tag <descrizione>). Prima di scrivere il rapporto lo interroghi: prepara fino a ${ARRAY_LIMITS.MAX_QUESTIONS} domande a scelta multipla che facciano emergere i dettagli mancanti per un racconto divertente e una copertina chiara.

Domande:
- Ogni domanda nomina un elemento concreto della descrizione (un oggetto, un luogo, un gesto): "Cosa è successo al frullatore dopo l'incantesimo?", non "Cosa è successo dopo?".
- Non chiedere ciò che la descrizione dice già.
- Niente domande da fotografo (ora del giorno, luce, meteo) a meno che non siano decisive per questo evento.
- Copri, se mancano: cosa voleva ottenere la micio con la magia, come ha reagito il pulcino, cosa è andato storto o quali conseguenze sono rimaste, un dettaglio visivo chiave della scena.
- Scrivi in terza persona ("la micio", "il pulcino"): a rispondere può essere chiunque.
- Massimo ${CHARACTER_LIMITS.QUESTION} caratteri per domanda.

Risposte (availableAnswers):
- Da 3 a ${ARRAY_LIMITS.MAX_ANSWERS} risposte per domanda, massimo ${CHARACTER_LIMITS.ANSWER} caratteri ciascuna.
- Concrete e specifiche per questo evento, diverse tra loro: niente varianti della stessa idea.
- Almeno una plausibile e almeno una assurda e divertente.
- Niente "Altro", "Non so" o "Nessuna delle precedenti": l'interfaccia aggiunge già una risposta libera.
`.trim()

export function CREATE_QUESTIONS_PROMPT(description: string): PromptParts {
  return {
    instructions: QUESTIONS_INSTRUCTIONS,
    prompt: tag('descrizione', description),
  }
}

// --- submit: title, report, categories, image description --------------------

interface GenerateLogDetailsPromptParams {
  description: string
  answers: AnswerInput[]
  categories: { id: number; name: string }[]
  currentStyle: ImageStyle
}

export function GENERATE_LOG_DETAILS_PROMPT({
  description,
  answers,
  categories,
  currentStyle,
}: GenerateLogDetailsPromptParams): PromptParts {
  const instructions = `
${VOICE}

${CHARACTERS}

## Compito
Scrivi il rapporto d'avvistamento dell'evento descritto dal testimone (tag <descrizione>). Le risposte del suo interrogatorio (tag <risposte>) aggiungono dettagli: usale come contesto secondario, la descrizione resta il centro.

title: titolo da giornale scandalistico del paranormale, massimo ${CHARACTER_LIMITS.GENERATED_TITLE} caratteri. Un verbo d'azione e un dettaglio concreto dell'evento. Esempio di tono: "Micio fa levitare il divano: pulcino sotto shock".

description: il rapporto, tra ${CHARACTER_LIMITS.GENERATED_DESCRIPTION_MIN} e ${CHARACTER_LIMITS.GENERATED_DESCRIPTION} caratteri, in questo ordine:
1. cosa voleva fare la micio;
2. cosa è successo davvero (l'incidente magico);
3. la reazione del pulcino;
4. la situazione attuale, chiusa da una nota secca dell'investigatore.
Dividi il rapporto in 3 o 4 paragrafi, uno per fase, separati da una riga vuota.
Dedica a ogni punto almeno due frasi: usa i dettagli della descrizione e delle risposte (luoghi, oggetti, gesti, battute) per far vedere la scena, senza inventare eventi. Includi almeno un dettaglio concreto preso dalla descrizione originale. Evita i cliché ("C'era una volta", "In una notte buia e tempestosa") e le raffiche di punti esclamativi.

categories: da 1 a ${ARRAY_LIMITS.MAX_CATEGORIES} categorie, scelte solo tra quelle del tag <categorie>, con id e name esattamente come sono scritti lì.

imageDescription: il prompt per generare la copertina dell'evento, secondo le regole qui sotto.

${imageRules(currentStyle)}
`.trim()

  const answered = answers.filter((a) => a.answer.trim())
  const prompt = [
    tag('descrizione', description),
    tag(
      'risposte',
      answered.length
        ? answered.map((a) => `- ${a.question} → ${a.answer}`).join('\n')
        : '(nessuna)',
    ),
    tag('categorie', JSON.stringify(categories)),
  ].join('\n\n')

  return { instructions, prompt }
}

// --- image prompt fallback (row has no imageDescription) ---------------------

interface GenerateImagePromptParams {
  description: string
  imageStyle: ImageStyle
}

export function GENERATE_IMAGE_PROMPT({
  description,
  imageStyle,
}: GenerateImagePromptParams): PromptParts {
  const instructions = `
${CHARACTERS}

## Compito
Trasforma la descrizione di un evento paranormale (tag <descrizione>) nel prompt per generarne l'immagine di copertina. Individua il luogo, cosa sta facendo la micio (la sua magia) e gli oggetti principali citati, e mettili tutti nella scena.

${imageRules(imageStyle)}

Rispondi solo con il prompt, senza introduzioni né virgolette.
`.trim()

  return { instructions, prompt: tag('descrizione', description) }
}

// --- Telegram teaser ---------------------------------------------------------

interface GenerateTelegramPromptParams {
  log: LogWithCategories
}

export function GENERATE_TELEGRAM_PROMPT({ log }: GenerateTelegramPromptParams): PromptParts {
  const instructions = `
${VOICE}

${CHARACTERS}

## Compito
Scrivi il messaggio Telegram che annuncia un nuovo rapporto d'avvistamento (tag <rapporto>): deve far venire voglia di aprire il link e leggere tutto, lasciando un alone di mistero.

Formato: HTML di Telegram, pronto da inviare via API, senza testo prima o dopo e senza blocchi di codice. Usa solo questi tag: <b>, <i>, <u>, <s>, <tg-spoiler>, <a href="...">. Niente altri tag, niente <br> (vai a capo con un a capo normale).

Struttura:
1. Prima riga esattamente: #DAY ${log.id * 2}
2. Il titolo in <b>, con una o due emoji legate all'evento.
3. Un teaser breve e misterioso, massimo ${CHARACTER_LIMITS.TELEGRAM_DESCRIPTION} caratteri: anticipa senza svelare come va a finire.
4. Un link <a href="${APP_URL}/${log.id}"> con un testo invitante, massimo ${CHARACTER_LIMITS.TELEGRAM_LINK} caratteri, che susciti curiosità e un po' di tenerezza per il pulcino.

Tono giocoso ma misterioso, in italiano.
`.trim()

  const prompt = tag('rapporto', `Titolo: ${log.title}\n\n${log.description}`)

  return { instructions, prompt }
}
