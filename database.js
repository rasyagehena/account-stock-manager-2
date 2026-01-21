// database.js
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        this.db = new sqlite3.Database('./database.sqlite', (err) => {
            if (err) {
                console.error('Database connection error:', err);
            } else {
                console.log('Connected to SQLite database');
                this.initDatabase();
            }
        });
    }

    initDatabase() {
        // Accounts table
        this.db.run(`
            CREATE TABLE IF NOT EXISTS accounts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                google_password TEXT NOT NULL,
                moonton_password TEXT NOT NULL,
                secondary_password TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Account images table
        this.db.run(`
            CREATE TABLE IF NOT EXISTS account_images (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                account_id INTEGER NOT NULL,
                image_path TEXT NOT NULL,
                image_order INTEGER DEFAULT 0,
                uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
            )
        `);

        // Create indexes for performance
        this.db.run(`CREATE INDEX IF NOT EXISTS idx_account_email ON accounts(email)`);
        this.db.run(`CREATE INDEX IF NOT EXISTS idx_images_account ON account_images(account_id)`);
    }

    // Account CRUD operations
    async createAccount(data) {
        return new Promise((resolve, reject) => {
            const sql = `INSERT INTO accounts (email, google_password, moonton_password, secondary_password) 
                        VALUES (?, ?, ?, ?)`;
            this.db.run(sql, [data.email, data.google_password, data.moonton_password, data.secondary_password], 
                function(err) {
                    if (err) reject(err);
                    resolve(this.lastID);
                });
        });
    }

    async getAllAccounts() {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT a.*, 
                       GROUP_CONCAT(ai.image_path) as images,
                       COUNT(ai.id) as image_count
                FROM accounts a
                LEFT JOIN account_images ai ON a.id = ai.account_id
                GROUP BY a.id
                ORDER BY a.created_at DESC
            `;
            this.db.all(sql, [], (err, rows) => {
                if (err) reject(err);
                // Parse images string to array
                rows = rows.map(row => ({
                    ...row,
                    images: row.images ? row.images.split(',') : []
                }));
                resolve(rows);
            });
        });
    }

    async getAccountById(id) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT a.*, 
                       GROUP_CONCAT(ai.image_path ORDER BY ai.image_order) as images
                FROM accounts a
                LEFT JOIN account_images ai ON a.id = ai.account_id
                WHERE a.id = ?
                GROUP BY a.id
            `;
            this.db.get(sql, [id], (err, row) => {
                if (err) reject(err);
                if (row) {
                    row.images = row.images ? row.images.split(',') : [];
                }
                resolve(row);
            });
        });
    }

    async addAccountImages(accountId, imagePaths) {
        const stmt = this.db.prepare(
            `INSERT INTO account_images (account_id, image_path, image_order) VALUES (?, ?, ?)`
        );
        
        for (let i = 0; i < imagePaths.length; i++) {
            await new Promise((resolve, reject) => {
                stmt.run([accountId, imagePaths[i], i], (err) => {
                    if (err) reject(err);
                    resolve();
                });
            });
        }
        stmt.finalize();
    }

    async deleteAccount(id) {
        return new Promise((resolve, reject) => {
            this.db.run('DELETE FROM accounts WHERE id = ?', [id], function(err) {
                if (err) reject(err);
                resolve(this.changes);
            });
        });
    }
}

module.exports = new Database();