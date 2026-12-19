const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const s = require('../validators/schemas');
const { ROLES } = require('../config/constants');

const id = validate(s.idParam, 'params');
const worker = authorize(ROLES.WORKER);
const employer = authorize(ROLES.EMPLOYER);

router.use(protect);
router.get('/mine', worker, ctrl.myApplications);
router.patch('/:id/status', employer, id, validate(s.decide), ctrl.decide);
router.patch('/:id/withdraw', worker, id, ctrl.withdraw);
router.patch('/:id/complete', employer, id, ctrl.complete);
router.patch('/:id/payment', worker, id, validate(s.payment), ctrl.confirmPayment);
router.post('/:id/rate', authorize(ROLES.WORKER, ROLES.EMPLOYER), id, validate(s.rate), ctrl.rate);

module.exports = router;
