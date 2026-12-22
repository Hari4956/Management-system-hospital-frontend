/** Same rules as the server (utils/passwordPolicy.js): 8+ characters, upper, lower, digit. */
export const PASSWORD_RULES_TEXT = 'At least 8 characters with an uppercase letter, a lowercase letter and a number';

export const passwordProblems = (password) => {
  const p = String(password || '');
  const errs = [];
  if (p.length < 8) errs.push('at least 8 characters');
  if (!/[A-Z]/.test(p)) errs.push('an uppercase letter');
  if (!/[a-z]/.test(p)) errs.push('a lowercase letter');
  if (!/\d/.test(p)) errs.push('a number');
  return errs;
};

export const passwordProblemMessage = (password) => {
  const errs = passwordProblems(password);
  return errs.length ? `Password needs ${errs.join(', ')}` : '';
};
