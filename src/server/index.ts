import express from 'express';
import cors from 'cors';
import { apiRouter } from './api.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api', apiRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'CONQUEXT Shared Context Engine', timestamp: new Date().toISOString() });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[CONQUEXT Engine] Server listening on http://localhost:${PORT}`);
  });
}

export default app;
