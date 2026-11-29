import { getLookupCount, getWordCount } from "../database/lookupController";
import { getBookCount } from "../database/bookController";

export async function prepKindleMeta() {
    const bookCount = await getBookCount();
    const lookupCount = await getLookupCount();
    const wordCount = await getWordCount();
    const metadata = { ...bookCount, ...lookupCount, ...wordCount };
    return metadata;
}
