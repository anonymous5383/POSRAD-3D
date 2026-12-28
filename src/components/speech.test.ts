import { it, expect } from 'vitest'
import { speechIssue } from './speech'
it('distinguishes capture, permission and service errors', () => {
  expect(speechIssue('network')).toContain('connection')
  expect(speechIssue('audio-capture')).toContain('input')
  expect(speechIssue('not-allowed')).toContain('privacy')
  expect(speechIssue('other')).toContain('(other)')
})
