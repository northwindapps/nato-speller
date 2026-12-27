import { useEffect, useRef, useState } from 'react'

export function useSpeaker() {
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  // Holding the utterance also stops Chrome from garbage-collecting it mid-speech.
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  const supported = 'speechSynthesis' in window

  function stop() {
    current.current = null
    setSpeakingId(null)
    if (supported) speechSynthesis.cancel()
  }

  function speak(id: string, text: string, rate: number) {
    if (!supported) return
    stop()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'en-US'
    u.rate = rate
    u.onend = u.onerror = () => {
      if (current.current !== u) return // replaced by a newer one
      current.current = null
      setSpeakingId(null)
    }
    current.current = u
    setSpeakingId(id)
    speechSynthesis.speak(u)
  }

  useEffect(() => () => {
    if (supported) speechSynthesis.cancel()
  }, [supported])

  return { supported, speakingId, speak, stop }
}
