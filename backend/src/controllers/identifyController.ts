import { Request, Response } from 'express';
import { identifyContact } from '../services/identityService';
import { IdentifyRequest } from '../types';

export async function identify(req: Request, res: Response): Promise<void> {
  try {
    const { email, phoneNumber } = req.body as IdentifyRequest;

    // Validate — at least one must be provided
    if (!email && !phoneNumber) {
      res.status(400).json({
        error: 'Bad Request',
        message: 'At least one of email or phoneNumber must be provided',
      });
      return;
    }

    const result = await identifyContact({
      email: email ?? null,
      phoneNumber: phoneNumber ? String(phoneNumber) : null,
    });

    res.status(200).json({ contact: result });
  } catch (error) {
    console.error('Error in /identify:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Something went wrong while processing the request',
    });
  }
}
