import { runQuery } from "../dbConnection";

async function getWordUsageByWord(word) {
    // Newest first: the first row is the latest appearance.
    const query = `
        SELECT 
        b.title, l.usage, strftime('%m/%d/%Y %H:%M:%S', datetime(l.timestamp / 1000, 'unixepoch')) AS date
        FROM WORDS w
        JOIN LOOKUPS l ON w.id = l.word_key
        LEFT JOIN BOOK_INFO b ON l.book_key = b.id
        WHERE w.word = ?
        ORDER BY l.timestamp DESC
    `;
    return await runQuery(query, [word]);
}
export const wordRepo = {
    getWordUsageByWord,
};
