// Met deux joueurs en contact et fait passer leurs messages. Aucune donnee n'est gardee.
export const TAILLE_MAX = 16384;

// prises() : toutes les connexions ouvertes ; lis/ecris : la petite fiche attachee a chaque connexion
export function salle({ prises, lis, ecris }) {
  const dis = (ws, m) => { try { ws.send(JSON.stringify(m)); } catch (e) {} };
  const autre = (ws) => {
    const f = lis(ws);
    if (f.etat !== "duel") return null;
    return prises().find((a) => a !== ws && lis(a).etat === "duel" && lis(a).duel === f.duel) || null;
  };
  const libere = (ws) => {
    const a = autre(ws);
    if (a) { ecris(a, { etat: "" }); dis(a, { t: "parti" }); }
    ecris(ws, { etat: "" });
  };
  return {
    recoit(ws, donnees) {
      if (typeof donnees !== "string") {
        if (donnees.byteLength > TAILLE_MAX) return;
        const a = autre(ws);
        if (a) { try { a.send(donnees); } catch (e) {} }
        return;
      }
      if (donnees.length > 200) return;
      let m;
      try { m = JSON.parse(donnees); } catch (e) { return; }
      if (m && m.t === "cherche") {
        const v = String(m.v).slice(0, 8);
        libere(ws);
        const qui = prises().find((a) => a !== ws && lis(a).etat === "attente" && lis(a).v === v);
        if (!qui) { ecris(ws, { etat: "attente", v }); dis(ws, { t: "attente" }); return; }
        const duel = crypto.randomUUID();
        ecris(ws, { etat: "duel", duel, v });
        ecris(qui, { etat: "duel", duel, v });
        // le dernier arrive fait tourner le match : on sait que sa page est bien a l'ecran
        dis(ws, { t: "pair", role: "hote" });
        dis(qui, { t: "pair", role: "invite" });
      } else if (m && m.t === "pause") {
        libere(ws);
      }
    },
    ferme: libere,
  };
}
