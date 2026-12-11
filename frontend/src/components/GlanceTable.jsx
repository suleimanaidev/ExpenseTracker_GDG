/**
 * The "at a glance" facts as a real table: one row per fact, a label column and
 * a value column. It replaces the old definition-list grid on the landing and
 * about pages, so the same complete set of facts is readable (and quotable by
 * answer engines) in one place.
 */
export default function GlanceTable({ items, caption = 'Ledger at a glance' }) {
  return (
    <div className="fin-table-wrap">
      <table className="fin-facts-table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Detail</th>
            <th scope="col">Ledger</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.label}>
              <th scope="row">{item.label}</th>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
