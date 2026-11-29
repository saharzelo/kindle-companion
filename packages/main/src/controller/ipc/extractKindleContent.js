import path from "path";
import fs from "fs";
import { extractVocabulary } from "../extractors/extractVocabulary";
import { dialog, ipcMain } from "electron";
import { extractThumbnails } from "../extractors/extractThumbnails";
import { getConfig } from "../../config";

ipcMain.handle("kindle/export-content", async () => {
    try {
        const result = await dialog.showOpenDialog({
            title: "Select your Kindle",
            properties: ["openDirectory"],
        });
        const kindlePath = result.filePaths && result.filePaths[0];
        if (result.canceled || !kindlePath) {
            return { ok: false, error: "No folder selected." };
        }

        const vocabPath = path.join(kindlePath, getConfig().vocabFilePath);
        if (!fs.existsSync(vocabPath)) {
            return {
                ok: false,
                error: "This folder isn't a Kindle: system/vocabulary/vocab.db was not found. Pick the Kindle's root folder.",
            };
        }

        const copied = await extractVocabulary(kindlePath);
        if (!copied) {
            return { ok: false, error: "Couldn't copy the vocabulary database from the Kindle." };
        }
        await extractThumbnails(kindlePath); // covers are best-effort

        return { ok: true };
    } catch (error) {
        console.error(`Export failed: ${error.message}`);
        return { ok: false, error: `Import failed: ${error.message}` };
    }
});
