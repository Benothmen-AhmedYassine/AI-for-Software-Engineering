/** Affiche les user stories générées (module 1) et permet d'en découper une (module 2). */
export default function UserStoryList({ stories, selectedIndex, onBreakDown, disabled }) {
  if (stories.length === 0) return null;

  return (
    <section className="card" data-testid="story-list">
      <h2>2. User stories ({stories.length})</h2>
      {stories.map((story, index) => (
        <article
          key={index}
          className={`story ${index === selectedIndex ? "selected" : ""}`}
          data-testid="story-card"
        >
          <h3>{story.title}</h3>
          <p className="story-text">
            <strong>En tant que</strong> {story.asA}, <strong>je veux</strong> {story.iWant},{" "}
            <strong>afin de</strong> {story.soThat}.
          </p>
          <ul className="criteria">
            {story.acceptanceCriteria.map((criterion, i) => (
              <li key={i} data-testid="criterion">
                {criterion}
              </li>
            ))}
          </ul>
          <button data-testid="breakdown-button" onClick={() => onBreakDown(index)} disabled={disabled}>
            Découper en tâches
          </button>
        </article>
      ))}
    </section>
  );
}
