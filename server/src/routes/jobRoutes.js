const router = require('express').Router();
const jobs = require('../controllers/jobController');
const apps = require('../controllers/applicationController');
const validate = require('../middleware/validate');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const s = require('../validators/schemas');
const { ROLES } = require('../config/constants');

const id = validate(s.idParam, 'params');

router.get('/', validate(s.listQuery, 'query'), jobs.listJobs);
router.get('/mine', protect, authorize(ROLES.EMPLOYER), jobs.myJobs);
router.get('/:id', id, optionalAuth, jobs.getJob);
router.post('/', protect, authorize(ROLES.EMPLOYER), validate(s.createJob), jobs.createJob);
router.patch('/:id', protect, authorize(ROLES.EMPLOYER, ROLES.ADMIN), id, validate(s.updateJob), jobs.updateJob);
router.patch('/:id/close', protect, authorize(ROLES.EMPLOYER, ROLES.ADMIN), id, jobs.closeJob);

router.post('/:id/apply', protect, authorize(ROLES.WORKER), id, validate(s.apply), apps.apply);
router.get('/:id/applications', protect, authorize(ROLES.EMPLOYER, ROLES.ADMIN), id, apps.listForJob);

module.exports = router;
