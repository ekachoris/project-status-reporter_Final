import { DataSource } from 'typeorm';
import path from 'path';
import { Project } from './entities/Project';
import { Report } from './entities/Report';
import { Settings } from './entities/Settings';

const dbPath = path.join(process.cwd(), 'database.sqlite');

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: dbPath,
  synchronize: true,
  logging: false,
  entities: [Project, Report, Settings],
});

let isInitialized = false;

export async function initializeDatabase() {
  if (isInitialized) return;

  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  isInitialized = true;
}

export async function getDatabase() {
  await initializeDatabase();
  return AppDataSource;
}
