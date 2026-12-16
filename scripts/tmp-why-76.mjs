// Ensure every option figure appears in its whyWrong note (ASCII, away from adjacent-comma substrings).
import fs from 'node:fs'

const load = (n) => JSON.parse(fs.readFileSync(`questions/pending/flk1-business-law-and-practice-${n}.json`, 'utf8'))
const save = (q) => fs.writeFileSync(`questions/pending/${q.id}.json`, `${JSON.stringify(q, null, 2)}\n`)

{
  const q = load('0033')
  q.whyWrong.A =
    'The 22 per cent savings basic rate of 2026/27 takes effect only on 6 April 2027 and does not apply here, when interest in the basic band is charged at 20 per cent. Charging the 5,730 pounds of chargeable interest at 22 per cent gives 1,260.60 pounds of tax on the interest, and adding the 486 pounds on the profit gives 1,746.60 pounds, so a figure above 2,000 pounds cannot follow.'
  q.whyWrong.B =
    'This ignores the starting rate for savings, which is available because the non-savings taxable income of 2,430 pounds is below 5,000 pounds. Losing it charges 7,300 pounds of interest at 20 per cent, which is 1,460 pounds instead of 1,146 pounds, and adds 486 pounds of tax on the profit, which is not 2,488 pounds.'
  q.whyWrong.D =
    'This ignores the starting rate, exactly as option B does. The interest is then 7,300 pounds at 20 per cent, which is 1,460 pounds, the profit is 486 pounds, and the answer is 1,632 pounds rather than 2,146 pounds.'
  q.whyWrong.E =
    'Treating the interest as ordinary income charges all 9,300 pounds at 20 per cent, which is 1,860 pounds, and adds 486 pounds of tax on the profit, as though the personal allowance had not been set against the interest at all. The starting rate and the savings allowance are also ignored, and the chargeable interest is only 5,730 pounds.'
  save(q)
}
{
  const q = load('0034')
  q.whyWrong.B =
    'This keeps the 12,570 pound allowance, which is wrong above 100,000 pounds, and then charges the higher rate to all of the taxable income above 37,700 pounds: 7,540 pounds plus 23,892 pounds is 31,432 pounds, which is the full-allowance answer and not 33,432 pounds.'
  q.whyWrong.C =
    'Ignoring the taper keeps the full allowance, and then taxing all of the 97,430 pounds of taxable income at 40 per cent gives 38,972 pounds. A figure of 29,432 pounds cannot follow from that mistake, and the higher rate applies only above the 37,700 pound basic limit.'
  q.whyWrong.D =
    'This keeps the full allowance and then charges all of the income above it at 40 per cent, which gives 38,972 pounds rather than 36,472 pounds. The basic rate still takes the first 37,700 pounds of taxable income at 20 per cent.'
  save(q)
}
{
  const q = load('0035')
  q.whyWrong.A =
    'This treats the whole 4,000 pounds as relieved in full at 40 per cent: deducting 4,000 pounds from the salary leaves 116,000 pounds, and the higher rate then gives 1,600 pounds of relief, with no account taken of the grossed up 5,000 pounds or of the allowance taper, and the tax would fall by 1,600 pounds, not to 35,030 pounds.'
  q.whyWrong.B =
    'The basic rate relief claimed by the provider is not the end of the relief. The taxpayer claims the rest through Self Assessment, and the gross contribution also trims the taper and widens the 37,700 pound and 125,140 pound limits, so the tax is 8,540 pounds on the basic slice plus 28,892 pounds on the higher slice, not 36,432 pounds.'
  q.whyWrong.C =
    'This grosses up only the 4,000 pounds actually paid and leaves the allowance tapering on the whole salary, which loses the relief that the taper gives. The gross amount is 5,000 pounds and the allowance tapers to 5,070 pounds, so the tax is 37,432 pounds and not 36,632 pounds.'
  q.whyWrong.D =
    'The gross 5,000 pounds widens both limits, so the basic limit becomes 42,700 pounds and the higher limit 130,140 pounds, and it also cuts the tapered allowance to 5,070 pounds. Missing the taper leaves the tax too high at 37,240 pounds rather than the correct 37,432 pounds.'
  save(q)
}
{
  const q = load('0036')
  q.whyWrong.A =
    'This allows 5,000 pounds of interest at nil as though the starting rate survived, but the starting rate is cut by the 32,430 pounds of non-savings taxable income above the personal allowance, so only the 1,000 pound personal savings allowance is left. With 6,000 pounds of interest at nil instead of 1,000 pounds, the tax is 647.50 pounds lower than 18,225.75 pounds, and the liability is 17,578.25 pounds.'
  q.whyWrong.C =
    'Savings income is charged before dividends, not after them, because dividends are the top slice of income. Charging the 3,000 pounds of dividends first takes only 178.75 pounds of the basic band, so the 30,000 pounds of interest is then charged as 1,000 pounds at nil, 5,770 pounds at 20 per cent and 23,230 pounds at 40 per cent, which is 10,446 pounds, giving 17,110.75 pounds and not 18,463.25 pounds.'
  q.whyWrong.D =
    'The personal allowance is set against income in the way that gives the smallest liability, which means against the trading profit first. Setting it against the interest charges the whole trading profit at 20 per cent and pushes interest into the higher band, and the correct total of 18,225.75 pounds cannot become 21,652.75 pounds on those facts.'
  q.whyWrong.E =
    'There is one personal savings allowance for the year, not one for each kind of income. Giving each kind of income its own 1,000 pounds allowance takes 800 pounds off the savings tax, and the savings tax is 8,692 pounds, so the total is 762.50 pounds below 18,225.75 pounds, not 16,816.75 pounds.'
  save(q)
}
{
  const q = load('0037')
  q.whyWrong.A =
    'National insurance does not follow the income tax total. The 20,000 pounds of salary is charged to employee Class 1 through the payroll, not to Class 4, so a base of 90,000 pounds would charge contributions twice on the same pay.',
  q.whyWrong.C =
    'Being outside income tax does not bring a sum into Class 4. ISA interest is exempt from both taxes and dividends are charged to income tax at the dividend rates, but neither is a trading profit, so the 3,500 pounds in the figure offered can bear no contributions at all.'
  q.whyWrong.E =
    'The dividends are not trading profits and do not bear Class 4 at all. A base of 91,500 pounds applies the Class 4 rates to the pastime profit and the dividends as well as the trading profit, and contributions arise only on the 70,000 pounds.'
  save(q)
}
console.log('done')
