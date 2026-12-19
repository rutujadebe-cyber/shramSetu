const router = require('express').Router();
const ctrl = require('../controllers/adminController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const s = require('../validators/schemas');
const { ROLES } = require('../config/constants');

router.use(protect, authorize(ROLES.ADMIN));
router.get('/stats', ctrl.stats);
router.get('/users', ctrl.listUsers);
router.get('/disputes', ctrl.disputes);
router.patch('/users/:id/block', validate(s.idParam, 'params'), ctrl.toggleBlock);

module.exports = router;
