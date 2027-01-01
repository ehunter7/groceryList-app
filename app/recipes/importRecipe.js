// Turns a recipe link or pasted recipe text into a draft for the recipe form. No AI:
// websites are read from the recipe details they publish for search engines (schema.org
// JSON-LD), social posts from their caption, and text is sorted into parts by its headings, bullets and amounts.

const MAX_DESCRIPTION = 500
const MAX_ROW = 1000
const FETCH_TIMEOUT = 15000

// An error whose message can be shown to the person as it is.
export class ImportError extends Error {}

// ---------- Shared text helpers ----------

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', deg: '°', ndash: '–', mdash: '—',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', frasl: '/', times: '×',
  frac12: '½', frac14: '¼', frac34: '¾', eacute: 'é', egrave: 'è', ntilde: 'ñ', ccedil: 'ç',
}

const fromCode = (code, original) => {
  try {
    return String.fromCodePoint(code)
  } catch {
    return original
  }
}

const decodeOnce = (text) =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z]+\d*);/gi, (match, name) => {
    if (/^#x/i.test(name)) return fromCode(parseInt(name.slice(2), 16), match)
    if (name[0] === '#') return fromCode(parseInt(name.slice(1), 10), match)
    return ENTITIES[name] ?? ENTITIES[name.toLowerCase()] ?? match
  })

// Plain text from a value that may hold HTML (some sites escape it twice). Paragraphs,
// list items and line breaks become new lines.
const toText = (value) =>
  typeof value === 'string' || typeof value === 'number'
    ? decodeOnce(decodeOnce(String(value)))
        .replace(/<\s*(br|\/p|\/li|\/div|\/h\d)\b[^>]*>/gi, '\n')
        .replace(/<\/?[a-z][^>]*>/gi, '')
        .replace(/[\t\u00a0\u200b ]+/g, ' ')
        .replace(/ *\r?\n\s*/g, '\n')
        .trim()
    : ''

const oneLine = (value) => toText(value).replace(/\s+/g, ' ')

