/** Pont restreint entre l'interface et le processus principal. Aucun objet Electron ou Node n'est exposé. */
const { contextBridge, ipcRenderer } = require("electron");

const subscribe = (channel) => (callback) => {
  if (typeof callback !== "function") return () => {};
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
};

contextBridge.exposeInMainWorld("genesis", Object.freeze({
  request: (method, path, body) => ipcRenderer.invoke("genesis:request", { method, path, body }),
  onEvent: subscribe("genesis:event"),
  onEngineState: subscribe("genesis:engine-state"),
  desktop: Object.freeze({
    status: () => ipcRenderer.invoke("genesis:desktop-status"),
    setSecret: (name, value) => ipcRenderer.invoke("genesis:set-secret", { name, value }),
    setPreference: (name, value) => ipcRenderer.invoke("genesis:set-preference", { name, value }),
    openDataFolder: () => ipcRenderer.invoke("genesis:open-data-folder"),
    importFolder: () => ipcRenderer.invoke("genesis:import-folder"),
    backup: () => ipcRenderer.invoke("genesis:backup"),
    exportLedger: () => ipcRenderer.invoke("genesis:export-ledger"),
    adoptModel: () => ipcRenderer.invoke("genesis:adopt-model"),
  }),
}));
