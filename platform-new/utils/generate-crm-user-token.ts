import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET!;

async function generateCrmToken() {
  const payload = {
    userId: '019f45c1-ecf8-74de-8ccf-b498acd9ab20',
    email: 'vairagi.rana@intellisolar.in',
    role: 'admin',
    permissions: ['*']
  };

  const sessionId = uuidv4();

  const accessToken = jwt.sign(
    {
      ...payload,
      sessionId,
    },
    ACCESS_TOKEN_SECRET
  );

//   await redis.set(
//     `session:${payload.userId}:${sessionId}`,
//     JSON.stringify({
//       ...payload,
//       sessionId,
//       createdAt: new Date().toISOString(),
//     })
//   );

//   console.log('SESSION ID:');
//   console.log(sessionId);

//   console.log('\nACCESS TOKEN:');
//   console.log(accessToken);
}

// Only export the function, do not execute it at the top level
export { generateCrmToken };