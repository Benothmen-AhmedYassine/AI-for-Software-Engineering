const CATEGORY_LABELS = {
  frontend: "Frontend",
  backend: "Backend",
  test: "Test",
  doc: "Documentation",
  devops: "DevOps",
};

/** Module 2 — tableau des tâches estimées pour la story sélectionnée. */
export default function TaskBreakdown({ story, result }) {
  return (
    <section className="card" data-testid="task-breakdown">
      <h2>3. Tâches pour « {story.title} »</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Tâche</th>
            <th>Catégorie</th>
            <th>Priorité</th>
            <th>Estimation</th>
          </tr>
        </thead>
        <tbody>
          {result.tasks.map((task, i) => (
            <tr key={i} data-testid="task-row">
              <td>{i + 1}</td>
              <td>{task.title}</td>
              <td>
                <span className={`tag ${task.category}`}>{CATEGORY_LABELS[task.category]}</span>
              </td>
              <td className={`priority ${task.priority}`}>{task.priority}</td>
              <td>{task.estimateHours} h</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4}>Total</td>
            <td data-testid="total-hours">{result.totalHours} h</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
