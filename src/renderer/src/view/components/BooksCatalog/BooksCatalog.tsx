import BookCatalogItem from "../BookCatalogItem/BookCatalogItem";
import "./BooksCatalog.css";
import type { BookItem } from "../../../types";

interface BooksCatalogProps {
    books: BookItem[];
    onBookClick: (asin: string) => void;
}

function BooksCatalog({ books, onBookClick }: BooksCatalogProps) {
    const booksCatalog = books.map(({ title, asin, thumbnail, meta }, index) => (
        <BookCatalogItem
            key={index}
            title={title}
            thumbnail={thumbnail}
            metadata={meta.wordCount}
            onClick={() => onBookClick(asin)}
        />
    ));
    return <div className="book-catalog-container">{booksCatalog}</div>;
}

export default BooksCatalog;
