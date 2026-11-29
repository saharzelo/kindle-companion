import path from "path";
import { getConfig } from "../config";

const RESERVED_NAMES = new Set(["guest"]);

/**
 * Turns a profile name from the renderer into a path inside profileDir.
 * Throws a user-readable Error for anything that could escape profileDir.
 */
export function resolveProfilePath(profileName) {
    if (typeof profileName !== "string") {
        throw new Error("Profile name is missing.");
    }
    const name = profileName.trim();
    if (!name || name === "." || name === "..") {
        throw new Error("Please enter a valid profile name.");
    }
    if (/[\/\\\0]/.test(name) || path.basename(name) !== name) {
        throw new Error("Profile names can't contain slashes.");
    }
    if (RESERVED_NAMES.has(name.toLowerCase())) {
        throw new Error(`"${name}" is a reserved name.`);
    }

    const profileDir = path.resolve(getConfig().profileDir);
    const resolved = path.resolve(profileDir, name);
    if (path.dirname(resolved) !== profileDir) {
        throw new Error("Please enter a valid profile name.");
    }
    return resolved;
}
