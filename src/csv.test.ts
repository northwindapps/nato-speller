import test from 'node:test'
import assert from 'node:assert/strict'
import { toCsv } from './csv.ts'

test('quotes cells only when needed', () => {
  assert.equal(toCsv([['Dictated', 'Code'], ['Alfa, "Bravo"', 'AB']]),
    'Dictated,Code\r\n"Alfa, ""Bravo""",AB\r\n')
})
