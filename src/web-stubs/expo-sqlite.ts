// @ts-nocheck
/**
 * Web stub for expo-sqlite.
 * In-memory SQL engine supporting the query patterns used in Lunaby.
 * Data is reset on page reload — sufficient for web dev/testing.
 */

type Row = Record<string, unknown>;

// Module-level table storage shared across all DB instances
const _tables = new Map<string, Row[]>();

function getTable(name: string): Row[] {
  if (!_tables.has(name)) _tables.set(name, []);
  return _tables.get(name)!;
}

// ── WHERE clause evaluator ────────────────────────────────────────────────────
// Consumes params left-to-right as `?` placeholders are encountered.

function matchesWhere(sql: string, params: unknown[], row: Row): boolean {
  const whereMatch = sql.match(/\bWHERE\s+(.+?)(?:\s+ORDER\s+BY|\s+LIMIT|\s*$)/is);
  if (!whereMatch) return true;

  const whereClause = whereMatch[1].trim();
  let paramIdx = 0;

  // Split by AND (simple, no nested parens needed for our query set)
  const parts = whereClause.split(/\s+AND\s+/i);

  for (const rawPart of parts) {
    const part = rawPart.trim();

    // col IN (?, ?, ...) — dynamic placeholders
    const inDynMatch = part.match(/^(\w+)\s+IN\s*\(([^)]+)\)/i);
    if (inDynMatch) {
      const col = inDynMatch[1];
      const placeholders = inDynMatch[2].split(',').map(s => s.trim());
      const vals = params.slice(paramIdx, paramIdx + placeholders.length);
      paramIdx += placeholders.length;
      if (!vals.includes(row[col])) return false;
      continue;
    }

    // col = ? (param)
    const eqParamMatch = part.match(/^(\w+)\s*=\s*\?$/);
    if (eqParamMatch) {
      const col = eqParamMatch[1];
      if (row[col] !== params[paramIdx++]) return false;
      continue;
    }

    // col = 'literal'
    const eqStrMatch = part.match(/^(\w+)\s*=\s*'([^']*)'$/);
    if (eqStrMatch) {
      if (row[eqStrMatch[1]] !== eqStrMatch[2]) return false;
      continue;
    }

    // col = integer literal
    const eqIntMatch = part.match(/^(\w+)\s*=\s*(\d+)$/);
    if (eqIntMatch) {
      // Compare loosely (stored as number or string)
      const expected = parseInt(eqIntMatch[2]);
      const actual = row[eqIntMatch[1]];
      if (actual !== expected && String(actual) !== String(expected)) return false;
      continue;
    }

    // col > ? (string comparison)
    const gtMatch = part.match(/^(\w+)\s*>\s*\?$/);
    if (gtMatch) {
      const col = gtMatch[1];
      const val = params[paramIdx++];
      if (!((row[col] as string) > (val as string))) return false;
      continue;
    }

    // col < ?
    const ltMatch = part.match(/^(\w+)\s*<\s*\?$/);
    if (ltMatch) {
      const col = ltMatch[1];
      const val = params[paramIdx++];
      if (!((row[col] as string) < (val as string))) return false;
      continue;
    }
  }

  return true;
}

// ── Value parser for VALUES list ──────────────────────────────────────────────

function parseValue(token: string, params: unknown[], cursor: { idx: number }): unknown {
  const t = token.trim();
  if (t === '?') return params[cursor.idx++];
  if (t === 'NULL') return null;
  if (t === 'null') return null;
  if (/^\d+$/.test(t)) return parseInt(t);
  if (/^\d+\.\d+$/.test(t)) return parseFloat(t);
  if (t.startsWith("'") && t.endsWith("'")) return t.slice(1, -1);
  // Fallback for unrecognised literals — treat as param
  return params[cursor.idx++];
}

// ── In-memory database object ─────────────────────────────────────────────────

