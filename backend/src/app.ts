import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/authRoutes';
import adminRoutes from './routes/adminRoutes';
import paymentRoutes from './routes/paymentRoutes';
import emailRoutes from './routes/emailRoutes';

const app = express();

// CORS Configuration - Allow frontend domain
const corsOptions = {
  origin: process.env.FRONTEND_URL || '*', // Allow frontend URL or all in dev
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// Rate limiters
const globalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
const authLimiter   = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const emailLimiter  = rateLimit({ windowMs: 60 * 60 * 1000, max: 5 });

// Request counter for performance metrics
export let requestCount = 0;
app.use((_req, _res, next) => { requestCount++; next(); });

// Middleware
app.use(express.json());
app.use(cors(corsOptions));
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'"],
      connectSrc: [
        "'self'",
        "https://*.supabase.co",
        "https://api.paypal.com",
        "https://api-m.sandbox.paypal.com",
        "https://api.resend.com",
      ],
      imgSrc:     ["'self'", "data:", "https:"],
      styleSrc:   ["'self'", "'unsafe-inline'"],
      frameSrc:   ["'none'"],
    },
  },
}));
app.use(morgan('dev'));

// Apply rate limiters
app.use(globalLimiter);
app.use('/auth', authLimiter);
app.use('/api/email', emailLimiter);

// Routes
app.use('/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/email', emailRoutes);

app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;
