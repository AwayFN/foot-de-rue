import { DurableObject } from "cloudflare:workers";
import { salle } from "./salle.js";

const SITES = ["https://awayfn.github.io"]; // seules les pages de ce site peuvent se connecter

export class Salle extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.salle = salle({
      prises: () => this.ctx.getWebSockets().filter((w) => w.readyState === 1),
      lis: (w) => w.deserializeAttachment() || { etat: "" },
      ecris: (w, f) => w.serializeAttachment(f),
    });
  }
  async fetch() {
    if (this.ctx.getWebSockets().length >= 200) return new Response("complet", { status: 503 });
    const [client, serveur] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(serveur);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, donnees) { this.salle.recoit(ws, donnees); }
  webSocketClose(ws) { this.salle.ferme(ws); try { ws.close(1000); } catch (e) {} }
  webSocketError(ws) { this.salle.ferme(ws); }
}

export default {
  async fetch(requete, env) {
    if (requete.headers.get("Upgrade") !== "websocket") return new Response("Relais de Foot de rue : OK");
    const site = requete.headers.get("Origin");
    if (site && !SITES.includes(site)) return new Response("refuse", { status: 403 });
    return env.SALLE.get(env.SALLE.idFromName("salle")).fetch(requete);
  },
};