const shorten = (text, max) => {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).trim()}…`
}

// "1. Mix. 2. Bake." written as one paragraph becomes one entry per step.
const splitNumbered = (text) => text.split(/\s+(?=\d{1,2}[.)]\s+[A-Z])/)

// Emoji, including the invisible characters that join them.
const EMOJI = '(?:[\\ud83c-\\ud83e][\\udc00-\\udfff]|[\\u2300-\\u23ff\\u2600-\\u27bf\\u2b00-\\u2bff\\ufe0f\\u200d])'
const BULLET = new RegExp(`^(?:[\\s•◦▪▢□☐◻*·–—-]|${EMOJI})+`)
const NUMBERED = /^(?:step\s*)?\d{1,2}\s*[.):]\s+(?=\D)|^step\s*\d{1,2}\s*[-–—:.]?\s+/i

// Also drops prices ("($0.16)") and the stray comma some sites leave in brackets.
const cleanIngredient = (text) =>
  oneLine(text)
    .replace(BULLET, '')
    .replace(/\s*\(\$[\d.]+\)/g, '')
    .replace(/\(\s*,\s*/g, '(')
    .trim()
const cleanStep = (text) => oneLine(text).replace(BULLET, '').replace(NUMBERED, '').trim()

// A step longer than a form row allows continues in the next row, so nothing is lost.
const splitLong = (text) => {
  const rows = []
  let rest = text
  while (rest.length > MAX_ROW) {
    const cut = rest.slice(0, MAX_ROW)
    const at = Math.max(cut.lastIndexOf('. ') + 1, 0) || Math.max(cut.lastIndexOf(' '), 0) || MAX_ROW
    rows.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  return [...rows, rest]
}

const toRows = (list) =>
  list
    .filter(Boolean)
    .flatMap(splitLong)
    .map((content, index) => ({ step: index + 1, content }))

// Matches the values in app/config/categories.js.
const CATEGORY_WORDS = [
  [{ label: 'Dessert', value: 5 }, /\b(desserts?|cakes?|cookies?|brownies?|pies?|puddings?|candy|ice cream)\b/i],
  [{ label: 'Breakfast', value: 1 }, /\b(breakfast|brunch|pancakes?|waffles?|omelettes?)\b/i],
  [{ label: 'Snack', value: 2 }, /\b(snacks?|appetizers?|starters?|dips?)\b/i],
  [{ label: 'Dinner', value: 4 }, /\b(dinner|supper|main( course| dish)?|mains|entr[eé]es?)\b/i],
  [{ label: 'Lunch', value: 3 }, /\b(lunch|sandwich(es)?|salads?)\b/i],
]
const guessCategory = (text) => CATEGORY_WORDS.find(([, words]) => words.test(text))?.[0] ?? null

const timeFields = ({ prep = 0, cook = 0, total = 0 }) => {
  // Some recipes only give a total; the form has just prep and cook.
  const cooking = cook || Math.max(total - prep, 0)
  return { prepTime: prep ? String(prep) : '', cookTime: cooking ? String(cooking) : '' }
}

const makeDraft = ({ title, description, category, image, times, ingredients, steps, sourceUrl }) => ({
  title: shorten(title || '', 255),
  description: shorten(description || '', MAX_DESCRIPTION),
  category: category ?? null,
  image: image || '',
  ...timeFields(times ?? {}),
  ingredients: toRows(ingredients),
  instructions: toRows(steps),
  ...(sourceUrl ? { sourceUrl } : {}),
})

// ---------- Websites ----------

const asList = (value) => (Array.isArray(value) ? value : value == null ? [] : [value])
const hasType = (node, type) =>
  asList(node?.['@type']).some((t) => String(t).replace(/^.*[/:]/, '').toLowerCase() === type)

// The recipe may sit at the top, in a list, in @graph or inside the page it belongs to.
const findRecipe = (node, depth = 0) => {
  if (!node || typeof node !== 'object' || depth > 6) return null
  if (hasType(node, 'recipe')) return node
  for (const child of Object.values(node)) {
    const found = findRecipe(child, depth + 1)
    if (found) return found
  }
  return null
}

const parseJson = (raw) => {
  const text = raw.replace(/^\s*(<!--|\/\*<!\[CDATA\[\*\/|<!\[CDATA\[)/, '').replace(/(-->|\/\*\]\]>\*\/|\]\]>)\s*$/, '').trim()
  try {
    return JSON.parse(text)
  } catch {
    try {
      // Raw line breaks inside strings are a common mistake on recipe sites.
      return JSON.parse(
        text.replace(/"(?:[^"\\]|\\[\s\S])*"/g, (string) =>
          string.replace(/\r?\n/g, '\\n').replace(/[\u0000-\u001f]/g, ' '),
        ),
      )
    } catch {
      return null
    }
  }
}

// ISO 8601 durations such as PT1H30M, in minutes.
const isoMinutes = (value) => {
  const match = /^P(?:(\d+)D)?(?:T(?:([\d.]+)H)?(?:([\d.]+)M)?(?:[\d.]+S)?)?$/i.exec(String(value ?? '').trim())
  if (!match) return 0
  const [, days, hours, mins] = match
  return Math.round((Number(days) || 0) * 1440 + (Number(hours) || 0) * 60 + (Number(mins) || 0))
}

const httpsUrl = (value, base) => {
  let url = oneLine(value)
  if (url.startsWith('//')) url = `https:${url}`
  else if (url.startsWith('/')) url = (/^https?:\/\/[^/]+/i.exec(base)?.[0] ?? '') + url
  // iPhones only load secure addresses.
  return /^https?:\/\//i.test(url) ? url.replace(/^http:/i, 'https:') : ''
}

const imageUrl = (value, base) => {
  for (const item of asList(value)) {
    const url = httpsUrl(typeof item === 'string' ? item : asList(item?.url ?? item?.contentUrl)[0], base)
    if (url) return url
  }
  return ''
}

const stepsFrom = (value) =>
  asList(value).flatMap((item) => {
    if (typeof item === 'string') return toText(item).split('\n').flatMap(splitNumbered).map(cleanStep)
    if (!item || typeof item !== 'object') return []
    if (item.itemListElement) {
      const steps = stepsFrom(item.itemListElement).filter(Boolean)
      const name = hasType(item, 'howtosection') ? oneLine(item.name).replace(/:$/, '') : ''
      // Keep a section's name ("Sauce") with its first step.
      return name && steps.length ? [`${name}: ${steps[0]}`, ...steps.slice(1)] : steps
    }
    return [cleanStep(item.text || item.description || item.name)]
  })

const metaContent = (html, name) => {
  const tag = (html.match(/<meta\b[^>]*>/gi) ?? []).find((t) =>
    new RegExp(`(?:property|name)\\s*=\\s*["']${name}["']`, 'i').test(t),
  )
  const content = tag && /content\s*=\s*("([^"]*)"|'([^']*)')/i.exec(tag)
  return content ? content[2] ?? content[3] : ''
}

