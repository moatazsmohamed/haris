/**
 * عميل قاعدة البيانات: PGlite محليًا وفي الاختبارات، Neon في الإنتاج.
 * نفس SQL بالظبط في الحالتين، والـconnection string بييجي من env بس.
 */

export interface DbClient {
    query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

type PgliteLike = {
    query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

let cached: DbClient | null = null;

export function clientFromPglite(pglite: PgliteLike): DbClient {
    return {
        async query<T>(sql: string, params: unknown[] = []) {
            const result = await pglite.query<T>(sql, params);
            return { rows: result.rows };
        },
    };
}

async function neonClient(connectionString: string): Promise<DbClient> {
    // الحزمة بتتحمّل وقت التشغيل بس، عشان البيئة المحلية تفضل من غير أي اعتماد على الشبكة.
    const specifier = '@neondatabase/serverless';
    const mod = (await import(specifier)) as {
        Client: new (config: { connectionString: string }) => {
            connect(): Promise<void>;
            query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
        };
    };
    const client = new mod.Client({ connectionString });
    await client.connect();
    return {
        async query<T>(sql: string, params: unknown[] = []) {
            const result = await client.query<T>(sql, params);
            return { rows: result.rows };
        },
    };
}

export async function getDb(): Promise<DbClient> {
    if (cached) return cached;

    const url = process.env.DATABASE_URL;
    if (url) {
        cached = await neonClient(url);
        return cached;
    }

    const { PGlite } = await import('@electric-sql/pglite');
    const pglite = await PGlite.create();
    await pglite.waitReady;
    const schema = await import('node:fs').then((fs) =>
        fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'),
    );
    await pglite.exec(schema);
    cached = clientFromPglite(pglite);
    return cached;
}

export function resetDbCache(): void {
    cached = null;
}
