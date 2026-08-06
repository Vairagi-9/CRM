import dotenv from 'dotenv';
import { Database } from "../config/db";
import { hashPassword } from '../utils/password';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

async function createSuperAdmin() {
  try {
    console.log("🚀 Initializing database...");
    await Database.init();

    const email = 'tech.intellisolar@gmail.com';
    const password = 'Intellisolar@2026';

    console.log('🔍 Checking super_admin role...');

    // Get super_admin role
    const roleResult = await Database.query(
      `SELECT id FROM roles WHERE name = $1`,
      ['super_admin']
    );

    if (roleResult.rows.length === 0) {
      console.error('❌ super_admin role not found');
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

    const firstName = 'Tech';
    const lastName = 'Intellisolar';
    const fullName = `${firstName} ${lastName}`;

    console.log('👤 Creating super admin user...');

    await Database.query(
      `INSERT INTO users (
        id,
        first_name,
        last_name,
        full_name,
        email,
        password,
        role_id,
        permissions,
        is_active,
        created_at,
        updated_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
      [
        uuidv4(),
        firstName,
        lastName,
        fullName,
        email,
        hashedPassword,
        roleId,
        ['*'],
        true
      ]
    );

    console.log('\n✅ Super Admin created successfully!');
    console.log('----------------------------------------');
    console.log('Email: devkoyani521@gmail.com');
    console.log('Password: Dev@2026');
    console.log('Role: super_admin');
    console.log('----------------------------------------');

  } catch (error) {
    console.error('❌ Error creating super admin:', error);
  } finally {
    process.exit(0);
  }
}

createSuperAdmin();