import { Request, Response, NextFunction } from 'express';

export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  const secret = process.env.ADMIN_SECRET;

  if (!secret) {
    res.status(500).json({ error: 'ADMIN_SECRET is not configured' });
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Missing Authorization header' });
    return;
  }

  const provided = authHeader.startsWith('Bearer ')
    ? authHeader.slice('Bearer '.length).trim()
    : authHeader.trim();

  if (provided !== secret) {
    res.status(403).json({ error: 'Invalid admin secret' });
    return;
  }

  next();
};
