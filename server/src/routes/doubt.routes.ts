import { Router } from 'express';
import { 
    getAllDoubtsController, 
    createDoubtController, 
    addReplyController, 
    resolveDoubtController 
} from '../controllers/doubt.controller'; 


const router = Router();

router.get('/', getAllDoubtsController);
router.post('/', createDoubtController);
router.post('/:id/reply', addReplyController);
router.patch('/:id/resolve', resolveDoubtController);

export default router;
