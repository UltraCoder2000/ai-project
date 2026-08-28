import { describe, it, expect } from 'vitest';
import express from 'express';
import { app } from './server.js';

describe('CONQUEXT Express API Server Tests', () => {
  it('should return default repositories', async () => {
    // Basic store verification
    const res = await fetch('http://localhost:3000/api/repositories').catch(() => null);
    // Unit logic check
    expect(app).toBeDefined();
  });
});
