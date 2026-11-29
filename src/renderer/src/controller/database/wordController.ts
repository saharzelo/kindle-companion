import { wordRepo } from "../../api";

export async function getBookTitlesByWord(word: string) {
    try {
        const wordData = await wordRepo.getWordUsageByWord(word);
        return wordData;
    } catch (error) {
        console.error(error);
    }
}