function makeDb() {
  return {
    async execAsync(sql: string): Promise<void> {
      // Split on ; to handle multi-statement strings
      const stmts = sql.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of stmts) {
        const createMatch = stmt.match(/CREATE TABLE IF NOT EXISTS\s+(\w+)/i);
        if (createMatch) getTable(createMatch[1]);
        // CREATE INDEX — ignored (no index needed for in-memory)
      }
    },

    async runAsync(
      sql: string,
      params: unknown[] = [],
    ): Promise<{ lastInsertRowId: number; changes: number }> {
      const norm = sql.replace(/\s+/g, ' ').trim();

      // ── INSERT [OR REPLACE] INTO ────────────────────────────────────────────
      const insertMatch = norm.match(
        /INSERT(?:\s+OR\s+REPLACE)?\s+INTO\s+(\w+)\s*\(([^)]+)\)\s+VALUES\s*\(([^)]+)\)/i,
      );
      if (insertMatch) {
        const tableName = insertMatch[1];
        const cols = insertMatch[2].split(',').map(s => s.trim());
        // Tokenise VALUES list carefully (commas may not appear inside values for our query set)
        const valTokens = insertMatch[3].split(',').map(s => s.trim());
        const cursor = { idx: 0 };
        const newRow: Row = {};
        for (let i = 0; i < cols.length; i++) {
          newRow[cols[i]] = parseValue(valTokens[i] ?? '?', params, cursor);
        }

        const rows = getTable(tableName);

        // ON CONFLICT(pk) DO UPDATE SET …
        const conflictMatch = norm.match(/ON CONFLICT\((\w+)\)\s*DO UPDATE SET\s+(.+)$/i);
        if (conflictMatch) {
          const pkCol = conflictMatch[1];
          const updateStr = conflictMatch[2];
          const existIdx = rows.findIndex(r => r[pkCol] === newRow[pkCol]);
          if (existIdx >= 0) {
            const setClauses = updateStr.split(',').map(s => s.trim());
            for (const clause of setClauses) {
              const m = clause.match(/^(\w+)\s*=\s*excluded\.(\w+)$/i);
              if (m) rows[existIdx][m[1]] = newRow[m[2]];
            }
            return { lastInsertRowId: 0, changes: 1 };
          }
        }

        rows.push(newRow);
        return { lastInsertRowId: rows.length, changes: 1 };
      }

      // ── UPDATE ──────────────────────────────────────────────────────────────
      const updateMatch = norm.match(/UPDATE\s+(\w+)\s+SET\s+(.+?)\s+WHERE\s+(.+)$/i);
      if (updateMatch) {
        const tableName = updateMatch[1];
        const setStr = updateMatch[2];
        const whereStr = updateMatch[3];
        const rows = getTable(tableName);

        // Parse SET assignments (consume params in order)
        const setClauses = setStr.split(',').map(s => s.trim());
        let setCursor = 0;
        const updates: Row = {};
        for (const clause of setClauses) {
          const mParam = clause.match(/^(\w+)\s*=\s*\?$/);
          const mInt   = clause.match(/^(\w+)\s*=\s*(\d+)$/);
          const mStr   = clause.match(/^(\w+)\s*=\s*'([^']*)'$/);
          if (mParam) { updates[mParam[1]] = params[setCursor++]; }
          else if (mInt) { updates[mInt[1]] = parseInt(mInt[2]); }
          else if (mStr) { updates[mStr[1]] = mStr[2]; }
        }

        const whereParams = params.slice(setCursor);
        let changes = 0;
        for (const row of rows) {
          if (matchesWhere(`SELECT * FROM t WHERE ${whereStr}`, whereParams, row)) {
            Object.assign(row, updates);
            changes++;
          }
        }
        return { lastInsertRowId: 0, changes };
      }

      // ── DELETE ───────────────────────────────────────────────────────────────
      const deleteMatch = norm.match(/DELETE FROM\s+(\w+)\s+WHERE\s+(.+)$/i);
      if (deleteMatch) {
        const tableName = deleteMatch[1];
        const whereStr = deleteMatch[2];
        const rows = getTable(tableName);
        const before = rows.length;
        const kept = rows.filter(row => !matchesWhere(`SELECT * FROM t WHERE ${whereStr}`, params, row));
        _tables.set(tableName, kept);
        return { lastInsertRowId: 0, changes: before - kept.length };
      }

      return { lastInsertRowId: 0, changes: 0 };
    },

    async getAllAsync<T extends Row>(
      sql: string,
      params: unknown[] = [],
    ): Promise<T[]> {
      const norm = sql.replace(/\s+/g, ' ').trim();

      // COUNT(*) query
      const countMatch = norm.match(/SELECT\s+COUNT\(\*\)\s+(?:as\s+)?(\w+)\s+FROM\s+(\w+)/i);
      if (countMatch) {
        const alias    = countMatch[1];
        const tblName  = countMatch[2];
        const rows     = getTable(tblName);
        const matching = rows.filter(row => matchesWhere(norm, params, row));
        return [{ [alias]: matching.length } as unknown as T];
      }

      // Regular SELECT
      const fromMatch = norm.match(/FROM\s+(\w+)/i);
      if (!fromMatch) return [];
      const tableName = fromMatch[1];
      const rows = getTable(tableName);

      let result = rows.filter(row => matchesWhere(norm, params, row));

      // ORDER BY col [ASC|DESC]
      const orderMatch = norm.match(/ORDER BY\s+(\w+)(?:\s+(DESC|ASC))?/i);
      if (orderMatch) {
        const col  = orderMatch[1];
        const desc = (orderMatch[2] ?? 'ASC').toUpperCase() === 'DESC';
        result = result.slice().sort((a, b) => {
          const av = String(a[col] ?? '');
          const bv = String(b[col] ?? '');
          return desc ? bv.localeCompare(av) : av.localeCompare(bv);
        });
      }

      return result as T[];
    },

    async getFirstAsync<T extends Row>(
      sql: string,
      params: unknown[] = [],
    ): Promise<T | null> {
      const results = await this.getAllAsync<T>(sql, params);
      return results[0] ?? null;
    },

    async closeAsync(): Promise<void> {},

    async withTransactionAsync(fn: () => Promise<void>): Promise<void> {
      await fn();
    },
  };
}

// Singleton per DB name (so openDatabaseAsync and openDatabaseSync share state)
const _dbInstances = new Map<string, ReturnType<typeof makeDb>>();

function getDbInstance(name: string) {
  if (!_dbInstances.has(name)) _dbInstances.set(name, makeDb());
  return _dbInstances.get(name)!;
}

export async function openDatabaseAsync(name: string) {
  return getDbInstance(name);
}

/** Synchronous open — returns the same in-memory instance as openDatabaseAsync */
export function openDatabaseSync(name: string) {
  return getDbInstance(name);
}

export const SQLiteDatabase = makeDb;
