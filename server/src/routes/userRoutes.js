const router = require('express').Router();
const ctrl = require('../controllers/userController');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const s = require('../validators/schemas');

router.patch('/me', protect, validate(s.updateProfile), ctrl.updateMe);
router.get('/workers', protect, validate(s.listQuery, 'query'), ctrl.listWorkers);
router.get('/workers/:id', protect, validate(s.idParam, 'params'), ctrl.getWorker);

module.exports = router;
