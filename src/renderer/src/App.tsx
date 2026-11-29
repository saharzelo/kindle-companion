import { useState, useEffect } from "react";
import Sidebar from "./view/components/Sidebar/Sidebar";
import Topbar from "./view/components/Topbar/Topbar";
import LoginPage from "./view/pages/LoginPage/LoginPage";
import HomePage from "./view/pages/HomePage/HomePage";
import LibraryPage from "./view/pages/LibraryPage/LibraryPage";
import SettingsPage from "./view/pages/SettingsPage/SettingsPage";
import { getProfiles, loadProfile } from "./api";
import type { ActionResult } from "./api";
import "./App.css";

function App() {
    const [fetchedProfiles, setFetchedProfiles] = useState<string[]>([]);
    const [currProfile, setCurrProfile] = useState<string>();
    const [currPage, setCurrPage] = useState("homepage");

    async function refreshProfiles() {
        const profiles = await getProfiles();
        setFetchedProfiles(profiles || []);
    }

    useEffect(() => {
        refreshProfiles();
    }, [currProfile]);

    async function handleSync(profileName: string | null): Promise<ActionResult> {
        if (!profileName) {
            setCurrProfile(undefined);
            return { ok: true };
        }
        // Switch currDir in main before remounting, so the pages don't query the old profile.
        const result = await loadProfile(profileName);
        if (result && result.ok) {
            setCurrProfile(profileName);
        } else {
            console.error(result && result.error);
        }
        return result;
    }

    return (
        <div className="App" key={currProfile}>
            <Sidebar setPage={setCurrPage} currPage={currPage} />
            <div className="main-container">
                <Topbar currProfile={currProfile} fetchedProfiles={fetchedProfiles} setProfile={handleSync} />

                {currProfile && currPage === "library" && <LibraryPage />}
                {currProfile && currPage === "settings" && <SettingsPage currProfile={currProfile} fetchedProfiles={fetchedProfiles} setProfile={handleSync} refreshProfiles={refreshProfiles}/>}
                {currProfile && currPage === "homepage" && <HomePage />}
                
                {!currProfile && <LoginPage fetchedProfiles={fetchedProfiles} setProfile={handleSync} /> }
            </div>
        </div>
    );
}

export default App;
