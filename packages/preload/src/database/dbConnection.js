import path from "path";
import sqlite3 from "sqlite3";
import { getConfig } from "../ipc/getConfig";

let connection;

function createConnection(dbFilePath) {
    connection = new sqlite3.Database(dbFilePath, sqlite3.OPEN_READONLY, (err) => {
        if (err) {
            console.error(err.message);
        }
    });
    connection.on("trace", (query) => {
        console.log(`Executing query: ${query}`);
    });
}

export function closeConnection() {
    if (!connection) {
        return Promise.resolve();
    }
    const old = connection;
    connection = undefined;
    return new Promise((resolve) => {
        old.close((err) => {
            if (err) {
                console.error(err.message);
            }
            resolve();
        });
    });
}

async function getConnection() {
    const config = await getConfig();
    const dbFilePath = path.join(config.currDir, "vocab.db");

    if (!connection || connection.filename !== dbFilePath) {
        await closeConnection();
        createConnection(dbFilePath);
    }
    return connection;
}

export async function runQuery(query, params, method = "all") {
    try {
        const con = await getConnection();
        const rows = await new Promise((resolve, reject) => {
            con[method](query, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(rows);
                }
            });
        });
        return rows;
    } catch (err) {
        console.error(err);
    }
}
