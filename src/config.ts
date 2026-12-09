// Edit this file to update links and contact details. Empty values are hidden.
// Optional hero photo/illustration: put a file named hero.jpg in /public and it replaces the drawn illustration.
export const HERO_IMAGE = '/hero.jpg'
export const LINKS = { linkedin: '', github: '', email: 'devopscloudbootcamp8@gmail.com', whatsapp: '' }
export const NAV = [
  ['Curriculum', '#curriculum'], ['Free Demo', '#demo-preview'], ['Project', '#project'], ['Benefits', '#benefits'],
  ['Instructor', '#instructor'], ['Pricing', '#pricing'], ['FAQ', '#faq'],
] as const

// ---- Free demo class (public, non-secret configuration only) --------------------------------
// Values come from Vite env vars (see .env.example). Never put secrets in VITE_ variables:
// everything here ships to the browser. The FULL demo video URL is NOT here on purpose; it is
// stored server-side (Apps Script property DEMO_VIDEO_URL) and returned only to verified students.
const env = import.meta.env
export const DEMO = {
  apiUrl: String(env.VITE_DEMO_API_URL ?? '').trim(),               // Apps Script web app URL (ends in /exec)
  previewVideoUrl: String(env.VITE_PREVIEW_VIDEO_URL ?? '').trim(), // public 2-3 minute preview (mp4/webm, YouTube or Vimeo)
  previewPosterUrl: String(env.VITE_PREVIEW_POSTER_URL ?? '').trim(), // optional thumbnail image
  syllabusUrl: '/Bootcamp_Syllabus_Academic_Edition.pdf',
  devopsSyllabusUrl: '/Bootcamp_Syllabus_Academic_Edition.pdf',
  
}

export type DemoChapter = { key: 'docker' | 'jenkins' | 'kubernetes' | 'aws'; title: string; desc: string; start?: number }
// Add `start: <seconds>` to a chapter once you know its timestamp in the full demo video.
export const DEMO_CHAPTERS: DemoChapter[] = [
  { key: 'docker', title: 'Docker containerization', desc: 'Package an application into a container image and run it.' },
  { key: 'jenkins', title: 'Jenkins CI/CD pipeline', desc: 'Automate build, test and deploy steps with a pipeline.' },
  { key: 'kubernetes', title: 'Kubernetes deployment', desc: 'Walk through deploying the containerized app on a cluster.' },
  { key: 'aws', title: 'AWS EC2 / ECR overview', desc: 'See how images and servers fit together for cloud deployment.' },
]

// ---- Text printed on the certificate ---------------------------------------------------------
export const COURSE = {
  name: 'DevOps & Cloud Engineering – Practical Bootcamp',
  duration: '30-day, live online',
  topics: 'Linux, Git & GitHub, Docker, Jenkins, GitHub Actions, Kubernetes, AWS, Terraform and Ansible',
  trainer: 'Bharath Kumar P.',
  trainerTitle: 'DevOps | Cloud | Backend Trainer',
}
