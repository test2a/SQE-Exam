import type { TimelineSource } from './types'

/**
 * England and Wales bank holidays for 2026 and 2027.
 *
 * Source: GOV.UK, UK bank holidays (England and Wales),
 * https://www.gov.uk/bank-holidays, read 7 December 2026.
 *
 * The Standard Conditions of Sale 1.1.1(m) define a working day as Monday to
 * Friday, excluding Christmas Day, Good Friday and a statutory bank holiday.
 */
export const BANK_HOLIDAY_SOURCE: TimelineSource = {
  label: 'GOV.UK, UK bank holidays: England and Wales, 2026 and 2027',
  short: 'GOV.UK bank holidays (England and Wales)',
  url: 'https://www.gov.uk/bank-holidays',
  checkedOn: '2026-12-07',
  note: 'Lists read on 7 December 2026. A working day excludes weekends and these bank holidays.',
}

export interface BankHoliday {
  date: string
  name: string
}

export const BANK_HOLIDAYS: readonly BankHoliday[] = [
  { date: '2026-01-01', name: "New Year's Day" },
  { date: '2026-04-03', name: 'Good Friday' },
  { date: '2026-04-06', name: 'Easter Monday' },
  { date: '2026-05-04', name: 'Early May bank holiday' },
  { date: '2026-05-25', name: 'Spring bank holiday' },
  { date: '2026-08-31', name: 'Summer bank holiday' },
  { date: '2026-12-25', name: 'Christmas Day' },
  { date: '2026-12-28', name: 'Boxing Day (substitute day)' },
  { date: '2027-01-01', name: "New Year's Day" },
  { date: '2027-03-26', name: 'Good Friday' },
  { date: '2027-03-29', name: 'Easter Monday' },
  { date: '2027-05-03', name: 'Early May bank holiday' },
  { date: '2027-05-31', name: 'Spring bank holiday' },
  { date: '2027-08-30', name: 'Summer bank holiday' },
  { date: '2027-12-27', name: 'Christmas Day (substitute day)' },
  { date: '2027-12-28', name: 'Boxing Day (substitute day)' },
]
