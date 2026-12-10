const REPO = 'https://github.com/test2a/SQE-Exam'

/**
 * A GitHub "new issue" link for disputing one question.
 *
 * The protocol says disagreements go to Issues, not into the question file, so the app sends the
 * reader there with the question already identified. The body asks for the two things a reviewer
 * needs: which option they think is right, and the authority that says so.
 */
export function issueHref(questionId: string, stem: string): string {
  const shortStem = stem.replace(/\s+/g, ' ').trim().slice(0, 240)
  const title = `[Dispute] ${questionId}`
  const body = [
    `**Question:** \`${questionId}\``,
    '',
    `> ${shortStem}${stem.length > 240 ? '…' : ''}`,
    '',
    '### What I think is wrong',
    '',
    '<!-- The answer, the reasoning, or a distractor. Be specific. -->',
    '',
    '### The option I think is right (if different)',
    '',
    '<!-- For example: C, not the marked B. Say why. -->',
    '',
    '### Authority',
    '',
    '<!-- Link the statute or judgment that supports your view. legislation.gov.uk, Find Case Law,',
    '     BAILII or the SRA site. A claim without an authority cannot be checked. -->',
    '',
    '---',
    '',
    'Opening this issue records a dispute. The question is held from further changes until a',
    'moderator resolves it under `agents/DISPUTE.md`.',
  ].join('\n')

  const params = new URLSearchParams({ title, body, labels: 'question-dispute' })
  return `${REPO}/issues/new?${params.toString()}`
}
