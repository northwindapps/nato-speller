import { useEffect, useRef, useState, type FormEvent } from 'react'
import { cleanTranscript, toLetters, toSpokenText } from './nato'
import { useDictation } from './useDictation'
import { useSpeaker } from './useSpeaker'

type Item = { id: string; text: string }

const ITEMS_KEY = 'nato-speller.items'
const RATE_KEY = 'nato-speller.rate'

function load<T>(key: string, fallback: T, valid: (v: unknown) => v is T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return valid(value) ? value : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked or full: the app still works for this visit.
  }
}

const isItems = (v: unknown): v is Item[] =>
  Array.isArray(v) && v.every((i) => typeof i?.id === 'string' && typeof i?.text === 'string')
const isRate = (v: unknown): v is number => typeof v === 'number' && v >= 0.5 && v <= 1.5

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`

export default function App() {
  const [items, setItems] = useState(() => load(ITEMS_KEY, [], isItems))
  const [rate, setRate] = useState(() => load(RATE_KEY, 0.8, isRate))
  const [draft, setDraft] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const speaker = useSpeaker()
  const beforeMic = useRef('') // text already there when dictation starts
  const mic = useDictation((text) =>
    setDraft([beforeMic.current, cleanTranscript(text)].filter(Boolean).join(' ')))

  useEffect(() => save(ITEMS_KEY, items), [items])
  useEffect(() => save(RATE_KEY, rate), [rate])

  function add(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    mic.abort()
    setItems([{ id: newId(), text }, ...items])
    setDraft('')
    input.current?.focus()
  }

  function clear() {
    mic.abort()
    setDraft('')
    input.current?.focus()
  }

  function toggleMic() {
    if (mic.listening) return mic.stop()
    speaker.stop() // otherwise the mic hears the app
    beforeMic.current = draft.trim()
    mic.start()
  }

  function update(id: string, text: string) {
    if (speaker.speakingId === id) speaker.stop()
    setItems(items.map((i) => (i.id === id ? { ...i, text } : i)))
  }

  function remove(id: string) {
    if (speaker.speakingId === id) speaker.stop()
    setItems(items.filter((i) => i.id !== id))
  }

  return (
    <main>
      <header>
        <h1>NATO Speller</h1>
        {speaker.supported && (
          <label className="rate">
            Speed
            <input
              type="range" min="0.5" max="1.5" step="0.1" value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
            />
            <output>{rate.toFixed(1)}×</output>
          </label>
        )}
      </header>

      <form onSubmit={add}>
        <input
          ref={input} value={draft} onChange={(e) => setDraft(e.target.value)}
          placeholder={mic.listening ? 'Listening…' : 'Mike Alfa Delta Echo'}
          aria-label="Name, word or number"
          autoComplete="off" autoCorrect="off" spellCheck={false}
        />
        {mic.supported && (
          <button type="button" className={mic.listening ? 'mic on' : 'mic'}
            aria-pressed={mic.listening} onClick={toggleMic}>
            {mic.listening ? 'Stop' : 'Dictate'}
          </button>
        )}
        {draft && <button type="button" onClick={clear}>Clear</button>}
        <button type="submit" className="primary" disabled={!draft.trim()}>Add</button>
      </form>
      <p className="hint" role="status">
        {mic.error || (mic.supported
          ? 'Say code words, like “Mike Alfa Delta Echo”. For symbols, say “dash”, “underscore” or “dot”. Long code? Dictate again to continue.'
          : 'This browser has no speech recognition. Type here, or use Chrome or Safari to dictate.')}
      </p>

      {items.length === 0 ? (
        <p className="empty">Nothing here yet. Dictate code words to get the letters.</p>
      ) : (
        <ul className="items">
          {items.map((item) => (
            <Row
              key={item.id} item={item}
              speaking={speaker.speakingId === item.id}
              onSpeak={speaker.supported ? () => {
                if (speaker.speakingId === item.id) return speaker.stop()
                mic.abort()
                speaker.speak(item.id, toSpokenText(toLetters(item.text)), rate)
              } : undefined}
              onChange={(text) => update(item.id, text)}
              onRemove={() => remove(item.id)}
            />
          ))}
        </ul>
      )}
    </main>
  )
}

function Row({ item, speaking, onSpeak, onChange, onRemove }: {
  item: Item
  speaking: boolean
  onSpeak?: () => void
  onChange: (text: string) => void
  onRemove: () => void
}) {
  const [edit, setEdit] = useState<string | null>(null)

  function commit() {
    const text = edit?.trim()
    if (text && text !== item.text) onChange(text)
    setEdit(null)
  }

  return (
    <li className={speaking ? 'item speaking' : 'item'}>
      {edit === null ? (
        <button className="text" title="Edit" aria-label={`Edit ${item.text}`}
          onClick={() => setEdit(item.text)}>
          {item.text}
        </button>
      ) : (
        <input
          autoFocus className="text" value={edit} aria-label="Edit entry" spellCheck={false}
          onChange={(e) => setEdit(e.target.value)} onBlur={commit}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') setEdit(null)
          }}
        />
      )}
      <span>:</span>
      <span className="letters">{toLetters(edit ?? item.text)}</span>
      {onSpeak && (
        <button onClick={onSpeak} aria-label={`${speaking ? 'Stop' : 'Speak'} ${item.text}`}>
          {speaking ? 'Stop' : 'Speak'}
        </button>
      )}
      <button className="quiet" onClick={onRemove} aria-label={`Delete ${item.text}`}>×</button>
    </li>
  )
}
