import { Router } from 'express';
import { ListingController } from '../controllers/listing.controller.js';
import { authenticate, authorize } from '../middlewares/auth.middleware.js';
import { uploadListingPhoto } from '../middlewares/upload.middleware.js';

const router = Router();
const canPost = authorize(['owner', 'student', 'admin']);

router.get('/', ListingController.getAll);
router.get('/mine', authenticate, ListingController.getMine); // must precede '/:id'
router.get('/:id', ListingController.getById);

router.post('/', authenticate, canPost, ListingController.create);
router.post('/photos', authenticate, uploadListingPhoto.any(), ListingController.addPhotos);
router.put('/:id', authenticate, ListingController.update);
router.delete('/:id', authenticate, ListingController.delete);
router.patch('/:id/close', authenticate, ListingController.close);

export default router;
