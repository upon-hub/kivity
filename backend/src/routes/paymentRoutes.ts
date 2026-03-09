import { Router } from 'express';
import { createPaypalOrder, capturePaypalOrder } from '../controllers/paymentController';

const router = Router();

router.post('/create-paypal-order', createPaypalOrder);
router.post('/capture-paypal-payment', capturePaypalOrder);

export default router;
