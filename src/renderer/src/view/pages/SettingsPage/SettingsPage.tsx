import { useState } from "react";
import "./SettingsPage.css";
import { renameProfile, deleteProfile, isDemoProfile } from "../../../api"
import type { ActionResult } from "../../../api";

interface SettingsPageProps {
    setProfile: (name: string | null) => Promise<ActionResult>;
    fetchedProfiles?: string[];
    currProfile: string;
    refreshProfiles: () => Promise<void>;
}


function SettingsPage({ setProfile, fetchedProfiles = [], currProfile, refreshProfiles }: SettingsPageProps) {
    const [saveProfileName, setSaveProfileName] = useState("");
    const [deleteProfileName, setDeleteProfileName] = useState("");
    const [message, setMessage] = useState<{ error: boolean; text: string }>();

    const handleProfileRename = async () => {
        const name = saveProfileName.trim();
        if (!name) {
            setMessage({ error: true, text: "Please enter a library name." });
            return;
        }
        const result = await renameProfile(currProfile, name);
        if (!result || !result.ok) {
            setMessage({ error: true, text: (result && result.error) || "Couldn't rename the library." });
            return;
        }
        setMessage(undefined);
        setSaveProfileName("");
        await setProfile(name);
    }

    const handleProfileDelete = async () => {
        if (!deleteProfileName) {
            return;
        }
        if (!window.confirm(`Delete the library "${deleteProfileName}" and all its lookups? This can't be undone.`)) {
            return;
        }
        const result = await deleteProfile(deleteProfileName);
        if (!result || !result.ok) {
            setMessage({ error: true, text: (result && result.error) || "Couldn't delete the library." });
            return;
        }
        setMessage({ error: false, text: `Deleted "${deleteProfileName}".` });
        const deleted = deleteProfileName;
        setDeleteProfileName("");
        if (deleted === currProfile) {
            setProfile(null);
        } else {
            await refreshProfiles();
        }
    }

    return (
        <div className="settings-page">
            <div className="catalog-header">
                <h3>Your Settings: </h3>
            </div>

            <div className="settings-container">
                <h3>Libraries</h3>
                {!isDemoProfile(currProfile) && (
                    <>
                        <h4>Rename This Library:</h4>
                        <div className="text-box">
                            <input type="text" placeholder={currProfile} value={saveProfileName} onChange={(event) => setSaveProfileName(event.target.value)} ></input>
                            <button onClick={handleProfileRename}> Rename </button>
                        </div>
                    </>
                )}
                <h4>Delete Library:</h4>
                <div className="profile-delete">
                    <select value={deleteProfileName} onChange={(event) => setDeleteProfileName(event.target.value)}>
                        <option value="" disabled>Select a Library</option>
                        {fetchedProfiles.filter((profile) => !isDemoProfile(profile)).map((profile) => (<option key={profile} value={profile}>{profile}</option>))}
                    </select>
                    <button onClick={handleProfileDelete} disabled={!deleteProfileName}>Delete</button>
                </div>
                {message && (
                    <p className={message.error ? "settings-message settings-error" : "settings-message"}>{message.text}</p>
                )}
            </div>
        </div>
    );
}

export default SettingsPage;
