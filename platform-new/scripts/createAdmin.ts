import dotenv from 'dotenv';
import { Database } from "../config/db";
import { hashPassword } from '../utils/password';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

async function createAdmin() {
  try {
    console.log("🚀 Initializing database...");
    await Database.init();

    const email = 'roshan.sharma@intellisolar.in';
    const password = 'Roshan@2026';

    console.log('🔍 Checking admin role...');

    // Get admin role
    const roleResult = await Database.query(
      `SELECT id FROM roles WHERE name = $1`,
      ['admin']
    );

    if (roleResult.rows.length === 0) {
      console.error('❌ admin role not found');
      process.exit(1);
    }

    const roleId = roleResult.rows[0].id;

    // Check if user already exists
    const existingUser = await Database.query(
      `SELECT id FROM users WHERE email = $1`,
      [email]
    );

    if (existingUser.rows.length > 0) {
      console.log('⚠️ User already exists with this email');
      process.exit(0);
    }

    console.log('🔐 Hashing password...');
    const hashedPassword = await hashPassword(password);

    const firstName = 'Roshan';
    const lastName = 'Sharma';
    const fullName = `${firstName} ${lastName}`;

    console.log('👤 Creating admin user...');

    await Database.query(
      `INSERT INTO users (
        id,
        first_name,
        last_name,
        full_name,
        email,
        password,
        role_id,
        is_active,
        created_at,
        updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
      [
        uuidv4(),
        firstName,
        lastName,
        fullName,
        email,
        hashedPassword,
        roleId,
        true
      ]
    );

    console.log('\n✅ Admin created successfully!');
    console.log('----------------------------------------');
    console.log('Email: krushna@intellisolar.in');
    console.log('Password: Krushna@2026');
    console.log('Role: admin');
    console.log('----------------------------------------');

  } catch (error) {
    console.error('❌ Error creating admin:', error);
  } finally {
    process.exit(0);
  }
}

createAdmin();