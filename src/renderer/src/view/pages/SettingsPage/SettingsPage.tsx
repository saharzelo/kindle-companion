import { useState } from "react";
import "./SettingsPage.css";
import { saveProfile, deleteProfile } from "../../../api"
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

    const handleProfileSave = async () => {
        const name = saveProfileName.trim();
        if (!name) {
            setMessage({ error: true, text: "Please enter a profile name." });
            return;
        }
        const result = await saveProfile(name);
        if (!result || !result.ok) {
            setMessage({ error: true, text: (result && result.error) || "Couldn't save the profile." });
            return;
        }
        setMessage(undefined);
        await setProfile(name);
    }

    const handleProfileDelete = async () => {
        if (!deleteProfileName) {
            return;
        }
        if (!window.confirm(`Delete the profile "${deleteProfileName}"? This can't be undone.`)) {
            return;
        }
        const result = await deleteProfile(deleteProfileName);
        if (!result || !result.ok) {
            setMessage({ error: true, text: (result && result.error) || "Couldn't delete the profile." });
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
                <h3>Profiles</h3>
                <h4>Save Profile:</h4>
                <div className="text-box">
                    <input type="text" placeholder="Name" value={saveProfileName} onChange={(event) => setSaveProfileName(event.target.value)} ></input>
                    <button onClick={handleProfileSave}> Save </button>
                </div>
                <h4>Delete Profile:</h4>
                <div className="profile-delete">
                    <select value={deleteProfileName} onChange={(event) => setDeleteProfileName(event.target.value)}>
                        <option value="" disabled>Select a Profile</option>
                        {fetchedProfiles.map((profile) => (<option key={profile} value={profile}>{profile}</option>))}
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
