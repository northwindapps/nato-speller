const CODE: Record<string, string> = {
  A: 'Alfa', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
  G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
  M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
  S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey',
  X: 'X-ray', Y: 'Yankee', Z: 'Zulu',
  0: 'Zero', 1: 'One', 2: 'Two', 3: 'Three', 4: 'Four',
  5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine',
  '-': 'Dash', '.': 'Dot', ',': 'Comma', '@': 'At', '_': 'Underscore',
  '/': 'Slash', '+': 'Plus', '#': 'Hash', '&': 'And', "'": 'Apostrophe',
  '’': 'Apostrophe', ':': 'Colon', '!': 'Exclamation mark', '?': 'Question mark',
}

export type Letter = { char: string; code: string }

/** Converts text to code words, grouped by word. Unknown characters stand for themselves. */
export function toNato(text: string): Letter[][] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // é -> e
    .normalize('NFC')
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word].map((char) => ({ char, code: CODE[char] ?? char })))
}

/** Text for the speech engine; punctuation creates the pauses. */
export function toSpokenText(text: string): string {
  return toNato(text)
    .map((word) => word.map((l) => l.code).join(', '))
    .join('. ')
}

// Code word -> character, plus spellings speech recognition tends to return.
const DECODE = new Map<string, string>([
  ...Object.entries(CODE)
    .filter(([char]) => /[A-Z0-9]/.test(char))
    .map(([char, code]): [string, string] => [code.toLowerCase(), char]),
  ['alpha', 'A'], ['juliet', 'J'], ['mic', 'M'], ['whisky', 'W'], ['xray', 'X'], ['niner', '9'],
])

/**
 * "Mike Alpha Delta Echo mic uniform" -> "MADEMU".
 * Every word gives its first letter, code word or not, so misheard words still work.
 * Number words give digits, and numbers are kept: "September four 11th" -> "S411".
 * Symbols are spoken: "dash"/"hyphen" -> "-", "underscore" -> "_", "dot" -> ".". Punctuation inside a word or
 * number ("3.3", "3-3") is dropped, because speech recognition adds it by itself.
 */
export function toLetters(text: string): string {
  const words = text
    .toLowerCase()
    .replace(/\bx[\s-]ray\b/g, 'xray')
    .replace(/(?<=\S)[-–—](?=\S)/g, ' ')
    .replace(/\b(?:dash|hyphen)\b|[-–—]/g, ' - ')
    .replace(/(?<=\S)\./g, ' ')
    .replace(/\bdot\b|\./g, ' . ')
    .replace(/\bunder\s?score\b|_/g, ' _ ')
    .split(/[^\p{L}\p{M}\d_.-]+/u)
    .filter(Boolean)
  return words
    .map((w) => {
      if (/\d/.test(w)) return w.replace(/(\d)(?:st|nd|rd|th)$/, '$1')
      return DECODE.get(w) ?? [...w][0]
    })
    .join('')
    .toUpperCase()
}

/** Tidies speech recognition output. */
export function cleanTranscript(raw: string): string {
  return raw.trim().replace(/(?<=\S)[.?!。]+$/, '')
}
