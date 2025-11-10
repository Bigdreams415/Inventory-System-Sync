import { Request, Response, NextFunction } from 'express';

// Simple API key authentication for now
// In production, you might want JWT tokens
export const authenticateApiKey = (req: Request, res: Response, next: NextFunction) => {
  const apiKey = req.headers['x-api-key'] || req.query.api_key;
  
  if (!apiKey) {
    return res.status(401).json({
      success: false,
      error: 'API key required',
      message: 'Please provide a valid API key in x-api-key header or api_key query parameter'
    });
  }

  // Check if API key matches (you can make this more secure later)
  if (apiKey !== process.env.SYNC_API_KEY) {
    return res.status(403).json({
      success: false,
      error: 'Invalid API key',
      message: 'The provided API key is not valid'
    });
  }

  next();
};

// Optional: More advanced authentication for owner dashboard
export const authenticateOwner = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      message: 'Please provide a valid authentication token'
    });
  }

  // TODO: Implement JWT verification for owner access
  // For now, we'll use the same API key
  if (token !== process.env.SYNC_API_KEY) {
    return res.status(403).json({
      success: false,
      error: 'Invalid authentication token',
      message: 'The provided token is not valid'
    });
  }

  next();
};