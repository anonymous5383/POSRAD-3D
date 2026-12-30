export function speechIssue(code: string) {
  const help: Record<string, string> = {
    network:
      'The browser could not reach its speech service. Check your connection or open PosiRad directly in Chrome.',
    'not-allowed':
      'Allow microphone access in browser site settings and device privacy settings.',
    'service-not-allowed':
      'The browser blocked its speech service. Open the simulator directly in Chrome.',
    'audio-capture':
      'No microphone input. Check your selected microphone and close other recording apps.',
    'no-speech': 'No speech detected. Check mute and try again.',
    aborted: 'Recognition stopped. Use the typed command field to retry.',
    'language-not-supported':
      'English recognition is unavailable. Check your browser language settings.',
  }
  return (
    (help[code] ?? 'Recognition failed. Try device dictation below.') +
    ' (' +
    code +
    ')'
  )
}
