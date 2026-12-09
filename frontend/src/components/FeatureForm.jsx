import { useState } from "react";

const MIN = 10;
const MAX = 2000;

const EXAMPLE =
  "Les utilisateurs peuvent créer une liste de tâches, ajouter une date limite à chaque tâche et recevoir un rappel la veille";

/** Module 1 — saisie de la fonctionnalité, avec validation côté client. */
export default function FeatureForm({ onSubmit, disabled }) {
  const [feature, setFeature] = useState("");
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const text = feature.trim();
    if (text.length < MIN) {
      setError(`Décrivez la fonctionnalité en au moins ${MIN} caractères.`);
      return;
    }
    setError(null);
    onSubmit(text);
  }

  return (
    <form className="card" onSubmit={handleSubmit} data-testid="feature-form">
      <h2>1. Décrire la fonctionnalité</h2>
      <textarea
        data-testid="feature-input"
        aria-label="Description de la fonctionnalité"
        placeholder={`Ex. : ${EXAMPLE}`}
        value={feature}
        maxLength={MAX}
        rows={4}
        onChange={(e) => setFeature(e.target.value)}
      />
      <div className="form-footer">
        <span className="counter" data-testid="char-counter">
          {feature.length} / {MAX}
        </span>
        <button type="button" className="secondary" onClick={() => setFeature(EXAMPLE)} disabled={disabled}>
          Exemple
        </button>
        <button type="submit" data-testid="generate-button" disabled={disabled}>
          Générer les user stories
        </button>
      </div>
      {error && (
        <p className="field-error" role="alert" data-testid="feature-error">
          {error}
        </p>
      )}
    </form>
  );
}
