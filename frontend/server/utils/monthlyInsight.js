const formatMoney = (currency, amount) =>
  `${currency} ${Number(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/**
 * A factual empty-month summary. There is no spending pattern to infer from, so
 * do not ask a language model to invent a category or generic savings advice.
 */
export function buildNoSpendInsight({
  budget,
  currency = 'PKR',
  overdueCount = 0,
  overdueTotal = 0,
}) {
  const monthlyBudget = Number(budget) || 0;
  const hasBudget = monthlyBudget > 0;
  const overdue = Number(overdueCount) > 0;
  const bullets = [
    hasBudget
      ? `You have spent ${formatMoney(currency, 0)} of your ${formatMoney(currency, monthlyBudget)} budget this month.`
      : 'No expenses are recorded this month yet.',
    'No top spending category yet; there is no spending to categorize.',
    hasBudget
      ? `${formatMoney(currency, monthlyBudget)} remains, but there is not enough activity for a runway forecast.`
      : 'No monthly budget is set, and there is not enough activity for a runway forecast.',
  ];

  if (overdue) {
    bullets.push(
      `You have ${overdueCount} overdue ${overdueCount === 1 ? 'bill' : 'bills'} totaling ${formatMoney(currency, overdueTotal)}.`
    );
    bullets.push(
      `Recommendation: Review the overdue ${overdueCount === 1 ? 'bill' : 'bills'} before planning other spending.`
    );
  } else {
    bullets.push(
      'Recommendation: Record expenses as they happen so Ledger can spot patterns without guessing.'
    );
  }

  return bullets.map((bullet) => `• ${bullet}`).join('\n');
}
