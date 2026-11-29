import { ipcRenderer } from "electron";
import { closeConnection } from "../database/dbConnection";

export async function extractKindleContent() {
    try {
        // The import overwrites vocab.db in tmpDir; don't leave a connection open on it.
        await closeConnection();
        return await ipcRenderer.invoke("kindle/export-content");
    } catch (error) {
        console.error(error);
        return { ok: false, error: error.message };
    }
}
