import { ipcMain } from "electron";
import fs from "fs";
import fsExtra from "fs-extra";
import { resolveProfilePath } from "../profilePaths";

ipcMain.handle("deleteProfile", async (event, profileName) => {
    try {
        const profilePath = resolveProfilePath(profileName);
        if (!fs.existsSync(profilePath)) {
            return { ok: false, error: "That profile doesn't exist." };
        }
        await fsExtra.remove(profilePath);
        return { ok: true };
    } catch (err) {
        console.error(err);
        return { ok: false, error: err.message };
    }
});
