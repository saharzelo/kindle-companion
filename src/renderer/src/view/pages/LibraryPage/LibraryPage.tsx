import { useState, useEffect } from "react";
import "./LibraryPage.css";
import BooksCatalog from "../../components/BooksCatalog/BooksCatalog";
import BookInfoModal from "../../components/BookInfoModal/BookInfoModal";
import { prepBooksData } from "../../../controller/services/bookServices";
import type { BookItem } from "../../../types";

function LibraryPage() {
    const [kindleData, setKindleData] = useState<BookItem[]>([]);
    const [selectedBookAsin, setSelectedBookAsin] = useState<string | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        async function fetchData() {
            const data = await prepBooksData()
            setKindleData(data)
        }
        fetchData();
    }, []);

    const handleBookClick = (asin: string) => {
        setSelectedBookAsin(asin);
        setShowModal(true);
    };

    const handleSearchInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(event.target.value);
    };

    const filteredBooks = kindleData.filter((book) =>
        book.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="library-page">
            <div className="catalog-header">
                <h3>Your Library: </h3>
                <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={handleSearchInputChange}
                />
            </div>
            <BooksCatalog
                books={filteredBooks}
                onBookClick={handleBookClick}
            />

            {showModal && selectedBookAsin && (
                <BookInfoModal
                    bookAsin={selectedBookAsin}
                    setShowModal={setShowModal}
                    thumbnail={kindleData.find((dict) => dict.asin == selectedBookAsin)?.thumbnail}
                />
            )}
        </div>
    );
}

export default LibraryPage;
