const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Tag = require('../models/Tag');
const Post = require('../models/Post');
const { slugify } = require('../utils/slugify');
const { generateExcerpt } = require('../utils/excerpt');

const TAGS = ['javascript', 'react', 'nodejs', 'express', 'mongodb', 'css', 'security', 'devops'];

const SAMPLE_AUTHORS = [
  {
    name: 'Aarav Mehta',
    email: 'aarav@hashnode.dev',
    password: 'Password123!',
    bio: 'Full-stack JavaScript engineer writing about Node.js APIs, MongoDB schema design, and clean React architecture.',
    avatarUrl: '',
  },
  {
    name: 'Priya Nair',
    email: 'priya@hashnode.dev',
    password: 'Password123!',
    bio: 'Frontend architect focused on accessible UI systems, web performance, and modern CSS layouts.',
    avatarUrl: '',
  },
];

const SAMPLE_POSTS = [
  {
    authorIndex: 0,
    title: 'Building a Secure REST API with Express, Mongoose, and JWT',
    status: 'published',
    tags: ['nodejs', 'express', 'security', 'mongodb'],
    coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
    daysAgo: 1,
    content: `Shipping a backend API that merely *works* is easy. Shipping one that stays maintainable and safe when real users touch it takes deliberate boundaries between routes, controllers, middleware, and models.

## 1. Never Expose Password Hashes

Use \`select: false\` on your Mongoose password field so queries omit it by default, and hash passwords with \`bcryptjs\` inside a \`pre('save')\` hook:

\`\`\`javascript
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});
\`\`\`

## 2. Verify Ownership on the Server

Hiding an **Edit** button in React is a UX courtesy, not a security control. Every \`PUT\` and \`DELETE\` endpoint must compare the verified JWT user ID against the resource owner:

\`\`\`javascript
if (!post.author.equals(req.user._id)) {
  return next(new AppError('Forbidden: you can only edit your own posts.', 403));
}
\`\`\`

## 3. Centralized Error Middleware

Instead of repeating \`try/catch\` error formatting in every controller, route unexpected errors through one middleware that translates Mongoose \`CastError\`, \`ValidationError\`, and duplicate key codes (\`11000\`) into clean JSON responses.

> Security is rarely one giant library. It is dozens of small defaults that fail closed instead of open.

## Checklist Before Deploying

1. Set a strong random \`JWT_SECRET\` outside version control.
2. Restrict CORS origins to your deployed frontend domain.
3. Add \`helmet()\` security headers and auth rate limiting.
4. Keep draft content strictly filtered out of public endpoints.`,
  },
  {
    authorIndex: 1,
    title: 'Practical React Patterns: Context API Without Unnecessary Re-renders',
    status: 'published',
    tags: ['react', 'javascript'],
    coverImage: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
    daysAgo: 3,
    content: `You do not need Redux for every React app. For focused global state like authentication, the **React Context API** paired with local component state keeps your architecture crystal clear.

## Separate Global State from Page State

- **Global Context:** current user, JWT token, and auth status (\`loading\`, \`authenticated\`, \`guest\`).
- **Local State:** search inputs, fetched article lists, modal visibility, and form drafts.

## Memoize the Context Value

Always wrap your provider value in \`useMemo\` and handlers in \`useCallback\` so unrelated parent renders do not churn every consumer:

\`\`\`javascript
const value = useMemo(
  () => ({
    user,
    token,
    status,
    isAuthenticated: status === 'authenticated',
    login,
    register,
    logout,
  }),
  [user, token, status, login, register, logout]
);
\`\`\`

## Guard Protected Routes Gracefully

Wait until token verification against \`/api/auth/me\` finishes before redirecting to \`/login\`, otherwise logged-in users see a jarring flash on every refresh.`,
  },
  {
    authorIndex: 0,
    title: 'MongoDB Indexing Strategies for Developer Publishing Feeds',
    status: 'published',
    tags: ['mongodb', 'nodejs', 'devops'],
    coverImage: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
    daysAgo: 6,
    content: `As your article collection grows, unindexed feed queries turn simple reads into full collection scans. A few targeted compound indexes keep response times predictable.

## Model Your Access Patterns First

Our public feed almost always executes one query shape:

\`\`\`javascript
Post.find({ status: 'published' })
  .sort({ publishedAt: -1, createdAt: -1 })
  .limit(12);
\`\`\`

Matching that with a compound index lets MongoDB satisfy both the equality filter and sort directly from the index:

\`\`\`javascript
postSchema.index({ status: 1, publishedAt: -1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ tags: 1, status: 1 });
\`\`\`

## Verify with \`explain()\`

In MongoDB Compass or \`mongosh\`, confirm your query uses \`IXSCAN\` instead of \`COLLSCAN\` before moving on.`,
  },
  {
    authorIndex: 1,
    title: 'Designing Comfortable Editorial Typography with Modern CSS',
    status: 'published',
    tags: ['css', 'react'],
    coverImage: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
    daysAgo: 9,
    content: `Technical articles are read carefully, not skimmed in two seconds. Good typography makes complex ideas feel effortless to follow.

## Stick to a Comfortable Measure

Keep article body copy between **65 and 72 characters per line** (\`max-width: 720px\`). Wide edge-to-edge paragraphs exhaust the eye quickly on laptop and desktop displays.

## Use CSS Custom Properties

Define colors, spacing, radii, and elevation once at \`:root\`:

\`\`\`css
:root {
  --color-bg: #fafbfd;
  --color-surface: #ffffff;
  --color-text: #0f172a;
  --color-accent: #2563eb;
  --radius-md: 10px;
}
\`\`\`

## Give Code Blocks Breathing Room

Code needs high contrast, generous padding, subtle borders, and \`overflow-x: auto\` so long lines scroll cleanly instead of breaking mobile layouts.`,
  },
  {
    authorIndex: 0,
    title: 'Upcoming Notes: Profiling Node.js Event Loop Latency (Draft)',
    status: 'draft',
    tags: ['nodejs', 'devops'],
    coverImage: '',
    daysAgo: 0,
    content: `This is an unpublished draft exploring \`perf_hooks.monitorEventLoopDelay()\` for spotting blocking synchronous work inside Express handlers.`,
  },
];

