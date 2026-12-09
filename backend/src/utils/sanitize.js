// Validation des entrées et protection des données personnelles (exigences NF1 et NF4).

export const MIN_LENGTH = 10;
export const MAX_LENGTH = 2000;

/**
 * Vérifie un champ texte envoyé par le client.
 * @returns {string|null} un message d'erreur, ou null si le texte est valide.
 */
export function validateText(value, fieldLabel) {
  if (typeof value !== "string" || value.trim() === "") {
    return `Le champ « ${fieldLabel} » est obligatoire.`;
  }
  const length = value.trim().length;
  if (length < MIN_LENGTH) {
    return `Le champ « ${fieldLabel} » doit contenir au moins ${MIN_LENGTH} caractères.`;
  }
  if (length > MAX_LENGTH) {
    return `Le champ « ${fieldLabel} » ne doit pas dépasser ${MAX_LENGTH} caractères.`;
  }
  return null;
}

const EMAIL_REGEX = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
// Numéros de téléphone : 8 chiffres ou plus, avec espaces, points, tirets ou indicatif +XX.
const PHONE_REGEX = /\+?\d[\d .-]{6,}\d/g;

/**
 * Remplace les données personnelles par des marqueurs neutres
 * AVANT tout envoi au LLM (« jamais de données personnelles brutes »).
 */
export function maskPersonalData(text) {
  return text.replace(EMAIL_REGEX, "[EMAIL]").replace(PHONE_REGEX, "[TELEPHONE]").trim();
}
