import { Router } from 'express';
import * as controller from '../controllers/dashboardController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.get('/', asyncHandler(controller.summary));
export default router;
