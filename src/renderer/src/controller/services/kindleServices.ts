import { getLookupCount, getWordCount } from "../database/lookupController";
import { getBookCount } from "../database/bookController";
import type { KindleMeta } from "../../types";

export async function prepKindleMeta(): Promise<KindleMeta> {
    const bookCount = await getBookCount();
    const lookupCount = await getLookupCount();
    const wordCount = await getWordCount();
    const metadata = { ...bookCount, ...lookupCount, ...wordCount };
    return metadata;
}
