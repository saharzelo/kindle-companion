import "./BookCatalogItem.css";

interface BookCatalogItemProps {
    thumbnail: string | null | undefined;
    title: string;
    metadata: number | undefined;
    onClick: () => void;
}

function BookCatalogItem({ thumbnail, title, metadata, onClick }: BookCatalogItemProps) {
    return (
        <div className="book-preview-item" onClick={onClick}>
            <div className="book-thumbnail">
                {thumbnail ? (
                    <img id="book-thumnail" src={thumbnail}/>
                ) : (
                    <div className="missing-thumbnail-wrapper">
                        <div className="missing-thumbnail">
                            {title.charAt(0)}
                        </div>
                    </div>
                )}
            </div>
            <div className="book-title">
                <h6>{title}</h6>
            </div>
            <div className="book-info">
                <span>Vocabulary: {metadata}</span> <span>Clippings: 0</span>
            </div>
        </div>
    );
}

export default BookCatalogItem;
