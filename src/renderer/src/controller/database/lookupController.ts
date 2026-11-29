import { lookupRepo } from "../../api";

export async function getRecentLookups() {
    try {
        const date = await lookupRepo.GetLatestLookupDate();
        if (!date || !date.latest_date) {
            return [];
        }
        const lookups = await lookupRepo.getLookupsByDate(date.latest_date);
        return lookups;
    } catch (error) {
        console.error(error);
    }
}

export async function getLookupsByAsin(asin: string) {
    try {
        const lookups = lookupRepo.getLookupsByAsin(asin);
        return lookups;
    } catch (error) {
        console.error(error);
    }
}

export async function getLookupCount() {
    try {
        const lookupCount = await lookupRepo.getLookupCount();
        return lookupCount;
    } catch (error) {
        console.error(error);
    }
}

export async function getWordCount() {
    try {
        const wordCount = await lookupRepo.getWordCount();
        return wordCount;
    } catch (error) {
        console.error(error);
    }
}
