import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { connectDB } from './config/db';
import { authRouter } from './modules/auth/auth.routes';
import { orgRouter } from './modules/orgs/org.routes';
import { projectRouter } from './modules/projects/project.routes';
import { errorHandler } from './middlewares/error.middleware';
import { issueRouter } from './modules/issues/issue.routes';

const app = express();
app.set('trust proxy', 1);



app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRouter);
app.use('/api/orgs', orgRouter);
app.use('/api/orgs/:orgId/projects', projectRouter);
app.use('/api/orgs/:orgId/projects/:projectId/issues', issueRouter);


app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'SprintFlow API is running' });
});

app.use('/api/auth', authRouter);
app.use('/api/orgs', orgRouter);
app.use('/api/orgs/:orgId/projects', projectRouter);

app.use(errorHandler);

async function startServer() {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`Server running on http://localhost:${env.PORT}`);
  });
}

startServer();