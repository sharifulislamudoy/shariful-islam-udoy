const has = (text, words) => words.some((word) => text.includes(word));

export function answerProjectQuestion(
  question,
  projects,
  previousProjectId = null
) {
  const text = String(question || '').toLowerCase().trim();

  const medixo = projects.find((project) => project.id === 'medixo');
  const mighty = projects.find(
    (project) => project.id === 'mighty-strikers'
  );

  const named = [
    has(text, ['medixo', 'মেডিক্সো']) ? medixo : null,
    has(text, ['mighty', 'strikers', 'মাইটি', 'স্ট্রাইকার্স'])
      ? mighty
      : null,
  ].filter(Boolean);

  const both = has(text, [
    'both',
    'দুটো',
    'দুইটা',
    'দুইটি',
    'সব প্রজেক্ট',
    'all projects',
    'projects',
    'প্রজেক্টগুলো',
  ]);

  const previous = projects.find(
    (project) => project.id === previousProjectId
  );

  const projectsToShow = named.length
    ? named
    : both
      ? projects
      : previous
        ? [previous]
        : [];

  const selectedProjectId =
    named.length === 1
      ? named[0].id
      : named.length > 1 || both
        ? null
        : previousProjectId;

  const wantsImages = has(text, [
    'image',
    'images',
    'screenshot',
    'photo',
    'picture',
    'ছবি',
    'ইমেজ',
    'ফটো',
  ]);

  const wantsFeatures = has(text, [
    'feature',
    'ফিচার',
    'কি কি আছে',
    'কী কী আছে',
    'functionality',
    'সুবিধা',
  ]);

  const wantsTech = has(text, [
    'stack',
    'technology',
    'technologies',
    'tech ',
    'টেকনোলজি',
    'কোন টেক',
  ]);

  const wantsGithub = has(text, [
    'github',
    'repo',
    'repository',
    'source code',
    'গিটহাব',
    'রিপো',
  ]);

  const wantsLive = has(text, [
    'live',
    'website',
    'demo',
    'site link',
    'ওয়েবসাইট',
    'লাইভ',
  ]);

  const wantsLink = has(text, ['link', 'url', 'লিংক']);
  const wantsSkills = has(text, ['skill', 'দক্ষতা', 'স্কিল']);
  const wantsFullDetails = has(text, [
    'full detail',
    'all detail',
    'বিস্তারিত',
    'সব তথ্য',
  ]);

  if (wantsSkills && !named.length && !both) {
    return {
      reply:
        'Shariful works with React, Next.js, TypeScript, Tailwind CSS, Node.js, Express.js, NestJS, MongoDB, PostgreSQL and Prisma. Medixo and Mighty Strikers are two featured projects.',
      cards: [],
      selectedProjectId: null,
    };
  }

  if (projectsToShow.length) {
    let reply;

    if (wantsFullDetails) {
      reply = projectsToShow
        .map(
          (project) =>
            `${project.title}: ${project.detailedDescription}\n\n` +
            `Features:\n${project.features
              .map((feature) => `• ${feature}`)
              .join('\n')}\n\n` +
            `Technologies: ${project.technologies.join(', ')}\n` +
            `Live: ${project.liveUrl}\n` +
            `GitHub: ${project.githubUrl}`
        )
        .join('\n\n');
    } else if (wantsImages) {
      reply = projectsToShow
        .map(
          (project) =>
            `${project.title}: ${project.screenshots.length}টি screenshot নিচের card-এ আছে। ছবিতে চাপলে বড় করে দেখতে পারবে।`
        )
        .join('\n');
    } else if (wantsFeatures) {
      reply = projectsToShow
        .map(
          (project) =>
            `${project.title} features:\n${project.features
              .map((feature) => `• ${feature}`)
              .join('\n')}`
        )
        .join('\n\n');
    } else if (wantsTech) {
      reply = projectsToShow
        .map(
          (project) =>
            `${project.title}: ${project.technologies.join(', ')}`
        )
        .join('\n');
    } else if (wantsGithub || wantsLive || wantsLink) {
      reply = projectsToShow
        .map((project) => {
          if (wantsGithub && !wantsLive) {
            return `${project.title} GitHub: ${project.githubUrl}`;
          }

          if (wantsLive && !wantsGithub) {
            return `${project.title} live: ${project.liveUrl}`;
          }

          return (
            `${project.title}\n` +
            `Live: ${project.liveUrl}\n` +
            `GitHub: ${project.githubUrl}`
          );
        })
        .join('\n\n');
    } else {
      reply = projectsToShow
        .map(
          (project) =>
            `${project.title}: ${project.description}\n` +
            project.highlights.join(' • ')
        )
        .join('\n\n');
    }

    return {
      reply,
      cards: projectsToShow,
      selectedProjectId,
    };
  }

  if (
    has(text, [
      'hello',
      'hi',
      'hey',
      'হ্যালো',
      'হাই',
      'assalam',
      'সালাম',
    ])
  ) {
    return {
      reply:
        'Hi! Medixo বা Mighty Strikers-এর feature, image, live link বা GitHub link জানতে পারো।',
      cards: [],
      selectedProjectId: null,
    };
  }

  return {
    reply:
      'আমি এখন শুধু Medixo ও Mighty Strikers-এর project details, features, images, tech stack এবং links সম্পর্কে উত্তর দিতে পারি। কোন project-এর তথ্য চাও?',
    cards: [],
    selectedProjectId: null,
  };
}