import type { BudgetReport } from '../types';

const LABELS: Record<BudgetReport['status'], string> = {
  feasible: 'Within budget',
  tight: 'Tight',
  over: 'Over budget',
  no_budget_set: 'No budget set',
};

export default function BudgetBadge({ report }: { report: BudgetReport }) {
  return (
    <section className="card" aria-labelledby="budget-heading">
      <h2 id="budget-heading">Budget</h2>
      <p>
        <span className={`badge badge-${report.status}`}>{LABELS[report.status]}</span>{' '}
        <strong>
          ~{report.estimated_total.toFixed(0)} {report.currency}
        </strong>
        {report.budget_amount !== null && (
          <span className="muted">
            {' '}
            of {report.budget_amount.toFixed(0)} {report.currency} budget
          </span>
        )}
      </p>
      <p>{report.message}</p>
      <ul className="muted">
        {Object.entries(report.per_meal_estimates).map(([slot, cost]) => (
          <li key={slot} style={{ textTransform: 'capitalize' }}>
            {slot}: ~{cost.toFixed(0)} {report.currency}
          </li>
        ))}
      </ul>
    </section>
  );
}
