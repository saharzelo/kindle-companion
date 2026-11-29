import { useState } from 'react';
import './LoginPage.css'
import { extractKindleContent } from "../../../api";
import LoginIcon from '../../public/icons/loginIcon.svg?react'
import Dropdown from '../../components/Dropdown/Dropdown';
import type { ActionResult } from '../../../api';

interface LoginPageProps {
    fetchedProfiles: string[];
    setProfile: (name: string) => Promise<ActionResult>;
}


function LoginPage({ fetchedProfiles, setProfile }: LoginPageProps) {

    const [error, setError] = useState<string>();

    const handleFileExplorer = async () => {
        setError(undefined);
        try {
            const result = await extractKindleContent();
            if (result && result.ok && result.name) {
                setProfile(result.name);
            } else {
                setError((result && result.error) || "Import failed.");
            }
        } catch (error) {
            console.error(error);
            setError("Import failed.");
        }
    };

    return (
        <div className="login-modal-bg">
            <div className="login-modal-content">
                <div className="header">
                    <LoginIcon />
                    <h1>Lookback</h1>
                    <h6>Choose your Kindle Device and Find Your Companion!</h6>
                </div>
                <div className='body'>
                    <div className="input-group">
                        <Dropdown options={fetchedProfiles || []} title={"Profiles"} onClick={setProfile} />
                    </div>
                    <div className="under-text">
                        <span> or </span> <span onClick={() => handleFileExplorer()} id="open-span">open</span> <span>Kindle</span>

                    </div>
                    {error && <p className="login-error">{error}</p>}

                </div>
                <div className="footer">
                    <div className="footer-header">
                        <h2 className="razor" />
                    </div>
                    <div className="body">
                        <span>Device Status: WIP</span>
                        <a id='create-account' href='https://github.com/saharzelo/kindle-companion'> Source Code </a>
                    </div>
                </div>
            </div>
        </div >


    );
}

export default LoginPage;