const seed = async () => {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required to run the seed script.');
    process.exit(1);
  }

  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  const tagDocs = new Map();
  for (const name of TAGS) {
    const slug = slugify(name);
    let tag = await Tag.findOne({ slug });
    if (!tag) {
      tag = await Tag.create({ name: name.toLowerCase(), slug });
    }
    tagDocs.set(slug, tag);
  }

  const authorDocs = [];
  for (const sample of SAMPLE_AUTHORS) {
    let user = await User.findOne({ email: sample.email });
    if (!user) {
      user = await User.create(sample);
      console.log(`Created demo author: ${sample.email}`);
    }
    authorDocs.push(user);
  }

  let createdCount = 0;
  for (const item of SAMPLE_POSTS) {
    const slug = slugify(item.title);
    const exists = await Post.exists({ slug });
    if (exists) {
      continue;
    }

    const publishedAt =
      item.status === 'published'
        ? new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000)
        : null;

    await Post.create({
      title: item.title,
      slug,
      content: item.content,
      excerpt: generateExcerpt(item.content, '', 250),
      coverImage: item.coverImage,
      status: item.status,
      author: authorDocs[item.authorIndex]._id,
      tags: item.tags.map((t) => tagDocs.get(t)._id).filter(Boolean),
      publishedAt,
    });
    createdCount += 1;
  }

  console.log(`Seed complete. Created ${createdCount} post(s), ensured ${TAGS.length} tags.`);
  console.log('Demo credentials (if newly created):');
  console.log('  aarav@hashnode.dev / Password123!');
  console.log('  priya@hashnode.dev / Password123!');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
