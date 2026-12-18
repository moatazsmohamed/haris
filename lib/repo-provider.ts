import * as store from './store';
import { getDb } from './db';
import { createMemoryRepo, createPostgresRepo, type Repo } from './repo';

/**
 * اختيار المخزن: Postgres لو فيه DATABASE_URL، وغير كده ذاكرة.
 * كل المسارات بتستدعي getRepo() ومش فارقة معاها التفاصيل.
 */
export async function getRepo(): Promise<Repo> {
    if (process.env.DATABASE_URL) {
        return createPostgresRepo(await getDb());
    }
    return createMemoryRepo(store);
}
