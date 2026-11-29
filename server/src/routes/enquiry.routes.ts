import { Router } from 'express';
import { createEnquiry, getMyEnquiries, trackEnquiryByRef } from '../controllers/enquiry.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validation.js';
import { enquiryCreateSchema } from '../validators/enquiry.validator.js';
import { trackEnquiryRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Submit enquiry (supports both logged in and guest users)
router.post('/', optionalAuth, validateRequest(enquiryCreateSchema), createEnquiry);

// Track enquiry publicly by reference ID (strictly rate-limited)
router.get('/track/:referenceId', trackEnquiryRateLimiter, trackEnquiryByRef);

// Logged-in customer's enquiries
router.get('/mine', authenticate, getMyEnquiries);

export default router;
