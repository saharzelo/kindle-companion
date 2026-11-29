import { runQuery } from "../dbConnection";

// Kindle schema note: LOOKUPS.book_key references BOOK_INFO.id (not guid),
// and the time of a lookup is LOOKUPS.timestamp (WORDS.timestamp is the first lookup only).

async function getAllBooks() {
    const query = "SELECT title, asin FROM BOOK_INFO";
    return await runQuery(query);
}

async function getBookByAsin(asin) {
    const query = `
    SELECT
      b.title AS title,
      b.authors AS author,
      strftime('%m/%d/%Y', datetime(MIN(l.timestamp) / 1000, 'unixepoch')) AS minTime,
      strftime('%m/%d/%Y', datetime(MAX(l.timestamp) / 1000, 'unixepoch')) AS maxTime,
      COUNT(DISTINCT l.word_key) AS wordCount
    FROM
      BOOK_INFO b
      LEFT JOIN LOOKUPS l ON l.book_key = b.id
    WHERE
      b.asin = ?
    GROUP BY
      b.asin;
    `;
    return await runQuery(query, [asin], "get");
}

async function getBooksByDate(date) {
    const query = `
    SELECT DISTINCT b.title, b.asin
    FROM LOOKUPS l
    JOIN BOOK_INFO b ON b.id = l.book_key
    WHERE date(l.timestamp / 1000, 'unixepoch') = ?
    `;
    return await runQuery(query, [date]);
}

async function getBookCount() {
    const query = "SELECT COUNT(*) as bookCount FROM BOOK_INFO";
    return await runQuery(query, [], "get");
}

async function getWordCountByAsin() {
    const query = `
    SELECT 
        b.asin, 
        COUNT(DISTINCT l.word_key) AS wordCount
    FROM 
        BOOK_INFO b
    LEFT JOIN LOOKUPS l ON b.id = l.book_key
    GROUP BY b.asin;`;
    return await runQuery(query, []);
}

export const bookRepo = {
    getAllBooks,
    getBookByAsin,
    getBooksByDate,
    getBookCount,
    getWordCountByAsin,
};
