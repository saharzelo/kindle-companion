import { ipcRenderer } from "electron";

export async function saveProfile(profileName) {
    try {
        return await ipcRenderer.invoke("saveProfile", profileName);
    } catch (error) {
        console.error("saveProfile failed:", error);
        return { ok: false, error: error.message };
    }
}
