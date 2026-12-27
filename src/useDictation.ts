import { useEffect, useRef, useState } from 'react'

// Minimal typings: the API is still prefixed in Chrome and Safari.
type Recognition = {
  lang: string
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type RecognitionWindow = {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

const w = window as unknown as RecognitionWindow
const Recognizer = w.SpeechRecognition ?? w.webkitSpeechRecognition

const ERRORS: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'service-not-allowed': 'Speech recognition is blocked or turned off in this browser.',
  'no-speech': 'Nothing heard. Try again.',
  'audio-capture': 'No microphone found.',
  network: 'Dictation needs an internet connection in this browser. You can still type.',
}

export function useDictation(onText: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<Recognition | null>(null)

  useEffect(() => () => active.current?.abort(), [])

  function start() {
    if (!Recognizer || active.current) return
    const rec = new Recognizer()
    rec.lang = 'en-US'
    rec.interimResults = true
    rec.onresult = (e) =>
      onText(Array.from(e.results, (r) => r[0].transcript).join(''))
    rec.onerror = (e) => {
      if (e.error !== 'aborted') setError(ERRORS[e.error] ?? `Speech recognition failed (${e.error}).`)
    }
    rec.onend = () => {
      active.current = null
      setListening(false)
    }
    setError('')
    try {
      rec.start()
      active.current = rec
      setListening(true)
    } catch {
      setError('Could not start the microphone.')
    }
  }

  return {
    supported: Boolean(Recognizer),
    listening,
    error,
    start,
    stop: () => active.current?.stop(),
    abort: () => {
      const rec = active.current
      if (!rec) return
      rec.onresult = null // ignore late results
      rec.abort()
    },
  }
}
