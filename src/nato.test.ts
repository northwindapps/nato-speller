import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanTranscript, toLetters, toNato, toSpokenText } from './nato.ts'

test('letters and digits, grouped by word', () => {
  assert.equal(toSpokenText('Maria 42'), 'Mike, Alfa, Romeo, India, Alfa. Four, Two')
})
test('every letter and digit has a code word', () => {
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
    assert.notEqual(toNato(c)[0][0].code, c)
  }
})
test('accents are stripped, symbols named, unknown characters kept', () => {
  assert.equal(toSpokenText('é-@'), 'Echo, Dash, At')
  assert.equal(toSpokenText('や'), 'や')
})
test('blank input gives nothing', () => assert.deepEqual(toNato('   '), []))
test('transcript cleanup', () => assert.equal(cleanTranscript(' Maria. '), 'Maria'))
test('code words become capital letters', () => {
  assert.equal(toLetters('Mike Alpha Delta Echo mic uniform'), 'MADEMU')
  assert.equal(toLetters('X-ray x ray Alfa 4 two'), 'XXA42')
  assert.equal(toLetters('Mike Alfa Delta Eko'), 'MADE') // misheard
})
test('every word gives its first letter, numbers are kept', () => {
  assert.equal(toLetters('September September 11th'), 'SS11')
  assert.equal(toLetters('September September Alpha 1 234.5'), 'SSA12345')
  assert.equal(toLetters('Maria 42'), 'M42')
  assert.equal(toLetters('M A R I A'), 'MARIA')
  assert.equal(toLetters('A12 1st 22nd'), 'A12122')
})
test('symbols are spoken; automatic punctuation is ignored', () => {
  assert.equal(toLetters('Alpha Echo October November 3.3'), 'AEON33')
  assert.equal(toLetters('Alpha Echo dash 3 underscore Mike'), 'AE-3_M')
  assert.equal(toLetters('Alpha hyphen Echo under score 3'), 'A-E_3')
  assert.equal(toLetters('Alpha - Echo -3 _ 4'), 'A-E-3_4') // recogniser wrote the symbol
  assert.equal(toLetters('X-ray 3-3'), 'X33')
  assert.equal(toLetters('3 dash 4'), '3-4')
  assert.equal(toSpokenText(toLetters('Alfa dash Echo underscore 3')), 'Alfa, Dash, Echo, Underscore, Three')
})
test('dot is spoken; automatic dots are ignored', () => {
  assert.equal(toLetters('Alpha dot Echo 3 dot 3'), 'A.E3.3')
  assert.equal(toLetters('Alpha . Echo .5'), 'A.E.5') // recogniser wrote the symbol
  assert.equal(toLetters('Alpha. Echo 3.3.'), 'AE33')
  assert.equal(toLetters(cleanTranscript('Alpha Echo dot.')), 'AE.')
  assert.equal(toLetters(cleanTranscript('Alpha Echo .')), 'AE.')
  assert.equal(toSpokenText(toLetters('Alfa dot Echo')), 'Alfa, Dot, Echo')
})
