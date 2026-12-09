export default function Header() {
  return (
    <header className="header" data-testid="header">
      <h1>AI Task Planner</h1>
      <p>
        Décrivez une fonctionnalité : l'IA rédige les <strong>user stories</strong> (module 1), puis
        les <strong>découpe en tâches estimées</strong> (module 2).
      </p>
    </header>
  );
}
