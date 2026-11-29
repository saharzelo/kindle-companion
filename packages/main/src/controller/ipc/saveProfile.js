import { ipcMain } from "electron";
import { getConfig } from "../../config";
import fs from "fs";
import fsExtra from "fs-extra";
import { resolveProfilePath } from "../profilePaths";

ipcMain.handle("saveProfile", async (event, profileName) => {
    try {
        const config = getConfig();
        const profilePath = resolveProfilePath(profileName);
        if (fs.existsSync(profilePath)) {
            return { ok: false, error: "A profile with that name already exists." };
        }
        fs.mkdirSync(profilePath);
        await fsExtra.copy(config.currDir, profilePath);
        return { ok: true };
    } catch (err) {
        console.error(err);
        return { ok: false, error: err.message };
    }
});
