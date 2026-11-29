import { runQuery } from "../dbConnection";

async function getLookupsByAsin(asin) {
    const query = `
        SELECT w.word, l.usage, strftime('%m/%d/%Y %H:%M:%S', datetime(l.timestamp / 1000, 'unixepoch')) as timestamp_formatted, w.stem
        FROM BOOK_INFO b
        JOIN LOOKUPS l ON b.id = l.book_key
        JOIN WORDS w ON l.word_key = w.id
        WHERE b.asin = ?
        ORDER BY l.timestamp DESC`;
    return await runQuery(query, [asin]);
}

async function getLookupsByDate(date) {
    // One row per word: SQLite returns the bare columns from the row holding MAX(l.timestamp).
    const query = `
        SELECT w.word, b.title, l.usage, strftime('%m/%d/%Y %H:%M:%S', datetime(l.timestamp / 1000, 'unixepoch')) as timestamp_formatted, w.stem, b.asin, MAX(l.timestamp) AS ts
        FROM LOOKUPS l
        JOIN WORDS w ON l.word_key = w.id
        LEFT JOIN BOOK_INFO b ON b.id = l.book_key
        WHERE date(l.timestamp / 1000, 'unixepoch') = ?
        GROUP BY w.word
        ORDER BY ts DESC
    `;
    return await runQuery(query, [date]);
}

async function GetLatestLookupDate() {
    const query = `
        SELECT 
            date(MAX(timestamp) / 1000, 'unixepoch') AS latest_date 
        FROM 
            LOOKUPS`;
    return await runQuery(query, [], "get");
}

async function getLookupCount() {
    const query = "SELECT COUNT(*) as lookupCount FROM LOOKUPS";
    return await runQuery(query, [], "get");
}

async function getWordCount() {
    const query = "SELECT COUNT(DISTINCT word_key) as wordCount FROM LOOKUPS";
    return await runQuery(query, [], "get");
}

export const lookupRepo = {
    getLookupsByAsin,
    getLookupsByDate,
    GetLatestLookupDate,
    getLookupCount,
    getWordCount,
};
