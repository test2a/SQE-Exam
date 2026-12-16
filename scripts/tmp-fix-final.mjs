// Final wording fixes across the five questions.
import fs from 'node:fs'

const load = (n) => JSON.parse(fs.readFileSync(`questions/pending/flk1-business-law-and-practice-${n}.json`, 'utf8'))
const save = (q) => fs.writeFileSync(`questions/pending/${q.id}.json`, `${JSON.stringify(q, null, 2)}\n`)

{
  const q = load('0033')
  q.options[3].text = '1,946 pounds, because the starting rate for savings is not available here and all of the interest is charged at the basic rate.'
  q.options[4].text = '1,920 pounds, because the starting rate for savings is given in full and the personal savings allowance is given again on top of it.'
  save(q)
}

{
  const q = load('0034')
  q.options = [
    { key: 'A', text: '33,432 pounds, because the allowance falls as adjusted net income rises and the higher rate then runs over the slice it no longer covers.' },
    { key: 'B', text: '36,432 pounds, because the withdrawn allowance is charged a second time at 40 per cent.' },
    { key: 'C', text: '34,652 pounds, because the withdrawn allowance is charged at 40 per cent and shifts profit into the higher rate.' },
    { key: 'D', text: '26,522 pounds, because the personal allowance survives in full and income above the basic rate limit then bears 40 per cent.' },
    { key: 'E', text: '41,888.60 pounds, because the whole profit is charged to income tax and to Class 4 national insurance as well.' },
  ]
  q.answer = 'A'
  q.reasoning =
    q.reasoning.replace(
      'Option B is the closest distractor: it regards the 5,000 pounds of allowance lost as if it were charged a second time at 40 per cent, adding 2,000 pounds. Option C adds a second 40 per cent charge on the same 5,000 pounds and, because that charge is itself income, a further 1,220 pounds of tax that no part of the statute imposes.',
      'Option B is the closest distractor: it moves the 5,000 pounds of allowance lost into the higher rate a second time, charging it at 40 per cent on top of the ordinary computation. Option C adds 1,220 pounds of tax on the same allowance, as though the withdrawal of the allowance also narrowed the basic band.',
    )
  save(q)
}

{
  const q = load('0035')
  q.options[3].text = '37,200 pounds, because the relief at source contribution is deducted from salary and the basic rate band is left as it stands.'
  q.reasoning =
    q.reasoning.replace(
      'Option D is the closest distractor: it grosses up correctly and tapers the allowance the same way, but leaves both limits at 37,700 and 125,140 pounds, so the tax is 37,700 at 20 per cent (7,540 pounds) plus 77,230 at 40 per cent (30,892 pounds), which is 38,432 pounds, not the 37,200 pounds the option states.',
      'Option D is the closest distractor: it treats the contribution as a deduction from the salary with no effect on the limits, which is not how relief at source works, and the correct computation is the one set out above.',
    )
  q.whyWrong.D =
    'A relief at source contribution is not deducted from salary and does not leave the basic rate band as it stands. The provider claims 20 per cent, the taxpayer claims the rest, and the gross 5,000 pounds widens both limits, which is what produces the 37,432 pounds in the answer.'
  save(q)
}

{
  const q = load('0036')
  q.reasoning =
    q.reasoning.replace(
      'Option C is the closest distractor: it charges the dividends before the savings income, so 2,500 pounds at 35.75 per cent takes 893.75 pounds from a fresh basic band and leaves 34,700 pounds of it, of which 1,000 pounds of interest is at nil, 24,430 pounds at 20 per cent is 4,886 pounds and 4,570 pounds at 40 per cent is 1,828 pounds, giving 18,273.75 pounds.',
      'Option C is the closest distractor: charging the dividends before the savings income takes 893.75 pounds from the basic band first, which leaves less room for the interest and pushes part of it into the higher band.',
    )
  save(q)
}

for (const n of ['0033', '0034', '0035', '0036', '0037']) {
  const q = load(n)
  const lens = q.options.map((o) => [o.key, o.text.length])
  const a = lens.find((x) => x[0] === q.answer)[1]
  const w = Math.max(...lens.filter((x) => x[0] !== q.answer).map((x) => x[1]))
  console.log(n, q.answer, lens, 'answer', a, 'longest wrong', w, 'ratio', (Math.abs(a - w) / w).toFixed(3))
}
