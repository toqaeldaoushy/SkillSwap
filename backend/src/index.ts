import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import tasksRoutes from './routes/tasks';
import swapsRoutes from './routes/swaps';
import creditsRoutes from './routes/credits';
import reviewsRoutes from './routes/reviews';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/swaps', swapsRoutes);
app.use('/api/credits', creditsRoutes);
app.use('/api/reviews', reviewsRoutes);

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`SkillSwap backend listening on port ${PORT}`);
});
