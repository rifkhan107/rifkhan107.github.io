// All portfolio content lives here. Edit this file to update the site.

const CAREER_START_YEAR = 2022; // matches the previous site's "3 years in 2025"

export const yearsOfExperience = new Date().getFullYear() - CAREER_START_YEAR;

export const profile = {
  name: "Mohamed Rifkhan",
  role: "DevOps Engineer",
  location: "Kinniya, Sri Lanka",
  timeZone: "Asia/Colombo",
  email: "rifkhan561@gmail.com",
  whatsapp: { label: "+94 76 773 0555", href: "https://wa.me/94767730555" },
  description:
    "Mohamed Rifkhan is a DevOps engineer from Kinniya, Sri Lanka, working with AWS, Azure, Terraform and Kubernetes.",
  // FormSubmit endpoint used by the contact form (unchanged from the previous site).
  formEndpoint: "https://formsubmit.co/0b0e3c3c19367b3e02760961f41190c0",
};

// The résumé at /resume/, printed to a PDF on every build (scripts/make-resume-pdf.mjs).
export const resume = {
  file: "mohamed-rifkhan-resume.pdf",
  summary:
    "DevOps engineer since 2021, running cloud infrastructure on AWS and Azure with Terraform, Kubernetes and CI/CD. Certified Kubernetes Administrator and Application Developer, AWS Solutions Architect – Associate and Terraform Associate, and an AWS Community Builder (Containers) since 2022.",
};

export const bio = [
  "I'm Rifkhan, a DevOps engineer from Kinniya on the east coast of Sri Lanka.",
  "I started in 2021 as a trainee at hSenid Mobile, writing Jenkins pipelines and learning Docker. Since then I've run Azure and AKS at Tech Venturas, AWS at Ceylon Solutions, and cloud infrastructure for Care Systems, a US healthcare workforce company.",
  "Most days that means Terraform, Kubernetes and CI/CD. Outside work I've been an AWS Community Builder in the Containers category since 2022, I write up what I build on dev.to, and I keep my security skills sharp on TryHackMe.",
];

// Text that runs around the ring on the home screen.
export const ring = [
  "AWS", "Azure", "Google Cloud", "Terraform", "Kubernetes", "Docker", "Helm", "Argo CD",
  "GitHub Actions", "GitLab CI", "Jenkins", "Ansible", "Prometheus", "Grafana", "Datadog",
  "Linux", "Python", "Bash",
];

