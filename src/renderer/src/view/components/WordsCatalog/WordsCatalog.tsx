import WordCatalogItem from "../WordCatalogItem/WordCatalogItem";
import "./WordsCatalog.css"

interface WordsCatalogProps {
    words: { word: string }[];
    onWordClick: (word: string) => void;
}

function WordsCatalog({ words, onWordClick }: WordsCatalogProps) {
    const wordsCatalog = words.map(({ word }, index) => (
        
        <WordCatalogItem
            key={index}
            word={word}
            onClick={() => onWordClick(word)}
        />
    ));


    return (
        <div className="words-catalog-container">
            {wordsCatalog}
        </div>
    );
}

export default WordsCatalog;