// The draft for a web page, or null when the page doesn't publish its recipe.
export const parseRecipeHtml = (html, url) => {
  const scripts = html.matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)
  let recipe = null
  for (const [, raw] of scripts) {
    recipe = findRecipe(parseJson(raw))
    if (recipe) break
  }
  if (!recipe) return null

  const ingredients = asList(recipe.recipeIngredient ?? recipe.ingredients)
    .flatMap((item) => toText(item).split('\n'))
    .map(cleanIngredient)
  const steps = stepsFrom(recipe.recipeInstructions)
  if (!ingredients.some(Boolean) && !steps.some(Boolean)) return null

  const title = oneLine(recipe.name) || oneLine(metaContent(html, 'og:title'))
  return makeDraft({
    title,
    description: oneLine(recipe.description),
    category:
      guessCategory(asList(recipe.recipeCategory).map(oneLine).join(', ')) ?? guessCategory(title),
    image: imageUrl(recipe.image, url) || httpsUrl(metaContent(html, 'og:image'), url),
    times: {
      prep: isoMinutes(recipe.prepTime),
      cook: isoMinutes(recipe.cookTime),
      total: isoMinutes(recipe.totalTime),
    },
    ingredients,
    steps,
    sourceUrl: url,
  })
}

// ---------- Pasted text and captions ----------

