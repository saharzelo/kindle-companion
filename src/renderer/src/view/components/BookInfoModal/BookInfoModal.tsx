import "./BookInfoModal.css";
import Table from "../Table/Table";
import ModalHeader from "../ModalHeader/ModalHeader";
import WordInfoModal from "../WordInfoModal/WordInfoModal";
import ModalBackground from "../ModalBackground/ModalBackground";
import { useState, useEffect } from "react";
import { prepBookData } from "../../../controller/services/bookServices";
import LoadingScreen from "../LoadingScreen/LoadingScreen";
import type { BookData } from "../../../types";
import type { BookDetails, BookLookupRow } from "../../../../../shared/ipc-contract";

interface BookInfoModalProps {
    bookAsin: string;
    setShowModal: (show: boolean) => void;
    thumbnail: string | null | undefined;
}

function BookInfoModal({ bookAsin, setShowModal, thumbnail }: BookInfoModalProps) {
    const handleCloseModal = () => setShowModal(false);
    const [bookData, setBookMetadta] = useState<BookData>({ meta: undefined, lookups: [] });
    const [loading, setLoading] = useState(true);
    const [selectedWord, setSeletedWord] = useState<string>();

    useEffect(() => {
        async function prepBook() {
            const bookData = await prepBookData(bookAsin);
            setBookMetadta(bookData);
            setLoading(false);
        }
        prepBook();
    }, [bookAsin]);

    // Also used as the word modal's close callback, which passes false.
    const handleWordClick = (word: BookLookupRow | false) => {
        setSeletedWord(word ? word.word : undefined);
    };

    if (loading) {
        return <LoadingScreen />;
    }
    const meta: Partial<BookDetails> = bookData.meta ?? {};
    return (
        <>
            <ModalBackground onClick={handleCloseModal} />
            <div className="modal-content">
                <ModalHeader
                    onClick={handleCloseModal}
                    breadcrumb={"Library / " + meta.title}
                />
                <div className="modal-body">
                    <div className="book-cover">
                        {thumbnail ? (
                            <>
                                <img id="cover-img" src={thumbnail} />
                                <img id="thumb-img" src={thumbnail} />
                            </>
                        ) : (
                            <>
                                <div id="missing-cover-img">missing thumbnail..</div>
                                <div id="missing-thumb-img">
                                    <span>{meta.title?.charAt(0)}</span>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="info-box">
                        <div className="book-title">
                            <h3>{meta.title}</h3>
                        </div>

                        <div className="info-text">
                            <p>
                                Author:
                                <span className="author-name">
                                    {meta.author}
                                </span>
                            </p>
                            <p>
                                Full Name:
                                <span className="full-name">
                                    {meta.title}
                                </span>
                            </p>
                            <p>
                                Last synced:
                                <span className="last-synced">WIP</span>
                            </p>
                            <p>
                                Last Book Activity:
                                <span className="last-highlighted">
                                    {meta.maxTime}
                                </span>
                            </p>
                            <p>
                                Words Defined:
                                <span className="author-name">
                                    {meta.wordCount}
                                </span>
                            </p>
                            <p>
                                Clippings:
                                <span className="full-name">WIP</span>
                            </p>
                            <p>
                                Highlights:
                                <span className="last-synced">WIP</span>
                            </p>
                        </div>
                    </div>
                    <div className="book-table">
                        <div className="table-toolbar">
                            <h3> Words </h3> <h3> Clippings </h3>
                        </div>
                        <Table
                            enableActions={true}
                            onClick={handleWordClick}
                            tableHeaders={[
                                "Word",
                                "usage",
                                "timestamp",
                                "stem",
                                "actions",
                            ]}
                            tableData={bookData.lookups}
                        />

                        {selectedWord && (
                            <WordInfoModal
                                word={selectedWord}
                                setShowModal={handleWordClick}
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default BookInfoModal;
