import express from 'express';
import cors from 'cors';
import { errorHandler } from './middlewares/error.middleware';
import { apiRouter } from './routes';

export const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json());

app.use('/api/v1', apiRouter);

app.use(errorHandler);