const HEADINGS = [
  ['ingredients', /^(?:the |recipe )?ingredients?(?: list)?$|^(?:what )?you(?:'|’)?(?:ll)? (?:will )?need$|^shopping list$/i],
  [
    'steps',
    /^(?:the |cooking |recipe )?(?:instructions?|directions?|method|preparation|steps?|procedure)$|^how (?:to|i) (?:make|cook|prepare)(?: it| this| them)?$|^to make$/i,
  ],
  ['notes', /^(?:recipe |cook(?:'|’)?s )?(?:notes?|tips?)$/i],
  ['skip', /^nutrition(?:al)?(?: facts| information| info)?$|^(?:equipment|video|comments|reviews|related recipes)$/i],
]

const UNIT =
  'cups?|c|tbsps?|tablespoons?|tsps?|teaspoons?|oz|ounces?|fl|lbs?|pounds?|g|grams?|kg|ml|l|lit(?:er|re)s?|pints?|quarts?|cloves?|cans?|jars?|packages?|pkgs?|packets?|sticks?|slices?|pinch(?:es)?|dash(?:es)?|handfuls?|bunch(?:es)?|sprigs?|heads?|stalks?|large|medium|small|whole'
const NUMBER = '(?:\\d+(?:[.,/⁄]\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])'
const AMOUNT = new RegExp(`^(?:about |approx\\.? |~)?${NUMBER}(?:\\s*(?:[-–—]|to|and|x)?\\s*${NUMBER})*\\s*(?:(?:${UNIT})\\b|[a-z(])`, 'i')
const LOOSE_AMOUNT = /^(?:a|an|one|two|three|some)\s+(?:pinch|dash|handful|bunch|few|splash|drizzle|cup|can|clove)\b|\bto taste$/i
const looksLikeIngredient = (line) => line.length <= 120 && (AMOUNT.test(line) || LOOSE_AMOUNT.test(line))

const DURATION = String.raw`(?:\d+(?:[.,]\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m)\b[\s,]*(?:and\s+)?)+`
const TIMES = new RegExp(
  `\\b(prep(?:aration)?|cook(?:ing)?|bak(?:e|ing)|total)(?:\\s*time)?\\s*[:\\-–—]?\\s*(${DURATION})`,
  'gi',
)
const readMinutes = (text) => {
  const sum = (unit) =>
    [...text.matchAll(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(?:${unit})\\b`, 'gi'))].reduce(
      (total, [, n]) => total + Number(n.replace(',', '.')),
      0,
    )
  return Math.round(sum('hours?|hrs?|h') * 60 + sum('minutes?|mins?|m'))
}

// Lines such as "Prep time: 10 min | Cook: 1 hr" or "Serves 4".
const SERVES = /^(?:serves|servings?|yields?|makes)\b\s*:?\s*\S.{0,60}$/i
const JUNK = /^(?:save|print|pin|share|jump to recipe|print recipe|rate this recipe|advertisement|us customary|metric|(?:[1-3]x\s*)+|[\d.]+ from \d+ (?:votes?|reviews?))$/i

// Lines that are only a link or hashtags.
const NOT_RECIPE = /^(?:https?:\/\/\S+|(?:#[^\s#]+\s*)+)$/i

const headingOf = (line) => {
  // Headings often come with markup, emoji or a note in brackets around them.
  const text = line.replace(/[*_#]/g, '').replace(/\([^)]*\)/g, '').replace(/^[^a-z]+|[^a-z)]+$/gi, '').trim()
  return HEADINGS.find(([, pattern]) => pattern.test(text))?.[0] ?? null
}

// "Ingredients: 2 eggs, 1 cup milk" — a heading with its contents on the same line.
const inlineHeading = (line) => {
  const match = /^\W*([a-z’' ]{4,24}):\s*(\S.*)$/i.exec(line)
  const kind = match && headingOf(match[1])
  return kind ? { kind, rest: match[2] } : null
}

// "✨190g oats ✨50g flour": captions often use one emoji per ingredient on a single line.
const splitEmojiList = (line) => {
  const parts = line.split(new RegExp(`${EMOJI}+`)).map((part) => part.trim()).filter(Boolean)
  return parts.filter(looksLikeIngredient).length >= 3 ? parts : [line]
}

// Calories and macros, and requests to follow or share: not ingredients or steps.
const MACROS =
  /^(?:(?:k?cals?|calories|protein|carbs?|fats?|fib(?:er|re)|macros?)\b(?:\s*[:–-]|\s+\d).*|macros?\b.*|\d+\s*(?:k?cals?|calories|g\s*(?:protein|carbs?|fats?|fib(?:er|re))))$/i
const PROMO = /^(?:follow|save|share|tag|comment|like|dm)\b.*\b(?:more|this|friends?|below|recipes?|later|next|me|link)\b/i

// How steps tend to start, for recipes that run on from the ingredients without a heading.
const STEP_START =
  /^(?:(?:first|then|next|in an?|in the|to an?|on an?)\b|(?:pre-?heat|heat|mix|combine|add|bake|stir|whisk|cook|place|pour|blend|blitz|roll|melt|set|fold|cut|chop|slice|season|boil|simmer|fry|saut[eé]|toss|cream|beat|line|spread|grease|bring|put|marinate|drain|serve|mash|form|shape|scoop|cover|store|remove|transfer|let|knead|grill|roast|brush|sprinkle|top)\s+\S+\s+\S+)/i
const startsSteps = (line) => NUMBERED.test(line) || (!looksLikeIngredient(line) && (line.length > 80 || STEP_START.test(line)))

// Captions may open with a whole paragraph; its first sentence makes a better name.
const splitTitle = (line) => {
  if (line.length <= 80) return [line, '']
  const match = new RegExp(`^(.{3,80}?)(?:[.!?…]+(?=\\s)|\\s*${EMOJI}|\\s[-–—(])`).exec(line)
  return match ? [match[1], line] : [shorten(line, 80), line]
}

// Commas separate ingredients only when every part has its own amount.
const splitInlineIngredients = (text) => {
  const parts = text.split(/\s*[,;]\s*/)
  return parts.length > 1 && parts.every(looksLikeIngredient) ? parts : [text]
}

export const parseRecipeText = (input) => {
  const lines = toText(input)
    .replace(/(\d)\ufe0f?\u20e3/g, ' $1. ') // number emoji
    .split('\n')
    .flatMap(splitEmojiList)
    .map((line) => line.trim())
    .filter(Boolean)
  const hasHeadings = lines.some((line) => headingOf(line) || inlineHeading(line))
  const hasStepsHeading = lines.some((line) => (headingOf(line) ?? inlineHeading(line)?.kind) === 'steps')
  const found = { title: '', intro: [], ingredients: [], steps: [], notes: [] }
  const times = {}
  let section = 'intro'
  let stepGroup = ''

  const add = (kind, line) => {
    if (kind === 'ingredients') {
      splitInlineIngredients(line).map(cleanIngredient).forEach((item) => found.ingredients.push(item))
    } else if (kind === 'steps') {
      splitNumbered(line).map(cleanStep).filter(Boolean).forEach((step) => {
        found.steps.push(stepGroup ? `${stepGroup}: ${step}` : step)
        stepGroup = ''
      })
    } else if (kind === 'notes') found.notes.push(line)
  }

  for (const line of lines) {
    const heading = headingOf(line)
    if (heading) {
      section = heading
      continue
    }
    const inline = inlineHeading(line)
    if (inline) {
      section = inline.kind
      add(section, inline.rest)
      continue
    }
    if (section === 'skip' || JUNK.test(line) || NOT_RECIPE.test(line)) continue

    if (section === 'intro') {
      const timed = [...line.matchAll(TIMES)]
      // Only a line about times, not a sentence that happens to mention one.
      if (timed.length && line.replace(TIMES, '').replace(/[^a-z]/gi, '').length <= 12) {
        timed.forEach(([, name, value]) => {
          const key = /^prep/i.test(name) ? 'prep' : /^total/i.test(name) ? 'total' : 'cook'
          times[key] = readMinutes(value)
        })
        continue
      }
      const bare = line.replace(BULLET, '')
      if (!SERVES.test(bare) && found.title) {
        // Lists often start without a heading: amounts first, then the method.
        if (!NUMBERED.test(bare) && looksLikeIngredient(bare)) {
          add('ingredients', line)
          continue
        }
        if (!hasHeadings && (NUMBERED.test(bare) || found.ingredients.length)) {
          add(startsSteps(bare) || bare.length > 40 || found.steps.length ? 'steps' : 'ingredients', line)
          continue
        }
      }
      if (!found.title) {
        if (!hasHeadings && looksLikeIngredient(bare)) add('ingredients', line)
        else if (!hasHeadings && found.ingredients.length) add('steps', line)
        else {
          const [name, rest] = splitTitle(line)
          if (rest) found.intro.push(rest)
          found.title = name
            .replace(/^[#*_]+\s+|[*_]{2,}/g, '')
            .replace(/(?:^|\s)#[^\s#]+/g, '')
            .replace(/^recipe\s*:\s*/i, '')
            .replace(/[\s:]+$/, '')
            .trim()
        }
      } else found.intro.push(line)
      continue
    }

    // "For the sauce:" — a part of the recipe, not something to buy or do.
    if (/:$/.test(line) && line.length <= 50) {
      if (section === 'steps') stepGroup = cleanStep(line).replace(/:$/, '')
      continue
    }
    if (MACROS.test(line.replace(BULLET, '')) || PROMO.test(line.replace(BULLET, ''))) continue
    if (section === 'ingredients' && !hasStepsHeading && found.ingredients.length && startsSteps(line.replace(BULLET, ''))) {
      section = 'steps'
    }
    add(section, line)
  }

  return makeDraft({
    title: oneLine(found.title),
    description: [...found.intro, ...found.notes].join('\n'),
    category: guessCategory(found.title),
    times,
    ingredients: found.ingredients,
    steps: found.steps,
  })
}

// ---------- Social posts ----------

// Instagram and similar pages carry the post's caption in their preview details, as
// 'Name on Instagram: "caption"'.
const captionOf = (html) =>
  ['og:title', 'og:description']
    .map((name) => toText(metaContent(html, name)))
    .map((text) => /^[^"“\n]{0,200}:\s*["“]([\s\S]*)["”]\.?\s*$/.exec(text)?.[1] ?? text)
    .sort((a, b) => b.length - a.length)[0]

// The draft for a post whose caption holds the recipe, or null.
export const parseRecipePost = (html, url) => {
  const draft = parseRecipeText(captionOf(html))
  if (draft.ingredients.length < 2) return null
  return {
    ...draft,
    image: httpsUrl(metaContent(html, 'og:image'), url),
    sourceUrl: url.replace(/[?#].*$/, ''),
  }
}

const SOCIAL = /^https:\/\/(?:[\w-]+\.)*(?:instagram|facebook|tiktok|threads)\.(?:com|net)\//i

// ---------- Link or text ----------

const findUrl = (text) => {
  const match = /https?:\/\/[^\s<>"]+/i.exec(text)
  if (match) return match[0].replace(/[),.;!?\]]+$/, '')
  // A bare address such as example.com/recipe, when that's all there is.
  return /^(?:[a-z\d-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(text) ? `https://${text}` : null
}

const fetchPage = async (url) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT)
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'text/html' } })
    if (!response.ok) {
      throw new ImportError(
        response.status === 404 || response.status === 410
          ? "That page doesn't exist. Check the link and try again."
          : "That website wouldn't share the page. Open it, copy the recipe's text and paste it here instead.",
      )
    }
    return { html: await response.text(), url: response.url || url }
  } catch (error) {
    if (error instanceof ImportError) throw error
    throw new ImportError("Couldn't open that link. Check it and your connection, or paste the recipe's text instead.")
  } finally {
    clearTimeout(timer)
  }
}

// Reads a link or recipe text into a draft. Throws an ImportError when there's no recipe.
export const importRecipe = async (input) => {
  const text = input.trim()
  const url = findUrl(text)
  const draft = parseRecipeText(text)
  // Text that already holds the recipe wins over a link mentioned in it.
  if (draft.ingredients.length && (draft.instructions.length || !url)) {
    return url ? { ...draft, sourceUrl: url.replace(/^http:/i, 'https:') } : draft
  }
  if (url) {
    const page = await fetchPage(url.replace(/^http:/i, 'https:'))
    const fromPage = parseRecipeHtml(page.html, page.url) ?? parseRecipePost(page.html, page.url)
    if (fromPage) return fromPage
    if (SOCIAL.test(page.url)) {
      throw new ImportError(
        "Couldn't find a recipe in that post's caption. It may be in the video, the comments or a link in their bio. If you can copy the recipe's text, paste it here instead.",
      )
    }
    throw new ImportError("Couldn't find a recipe on that page. Copy the recipe's text and paste it here instead.")
  }
  if (!draft.ingredients.length && !draft.instructions.length) {
    throw new ImportError("Couldn't find ingredients or steps in that. Include the headings “Ingredients” and “Instructions” if you can.")
  }
  return draft
}
