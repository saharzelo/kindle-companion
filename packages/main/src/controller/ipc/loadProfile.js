import { ipcMain } from "electron";
import fs from "fs";
import { getConfig, setConfig } from "../../config";
import { resolveProfilePath } from "../profilePaths";

ipcMain.handle("loadProfile", async (event, profileName) => {
    try {
        const config = getConfig();
        if (profileName === "guest") {
            setConfig({ currDir: config.tmpDir });
            return { ok: true };
        }
        const profilePath = resolveProfilePath(profileName);
        if (!fs.existsSync(profilePath)) {
            return { ok: false, error: "That profile doesn't exist." };
        }
        setConfig({ currDir: profilePath });
        return { ok: true };
    } catch (err) {
        console.error(err);
        return { ok: false, error: err.message };
    }
});
