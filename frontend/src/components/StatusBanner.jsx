/** Indique l'état de la requête : chargement, erreur, ou source du résultat (IA / fallback). */
export default function StatusBanner({ loading, error, source, model, warning }) {
  if (loading) {
    return (
      <div className="banner loading" role="status" data-testid="status-loading">
        L'IA réfléchit…
      </div>
    );
  }
  if (error) {
    return (
      <div className="banner error" role="alert" data-testid="status-error">
        {error}
      </div>
    );
  }
  if (!source) return null;

  return (
    <div className={`banner ${source}`} data-testid="status-source">
      <span className="badge" data-testid="source-badge">
        {source === "fallback" ? "Mode local (fallback)" : `Généré par l'IA (${model ?? "Claude"})`}
      </span>
      {warning && <span data-testid="status-warning"> {warning}</span>}
      <span className="hint"> Relisez toujours le résultat avant de l'utiliser.</span>
    </div>
  );
}
