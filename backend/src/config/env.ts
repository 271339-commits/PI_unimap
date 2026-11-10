import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT || 3333),
  DATABASE_URL:
    process.env.DATABASE_URL ||
    'postgresql://unifio:unifio_secret_2026@localhost:5432/unifio_occupancy?schema=public',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  JWT_SECRET: process.env.JWT_SECRET || 'unifio_occupancy_jwt_super_secret_key_2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '12h',
  TZ: process.env.TZ || 'America/Sao_Paulo',
} as const;

