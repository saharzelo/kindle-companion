import { useState, useEffect } from "react";
import ModalHeader from '../ModalHeader/ModalHeader';
import ModalBackground from '../ModalBackground/ModalBackground';
import LoadingScreen from "../LoadingScreen/LoadingScreen";
import Table from "../Table/Table";
import { format } from "../../../controller/helpers/format";
import AddTo from "../../public/icons/addTo.svg?react"
import RemoveFrom from '../../public/icons/removeFrom.svg?react'
import { getBookTitlesByWord } from "../../../controller/database/wordController";
import "./WordInfoModal.css";
import type { WordUsageRow } from "../../../../../shared/ipc-contract";

interface WordInfoModalProps {
    word: string;
    setShowModal: (show: false) => void;
}

function WordInfoModal({ word, setShowModal }: WordInfoModalProps) {
    const handleCloseModal = () => setShowModal(false);
    const [wordMeta, setWordMeta] = useState<WordUsageRow[]>();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function prepWord() {
            const wordMeta = await getBookTitlesByWord(word)
            setWordMeta(wordMeta);
            setLoading(false);
        }
        prepWord();
    }, [word]);

    if (loading) {
        return <LoadingScreen />;
    }
    const usages = wordMeta || [];
    const latest = usages[0];
    const appearedCount = usages.length;
    return (
        <>
            <ModalBackground onClick={handleCloseModal} />
            <div className="word-modal-content">
                <ModalHeader onClick={handleCloseModal} breadcrumb={"Lookups / " + format.ucFirst(word)} />
                <div className="word-modal-body">
                    <div className="header">
                        <h3>{format.ucFirst(word)}</h3>
                        <div className="button-group"> <AddTo /> <RemoveFrom /></div>
                    </div>
                    <div className="body">

                        <div className="word-info">
                            <p>Last Appeared On: <span className="last-appeared"> {latest?.title || "Unknown book"}</span></p>
                            <p>Last Appeared at: <span className="last-appeared"> {latest?.date || "-"}</span></p>
                            <p>Appeared: <span className="Appeared">{appearedCount} {appearedCount === 1 ? "time" : "times"}</span></p>
                        </div>
                        <h4> {format.ucFirst(word)} Appeared on:</h4>

                        <div className="word-table">
                            <Table tableData={usages} tableHeaders={['Book', 'Usage', 'Date']} />
                        </div>
                    </div>

                </div>
            </div>
        </>
    );
}

export default WordInfoModal;
