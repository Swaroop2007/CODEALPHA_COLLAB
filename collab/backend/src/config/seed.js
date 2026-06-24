const pool = require('./db');
const bcrypt = require('bcryptjs');

const seed = async () => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const password = await bcrypt.hash('password123', 10);

    // Users
    const users = await client.query(`
      INSERT INTO users (name, email, password_hash, avatar, role) VALUES
        ('Alex Lee', 'alex@company.com', $1, 'AL', 'admin'),
        ('Priya Nair', 'priya@company.com', $1, 'PN', 'member'),
        ('Marcus Chen', 'marcus@company.com', $1, 'MC', 'member'),
        ('Sofia Ruiz', 'sofia@company.com', $1, 'SR', 'member')
      ON CONFLICT (email) DO NOTHING
      RETURNING id, name, email
    `, [password]);

    if (!users.rows.length) {
      console.log('ℹ️  Seed data already exists. Skipping.');
      await client.query('ROLLBACK');
      return;
    }

    const [alex, priya, marcus, sofia] = users.rows;

    // Projects
    const p1 = await client.query(`
      INSERT INTO projects (name, description, color, owner_id)
      VALUES ('Website Redesign', 'Full redesign of the company website with new brand', '#533AB7', $1)
      RETURNING id
    `, [alex.id]);

    const p2 = await client.query(`
      INSERT INTO projects (name, description, color, owner_id)
      VALUES ('Mobile App v2', 'Second version of the iOS/Android app with new features', '#1D9E75', $1)
      RETURNING id
    `, [alex.id]);

    const p3 = await client.query(`
      INSERT INTO projects (name, description, color, owner_id)
      VALUES ('API Integration', 'Integrate third-party payment and analytics APIs', '#185FA5', $1)
      RETURNING id
    `, [alex.id]);

    const pid1 = p1.rows[0].id;
    const pid2 = p2.rows[0].id;
    const pid3 = p3.rows[0].id;

    // Project members
    await client.query(`
      INSERT INTO project_members (project_id, user_id, role) VALUES
        ($1, $2, 'owner'), ($1, $3, 'member'), ($1, $4, 'member'),
        ($5, $2, 'owner'), ($5, $6, 'member'), ($5, $3, 'member'),
        ($7, $2, 'owner'), ($7, $4, 'member')
    `, [pid1, alex.id, priya.id, marcus.id, pid2, sofia.id, pid3]);

    // Tasks
    const tasks = [
      { pid: pid1, title: 'Redesign homepage hero', desc: 'Update hero section with new imagery and copy', status: 'todo', priority: 'high', assignee: priya.id, tags: ['design'], due: '2026-06-25' },
      { pid: pid1, title: 'Build navigation component', desc: 'Responsive nav with mobile hamburger menu', status: 'in-progress', priority: 'medium', assignee: marcus.id, tags: ['feature'], due: '2026-06-22' },
      { pid: pid1, title: 'SEO audit and fixes', desc: 'Run full SEO audit and implement fixes', status: 'review', priority: 'low', assignee: alex.id, tags: ['feature'], due: '2026-06-30' },
      { pid: pid1, title: 'Fix form validation bug', desc: "Contact form doesn't validate email properly", status: 'done', priority: 'high', assignee: priya.id, tags: ['bug'], due: '2026-06-18' },
      { pid: pid2, title: 'Design onboarding flow', desc: '5-step user onboarding flow for new users', status: 'todo', priority: 'high', assignee: sofia.id, tags: ['design'], due: '2026-06-28' },
      { pid: pid2, title: 'Implement push notifications', desc: 'iOS and Android push notification system', status: 'in-progress', priority: 'medium', assignee: alex.id, tags: ['feature'], due: '2026-07-05' },
      { pid: pid2, title: 'Profile screen UI', desc: 'Revamp the user profile screen', status: 'todo', priority: 'low', assignee: priya.id, tags: ['design'], due: '2026-07-10' },
      { pid: pid3, title: 'Stripe payment integration', desc: 'Full Stripe checkout flow with webhooks', status: 'in-progress', priority: 'high', assignee: marcus.id, tags: ['feature'], due: '2026-06-23' },
      { pid: pid3, title: 'Analytics dashboard', desc: 'Real-time analytics dashboard with charts', status: 'todo', priority: 'medium', assignee: alex.id, tags: ['feature'], due: '2026-07-15' },
    ];

    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      const res = await client.query(`
        INSERT INTO tasks (project_id, title, description, status, priority, assignee_id, created_by, due_date, position)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id
      `, [t.pid, t.title, t.desc, t.status, t.priority, t.assignee, alex.id, t.due, i]);

      const tid = res.rows[0].id;
      for (const tag of t.tags) {
        await client.query('INSERT INTO task_tags (task_id, tag) VALUES ($1, $2)', [tid, tag]);
      }
    }

    await client.query('COMMIT');
    console.log('✅ Seed complete');
    console.log('   Login: alex@company.com / password123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    pool.end();
  }
};

seed();
