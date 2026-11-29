import './Sidebar.css';
import AppIcon from '../../public/icons/loginIcon.svg?react'

import BookSvg from '../../public/icons/book.svg?react'
import HomeSvg from '../../public/icons//home.svg?react'
import SettingsSvg from '../../public/icons/settings.svg?react'
interface SidebarProps {
    setPage: (page: string) => void;
    currPage: string;
}

function Sidebar({ setPage, currPage }: SidebarProps) {

    const handleSetPage = (curPage: string) => {
        setPage(curPage)
    }
    return (
        <div className="sidebar">
            <div className="app-logo"><AppIcon /></div>
            <div
                className={`button-group ${currPage === 'homepage' ? 'active' : ''}`}
                onClick={() => { handleSetPage('homepage') }}>
                <HomeSvg />
            </div>
            <div
                className={`button-group ${currPage === 'library' ? 'active' : ''}`}
                onClick={() => { handleSetPage('library') }}>
                <BookSvg />
            </div>
            <div
                className={`button-group ${currPage === 'settings' ? 'active' : ''}`}
                onClick={() => { handleSetPage('settings') }}>
                <SettingsSvg />
            </div>
        </div>
    );
}

export default Sidebar;