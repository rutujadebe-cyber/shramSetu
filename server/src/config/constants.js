// Shared enums. Keeping them in one place means the models, validators
// and frontend dropdowns never drift apart.
const ROLES = Object.freeze({ WORKER: 'worker', EMPLOYER: 'employer', ADMIN: 'admin' });

const SKILLS = Object.freeze([
  'mason', 'carpenter', 'plumber', 'electrician', 'painter',
  'helper', 'welder', 'cleaner', 'driver', 'gardener',
]);

const JOB_STATUS = Object.freeze({ OPEN: 'open', FILLED: 'filled', CLOSED: 'closed' });

const APPLICATION_STATUS = Object.freeze({
  APPLIED: 'applied',
  SELECTED: 'selected',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
  COMPLETED: 'completed',
});

const PAYMENT_STATUS = Object.freeze({ PENDING: 'pending', PAID: 'paid', DISPUTED: 'disputed' });

module.exports = { ROLES, SKILLS, JOB_STATUS, APPLICATION_STATUS, PAYMENT_STATUS };
