import { ipcRenderer } from "electron";

export async function deleteProfile(profileName) {
    try {
        return await ipcRenderer.invoke("deleteProfile", profileName);
    } catch (error) {
        console.error("deleteProfile failed:", error);
        return { ok: false, error: error.message };
    }
}
