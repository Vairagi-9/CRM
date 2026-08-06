import dotenv from 'dotenv';
import { Database } from '../config/db';
import { hashPassword } from '../utils/password';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

async function createInitialUsers() {
  try {
    // Initialize database connection
    await Database.init();
    const pool = Database.getPool();

    // First, ensure roles exist
    console.log('Creating roles...');
    
    const roles = [
      { id: uuidv4(), name: 'super_admin' },
      { id: uuidv4(), name: 'admin' },
      { id: uuidv4(), name: 'user' },
      { id: uuidv4(), name: 'client' }
    ];

    for (const role of roles) {
      await pool.query(
        `INSERT INTO roles (id, name, created_at) 
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (name) DO NOTHING`,
        [role.id, role.name]
      );
    }
    console.log('✅ Roles created successfully');

    // Get role IDs
    const roleResult = await pool.query('SELECT id, name FROM roles');
    const roleMap = roleResult.rows.reduce((acc: Record<string, string>, role: { id: string; name: string }) => {
      acc[role.name] = role.id;
      return acc;
    }, {} as Record<string, string>);

    // Create test users
    console.log('\nCreating test users...');

    const testUsers = [
      {
        firstName: 'Super',
        lastName: 'Admin',
        email: 'superadmin2@example.com',
        password: 'Admin@123',
        role: 'super_admin',
        isActive: true
      },
      {
        firstName: 'John',
        lastName: 'Admin',
        email: 'admin@example.com',
        password: 'Admin@123',
        role: 'admin',
        isActive: true
      },
      {
        firstName: 'Jane',
        lastName: 'User',
        email: 'user@example.com',
        password: 'User@123',
        role: 'user',
        isActive: true
      },
      {
        firstName: 'Bob',
        lastName: 'Client',
        email: 'client@example.com',
        password: 'Client@123',
        role: 'client',
        isActive: true
      }
    ];

    for (const user of testUsers) {
      // Check if user already exists
      const existing = await pool.query(
        'SELECT id FROM users WHERE email = $1',
        [user.email]
      );

      if (existing.rows.length === 0) {
        const hashedPassword = await hashPassword(user.password);
        const fullName = `${user.firstName} ${user.lastName}`;
        const userId = uuidv4();

        await pool.query(
          `INSERT INTO users (
            id, first_name, last_name, full_name, email, password, 
            role_id, is_active, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [
            userId,
            user.firstName,
            user.lastName,
            fullName,
            user.email,
            hashedPassword,
            roleMap[user.role],
            user.isActive
          ]
        );

        console.log(`  ✅ Created: ${user.email} (${user.role}) - Password: ${user.password}`);
      } else {
        console.log(`  ⏭️  Already exists: ${user.email}`);
      }
    }

    console.log('\n✅ All users created successfully!');
    console.log('\n📝 Test Credentials:');
    console.log('----------------------------------------');
    console.log('Super Admin: superadmin@example.com / Admin@123');
    console.log('Admin: admin@example.com / Admin@123');
    console.log('User: user@example.com / User@123');
    console.log('Client: client@example.com / Client@123');
    console.log('----------------------------------------');

  } catch (error) {
    console.error('❌ Error creating initial users:', error);
  } finally {
    process.exit(0);
  }
}

// Run the function
createInitialUsers();
