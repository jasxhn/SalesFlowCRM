import { Router } from 'express';
import * as controller from '../controllers/exportController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
const router = Router();
router.get('/customers', asyncHandler(controller.customers));
router.get('/leads', asyncHandler(controller.leads));
router.get('/sales', asyncHandler(controller.sales));
export default router;
