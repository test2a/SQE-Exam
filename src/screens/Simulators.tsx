import { navigate } from '../lib/router'

const SIMULATORS = [
  {
    id: 'client-account',
    label: 'Client account',
    blurb: 'SRA Accounts Rules 2019: client and business bank accounts, ledgers, double entry and the rule checks that catch a breach.',
  },
  {
    id: 'income-tax',
    label: 'Income tax',
    blurb: 'Income tax and national insurance for a sole trader, partner or employee, with every step of the calculation shown.',
  },
  {
    id: 'timeline',
    label: 'Timelines',
    blurb: 'Property and dispute timelines: where a question sits, how many days are left for the next step, and what follows it.',
  },
]

export function Simulators({
  active,
  children,
}: {
  active?: string
  children: (id: string) => React.ReactNode
}) {
  return (
    <div className="stack">
      <section className="page-head">
        <p className="eyebrow">Workings, not guesses</p>
        <h1>Simulators</h1>
        <p className="lede">
          The exam asks you to reach a figure or an entry. These pages let you build it once, see
          each step, and watch the rules you are being tested on either hold or break.
        </p>
      </section>

      <div className="sim-tabs" role="tablist" aria-label="Simulators">
        {SIMULATORS.map((simulator) => (
          <button
            key={simulator.id}
            type="button"
            role="tab"
            aria-selected={active === simulator.id}
            className={active === simulator.id ? 'sim-tab active' : 'sim-tab'}
            onClick={() => navigate(`simulators/${simulator.id}`)}
          >
            <span className="sim-tab-label">{simulator.label}</span>
            <span className="sim-tab-blurb">{simulator.blurb}</span>
          </button>
        ))}
      </div>

      <div className="sim-body">{children(active ?? SIMULATORS[0].id)}</div>
    </div>
  )
}
