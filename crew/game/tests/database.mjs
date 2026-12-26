// SPDX-License-Identifier: AGPL-3.0-only
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// Match the bound-statement API our Worker uses. No network or production data.
export function database() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync('drizzle/0000_sparkling_gladiator.sql', 'utf8'));
  const db = {
    prepare(text) {
      const stmt = sql.prepare(text);
      return {
        bind(...params) {
          return {
            async run() { return { meta: stmt.run(...params) }; },
            async first() { return stmt.get(...params); }
          };
        }
      };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const results = await Promise.all(statements.map(stmt => stmt.run()));
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
  return { sql, db };
}
