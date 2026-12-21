#!/usr/bin/env node
import { validateAllStudyTools } from './study-lib.mjs'

const result = validateAllStudyTools()
const strict = process.argv.includes('--strict')

console.log(`Study tools: ${result.tools.length} tools in ${result.parts} subject file(s)`)
console.log(`Coverage: ${result.coveredAny}/${result.totalTopics} topics with at least one tool; ${result.coveredAllTypes}/${result.totalTopics} with all four types`)

if (result.errors.length > 0) {
  console.error(`\n${result.errors.length} error(s):`)
  for (const error of result.errors.slice(0, 100)) console.error(`  x ${error}`)
  if (result.errors.length > 100) console.error(`  ...and ${result.errors.length - 100} more`)
}
if (result.warnings.length > 0) {
  console.log(`\n${result.warnings.length} coverage warning(s):`)
  for (const warning of result.warnings.slice(0, 30)) console.log(`  - ${warning}`)
  if (result.warnings.length > 30) console.log(`  ...and ${result.warnings.length - 30} more`)
}

if (result.errors.length > 0 || (strict && result.warnings.length > 0)) process.exit(1)
