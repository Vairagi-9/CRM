const passwordStrengthValidators = [
  (value: string) => { if (!/[A-Z]/.test(value)) throw new Error('Password must contain at least one uppercase letter'); return true; },
  (value: string) => { if (!/[a-z]/.test(value)) throw new Error('Password must contain at least one lowercase letter'); return true; },
  (value: string) => { if (!/\d/.test(value)) throw new Error('Password must contain at least one number'); return true; },
  (value: string) => { if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) throw new Error('Password must contain at least one special character'); return true; },
];

const resetPasswordEntity = (ExpressValidator: any) => {
  const validations: any[] = [];
  ExpressValidator.stringValidator([
    { name: 'token', param: true, mandatory: true, minLength: 32, maxLength: 64, message: 'Invalid token format' },
  ], validations);
  ExpressValidator.stringValidator([
    { name: 'newPassword', mandatory: true, minLength: 8, message: 'Password must be at least 8 characters long', isHTML: true, customValidators: passwordStrengthValidators },
    { name: 'confirmPassword', mandatory: true, minLength: 8, message: 'Passwords do not match', isHTML: true, customValidators: [
      (value: string, { req }: any) => {
        if (value !== req.body.newPassword) throw new Error('Passwords do not match');
        return true;
      },
    ] },
  ], validations);
  return validations;
};

export default resetPasswordEntity;
