/** Bus d'événements : tout ce que fait le moteur est écrit dans la base, puis diffusé à l'interface. */
import { json } from "../db/database.js";

const KEEP = 20_000;

export class EventBus {
  constructor(db, { now = () => new Date() } = {}) {
    this.db = db;
    this.now = now;
    this.listeners = new Set();
    this.queue = [];
  }

  /** L'écriture suit la transaction en cours ; la diffusion n'a lieu qu'une fois celle-ci validée. */
  emit(type, { civilizationId = null, targetId = null, missionId = null, payload = {} } = {}) {
    const at = this.now().toISOString();
    const { lastInsertRowid } = this.db.run(
      "INSERT INTO events (at, type, civilization_id, target_id, mission_id, payload) VALUES (?, ?, ?, ?, ?, ?)",
      at,
      type,
      civilizationId,
      targetId,
      missionId,
      json.text(payload),
    );
    const id = Number(lastInsertRowid);
    if (id % 1000 === 0) this.db.run("DELETE FROM events WHERE id <= ?", id - KEEP);
    this.queue.push({ id, at, type, civilizationId, targetId, missionId, payload });
    if (!this.scheduled) {
      this.scheduled = true;
      queueMicrotask(() => this.flush());
    }
  }

  flush() {
    this.scheduled = false;
    for (const event of this.queue.splice(0)) {
      // Transaction annulée entre-temps : l'événement n'a pas eu lieu.
      if (!this.db.get("SELECT 1 ok FROM events WHERE id = ?", event.id)) continue;
      for (const fn of this.listeners) {
        try {
          fn(event);
        } catch (err) {
          console.error(`écouteur d'événement : ${err.message}`);
        }
      }
    }
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  recent({ after = 0, civilizationId = null, limit = 100 } = {}) {
    const rows = civilizationId
      ? this.db.all(
          "SELECT * FROM events WHERE id > ? AND (civilization_id = ? OR target_id = ?) ORDER BY id DESC LIMIT ?",
          after,
          civilizationId,
          civilizationId,
          limit,
        )
      : this.db.all("SELECT * FROM events WHERE id > ? ORDER BY id DESC LIMIT ?", after, limit);
    return rows.map((r) => ({
      id: r.id,
      at: r.at,
      type: r.type,
      civilizationId: r.civilization_id,
      targetId: r.target_id,
      missionId: r.mission_id,
      payload: json.parse(r.payload, {}),
    }));
  }
}
