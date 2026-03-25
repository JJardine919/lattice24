import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import winston from 'winston';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Logger
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Root
app.get('/', (req, res) => {
  res.json({
    name: 'Lattice24 Coordination API',
    version: '0.1.0',
    agents: ['showcase', 'sales', 'deployment', 'carbon', 'support', 'analytics']
  });
});

app.listen(PORT, () => {
  logger.info(`Coordination API listening on port ${PORT}`);
});
