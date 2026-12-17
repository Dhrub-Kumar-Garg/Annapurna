import { useCallback, useEffect, useRef, useState } from 'react'
import { requestTts } from '../api/client'
import type { Lang } from '../types/api'

export type VoiceSource = 'polly' | 'browser' | null

export interface UseVoicePlayerReturn {
  speak: (text: string, lang: Lang) => Promise<void>
  stop: () => void
  isSpeaking: boolean
  activeSource: VoiceSource
  error: string | null
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  lang: Lang,
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null
  const preferredLocale = lang === 'hi' ? 'hi-in' : 'en-in'
  const shortLang = lang === 'hi' ? 'hi' : 'en'

  return (
    voices.find((v) => v.lang.toLowerCase() === preferredLocale) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(shortLang)) ??
    null
  )
}

export function useVoicePlayer(): UseVoicePlayerReturn {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [activeSource, setActiveSource] = useState<VoiceSource>(null)
  const [error, setError] = useState<string | null>(null)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const playSeqRef = useRef<number>(0)

  const stopHardware = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    utteranceRef.current = null
  }, [])

  const stop = useCallback(() => {
    playSeqRef.current += 1
    stopHardware()
    setIsSpeaking(false)
    setActiveSource(null)
  }, [stopHardware])

  useEffect(() => {
    return () => {
      playSeqRef.current += 1
      stopHardware()
    }
  }, [stopHardware])

  const speakWithBrowser = useCallback(
    (text: string, lang: Lang, seq: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (seq === playSeqRef.current) {
          setIsSpeaking(false)
          setActiveSource(null)
          setError('Browser speech synthesis unavailable')
        }
        return
      }

      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN'
      utterance.rate = 0.95

      const voices = window.speechSynthesis.getVoices()
      const matchedVoice = pickBestVoice(voices, lang)
      if (matchedVoice) {
        utterance.voice = matchedVoice
      }

      utteranceRef.current = utterance
      setActiveSource('browser')
      setIsSpeaking(true)
      setError(null)

      utterance.onend = () => {
        if (seq === playSeqRef.current) {
          utteranceRef.current = null
          setIsSpeaking(false)
          setActiveSource(null)
        }
      }

      utterance.onerror = () => {
        if (seq === playSeqRef.current) {
          utteranceRef.current = null
          setIsSpeaking(false)
          setActiveSource(null)
        }
      }

      window.speechSynthesis.speak(utterance)
    },
    [],
  )

  const speak = useCallback(
    async (text: string, lang: Lang): Promise<void> => {
      const cleanText = text.trim()
      if (!cleanText) return

      const seq = ++playSeqRef.current
      stopHardware()
      setError(null)

      const canTryPolly =
        !USE_MOCK &&
        typeof navigator !== 'undefined' &&
        navigator.onLine

      if (canTryPolly) {
        try {
          const res = await requestTts({ text: cleanText, lang })
          if (seq !== playSeqRef.current) return

          if (res.audio_url) {
            const audio = new Audio(res.audio_url)
            audioRef.current = audio
            setActiveSource('polly')
            setIsSpeaking(true)

            audio.onended = () => {
              if (seq === playSeqRef.current) {
                audioRef.current = null
                setIsSpeaking(false)
                setActiveSource(null)
              }
            }

            audio.onerror = () => {
              if (seq === playSeqRef.current) {
                audioRef.current = null
                speakWithBrowser(cleanText, lang, seq)
              }
            }

            await audio.play()
            return
          }
        } catch {
          if (seq !== playSeqRef.current) return
          // Fall through seamlessly to browser speech synthesis
        }
      }

      if (seq !== playSeqRef.current) return
      speakWithBrowser(cleanText, lang, seq)
    },
    [speakWithBrowser, stopHardware],
  )

  return {
    speak,
    stop,
    isSpeaking,
    activeSource,
    error,
  }
}
