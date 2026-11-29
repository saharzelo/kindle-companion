import { bookRepo, lookupRepo } from "../../api";

export async function getBooksByLastDate() {
    try {
        const date = await lookupRepo.GetLatestLookupDate();
        if (!date || !date.latest_date) {
            return [];
        }
        const books = await bookRepo.getBooksByDate(date.latest_date);
        return books;
    } catch (error) {
        console.error(error);
    }
}

export async function getAllBooks() {
    try {
        const books = await bookRepo.getAllBooks();
        return books;
    } catch (error) {
        console.error(error);
    }
}

export async function getBookByAsin(asin: string) {
    try {
        const books = await bookRepo.getBookByAsin(asin);
        return books;
    } catch (error) {
        console.error(error);
    }
}

export async function getBookCount() {
    try {
        const bookCount = await bookRepo.getBookCount();
        return bookCount;
    } catch (error) {
        console.error(error);
    }
}

export async function getWordCountByAsin() {
    try {
        const wordCount = await bookRepo.getWordCountByAsin();
        const wordCountAsinMap: Record<string, number> = {};
        (wordCount || []).forEach((book) => {
            wordCountAsinMap[book.asin] = book.wordCount;
        });
        return wordCountAsinMap;
    } catch (error) {
        console.error(error);
    }
}
