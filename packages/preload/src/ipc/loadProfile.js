import { ipcRenderer } from "electron";

export async function loadProfile(profileName) {
    try {
        return await ipcRenderer.invoke("loadProfile", profileName);
    } catch (error) {
        console.error("loadProfile failed:", error);
        return { ok: false, error: error.message };
    }
}
