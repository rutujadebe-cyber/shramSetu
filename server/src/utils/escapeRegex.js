// User input goes into a RegExp for case-insensitive city search, so escape
// special characters to avoid broken patterns or ReDoS.
module.exports = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
