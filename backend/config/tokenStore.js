// Liste de révocation en mémoire pour les JWT déconnectés.
//
// Les JWT sont stateless : sans révocation, un token volé resterait valide
// jusqu'à son expiration même après déconnexion. On ajoute donc un identifiant
// unique (jti) à chaque token et on mémorise les jti révoqués jusqu'à leur
// expiration naturelle.
//
// Limite connue : ce stockage est local au processus. Pour une révocation
// partagée entre plusieurs instances Render ou persistante après redémarrage,
// utilisez un store partagé (Redis / table dédiée). Pour un déploiement
// mono-instance, cette protection suffit et n'expose aucun secret.

const revoked = new Map(); // jti -> expiration (epoch secondes)

function prune(nowSeconds) {
  for (const [jti, exp] of revoked.entries()) {
    if (!exp || exp <= nowSeconds) revoked.delete(jti);
  }
}

function revokeToken(jti, expSeconds) {
  if (!jti) return false;
  const now = Math.floor(Date.now() / 1000);
  // On garde le jti jusqu'à l'expiration du token (avec une petite marge).
  const exp = Number(expSeconds) > now ? Number(expSeconds) : now + 60;
  revoked.set(jti, exp);
  prune(now);
  return true;
}

function isTokenRevoked(jti) {
  if (!jti) return false;
  const now = Math.floor(Date.now() / 1000);
  const exp = revoked.get(jti);
  if (exp === undefined) return false;
  if (exp <= now) {
    revoked.delete(jti);
    return false;
  }
  return true;
}

module.exports = { revokeToken, isTokenRevoked };