export const socials = [
  { id: "github", label: "GitHub", href: "https://github.com/rifkhan107" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/rifkhan107/" },
  { id: "x", label: "X", href: "https://x.com/rifkhan107" },
  { id: "devto", label: "dev.to", href: "https://dev.to/rifkhan107" },
  { id: "tryhackme", label: "TryHackMe", href: "https://tryhackme.com/p/R1fkh4n" },
] as const;

export interface Job {
  title: string;
  company: string;
  start: string;
  end: string;
  location: string;
  points: string[];
}

// Newest first. To add a new role, put it at the top with end: "Now".
// start and end take a year ("2024") or a month and year ("Jul 2026").
export const experience: Job[] = [
  {
    title: "DevOps Engineer",
    company: "Care Systems, Inc.",
    start: "2024",
    end: "Jul 2026",
    location: "United States, remote",
    points: [
      "Managed and scaled cloud infrastructure for healthcare workforce management products.",
      "Built and maintained CI/CD pipelines for reliable, automated releases.",
      "Provisioned infrastructure as code with Terraform.",
      "Strengthened security, monitoring and compliance across cloud environments.",
    ],
  },
  {
    title: "DevOps Engineer, AWS",
    company: "Ceylon Solutions",
    start: "2023",
    end: "2024",
    location: "Colombo, Sri Lanka",
    points: [
      "Led implementation and optimisation of AWS infrastructure.",
      "Designed CI/CD pipelines on AWS services.",
      "Automated deployments with Terraform and CloudFormation.",
      "Tuned cloud resources for cost.",
    ],
  },
  {
    title: "DevOps Engineer, Azure",
    company: "Tech Venturas",
    start: "2022",
    end: "2023",
    location: "Colombo, Sri Lanka",
    points: [
      "Ran Azure DevOps pipelines for continuous integration and deployment.",
      "Configured and maintained AKS clusters.",
      "Automated provisioning with Terraform and ARM templates.",
      "Set up monitoring with Azure Monitor and Application Insights.",
    ],
  },
  {
    title: "Trainee DevOps Engineer",
    company: "hSenid Mobile Solutions",
    start: "2021",
    end: "2022",
    location: "Colombo, Sri Lanka",
    points: [
      "Set up and maintained CI/CD pipelines in Jenkins.",
      "Containerised applications with Docker.",
      "Supported the team with cloud infrastructure and code reviews.",
    ],
  },
];

export const education = {
  degree: "BSc (Hons) Network Systems Engineering",
  school: "University of Sunderland, UK",
  start: "2019",
  end: "2022",
  startLabel: "Sep 2019",
  endLabel: "Oct 2022",
  summary: "Networking, systems design, virtualisation and cloud infrastructure.",
};

export const skills: { group: string; items: string[] }[] = [
  { group: "Cloud", items: ["AWS", "Azure", "Google Cloud"] },
  { group: "Infrastructure as code", items: ["Terraform", "CloudFormation", "Ansible"] },
  { group: "Containers", items: ["Kubernetes", "Docker", "Helm", "Argo CD"] },
  { group: "CI/CD", items: ["GitHub Actions", "GitLab CI/CD", "Jenkins", "Azure DevOps"] },
  { group: "Observability", items: ["Prometheus", "Grafana", "Datadog", "ELK Stack"] },
  { group: "Systems", items: ["Linux", "Bash", "Python", "Git", "Bitbucket", "JumpCloud"] },
];

export const community = [
  {
    role: "Joined the AWS Community Builders program",
    org: "Amazon Web Services",
    since: "2022",
    start: "Dec 2022",
    category: "Containers",
    note: "Containers category. I write up what I build on AWS and share it with the builder community.",
    href: "https://aws.amazon.com/developer/community/community-builders/community-builders-directory/?cb-cards.sort-by=item.additionalFields.cbName&cb-cards.sort-order=asc&awsf.builder-category=*all&awsf.location=*all&awsf.year=*all&cb-cards.q=rifkhan&cb-cards.q_operator=AND",
  },
  {
    role: "Started security practice on TryHackMe",
    org: "TryHackMe",
    since: "2023",
    start: "Jan 2023",
    note: "Hands-on labs across offensive and defensive security.",
    href: "https://tryhackme.com/p/R1fkh4n",
  },
];

export interface Cert {
  title: string;
  issuer: string;
  issued: string;
  /** Dithered badge in src/assets/art/badge-<id>.png */
  badge?: string;
  /** Shown in a plain disc when there is no badge image. */
  mark?: string;
  url?: string;
}

export const certifications: Cert[] = [
  {
    title: "Certified Kubernetes Application Developer",
    issuer: "The Linux Foundation",
    issued: "Jun 2026",
    badge: "ckad",
    url: "https://www.credly.com/badges/ec1dfb44-c389-4bd8-a0c1-8c6bcfe4f346/public_url",
  },
  {
    title: "Certified Kubernetes Administrator",
    issuer: "The Linux Foundation",
    issued: "Jan 2026",
    badge: "cka",
    url: "https://www.credly.com/badges/676f737a-643d-4960-ae4a-ac36f056f2ea/public_url",
  },
  {
    title: "AWS Solutions Architect – Associate",
    issuer: "Amazon Web Services",
    issued: "Nov 2025",
    badge: "aws-saa",
    url: "https://www.credly.com/badges/298a3cd7-6b25-46ee-ad01-054109518830/public_url",
  },
  {
    title: "GitOps at Scale",
    issuer: "Codefresh",
    issued: "Jun 2024",
    badge: "gitops-scale",
    url: "https://www.credly.com/badges/d0e48162-335b-4ae1-b601-312eab833e66/public_url",
  },
  {
    title: "Terraform Associate (003)",
    issuer: "HashiCorp",
    issued: "2024",
    badge: "terraform",
    url: "https://www.credly.com/badges/8ac7b190-6d9c-47b2-8dc3-5eccab6ff8e6/public_url",
  },
  {
    title: "GitOps Fundamentals",
    issuer: "Codefresh",
    issued: "Nov 2023",
    badge: "gitops-fund",
    url: "https://www.credly.com/badges/509f54a6-8820-4182-a7ad-449a4c686eaa/public_url",
  },
  { title: "API Security Fundamentals", issuer: "APIsec University", issued: "2023", mark: "API" },
  { title: "AWS Cloud Practitioner", issuer: "Amazon Web Services", issued: "2022", badge: "aws-ccp" },
  { title: "Kubernetes Network Security", issuer: "Palo Alto Networks", issued: "2022", mark: "K8S" },
  {
    title: "Azure Fundamentals",
    issuer: "Microsoft",
    issued: "Nov 2021",
    badge: "azure-fund",
    url: "https://www.credly.com/badges/f0f9ce73-eda0-4877-a26a-0c180815b2f6/public_url",
  },
  {
    title: "Google IT Automation with Python",
    issuer: "Google / Coursera",
    issued: "Jul 2021",
    badge: "google-it",
    url: "https://www.credly.com/badges/00bada7a-424f-45a2-acbd-532af0c5e8c0/public_url",
  },
  { title: "WSO2 API Manager Practitioner", issuer: "WSO2", issued: "2021", mark: "WSO2" },
];

// ---------------------------------------------------------------
// "Now" section, shown as git status. Edit freely; leave a value
// empty ("") to hide that line.
// ---------------------------------------------------------------
export const now = {
  updated: "Dec 2026",
  // Shown under "Changes to be committed". Fill in when you can share it.
  nextRole: "",
  studying: { text: "", href: "" },
  learning: "",
  openTo: "",
};

// ---------------------------------------------------------------
// Repositories. Stars, language and last push come from GitHub at
// build time. The description here is shown on the card (GitHub's is
// used only if this one is empty). `article` matches the start of the
// title of a dev.to post written from the repo.
// ---------------------------------------------------------------
export interface RepoEntry {
  name: string;
  description: string;
  language: string;
  article?: string;
}

export const repos: RepoEntry[] = [
  {
    name: "mlops-inference-comparison",
    description: "Serving the same ML model on AWS Lambda, ECS and EKS, measured side by side.",
    language: "Python",
    article: "Deploying ML Models to Production",
  },
  {
    name: "aws-batch-processing-containers",
    description: "Terraform for containerised, event-driven batch jobs on AWS.",
    language: "HCL",
    article: "Event-Driven Batch Processing",
  },
  {
    name: "ckad2026",
    description: "Hands-on Kubernetes practice I used to pass the CKAD in June 2026.",
    language: "Shell",
  },
  {
    name: "nestify-terraform-infra",
    description: "Terraform infrastructure for a NestJS service on Amazon ECS.",
    language: "HCL",
    article: "Deploying a NestJS Application",
  },
  {
    name: "java-app-aws-github-actions",
    description: "Spring Boot on Amazon EKS, provisioned with Terraform, images in ECR, shipped by GitHub Actions.",
    language: "HCL",
  },
  {
    name: "devsecops-react-app",
    description: "A React app wired into a DevSecOps pipeline.",
    language: "HTML",
  },
];
