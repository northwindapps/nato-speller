import { useEffect, useRef, useState, type FormEvent } from 'react'
import { cleanTranscript, toLetters, toSpokenText } from './nato'
import { saveCsv, toCsv } from './csv'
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

  function exportCsv() {
    const now = new Date()
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((n) => String(n).padStart(2, '0')).join('-')
    const rows = items.map((i) => [i.text, toLetters(i.text)])
    void saveCsv(`nato-codes-${date}.csv`, toCsv([['Dictated', 'Code'], ...rows]))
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
        <>
        <div className="bar">
          <span>{items.length} {items.length === 1 ? 'item' : 'items'}</span>
          <button onClick={exportCsv}>Export CSV</button>
        </div>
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
        </>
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
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle')
  const letters = toLetters(edit ?? item.text)

  useEffect(() => {
    if (copy === 'idle') return
    const timer = setTimeout(() => setCopy('idle'), 1500)
    return () => clearTimeout(timer)
  }, [copy])

  async function copyLetters() {
    try {
      await navigator.clipboard.writeText(letters)
      setCopy('done')
    } catch {
      setCopy('failed')
    }
  }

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
      <span className="letters">
        {copy === 'done' ? 'Copied' : copy === 'failed' ? 'Copy failed' : letters}
      </span>
      <div className="actions">
        <IconButton label={`Copy ${letters}`} icon={copy === 'done' ? 'check' : 'copy'} onClick={copyLetters} />
        {onSpeak && (
          <IconButton label={`${speaking ? 'Stop' : 'Speak'} ${letters}`}
            icon={speaking ? 'stop' : 'speak'} onClick={onSpeak} />
        )}
        <IconButton label={`Delete ${item.text}`} icon="delete" onClick={onRemove} />
      </div>
    </li>
  )
}

const ICONS = {
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  check: 'M4 12l5 5L20 6',
  speak: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  stop: 'M6 6h12v12H6z',
  delete: 'M6 6l12 12M18 6L6 18',
}

function IconButton({ label, icon, onClick }: {
  label: string
  icon: keyof typeof ICONS
  onClick: () => void
}) {
  return (
    <button className="icon" title={label.split(' ')[0]} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[icon]} /></svg>
    </button>
  )
}
