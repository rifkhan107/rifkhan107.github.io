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

export const bio = [
  "I'm Rifkhan, a DevOps engineer from Kinniya on the east coast of Sri Lanka.",
  "I started in 2021 as a trainee at hSenid Mobile, writing Jenkins pipelines and learning Docker. Since then I've run Azure and AKS at Tech Venturas, AWS at Ceylon Solutions, and now I look after cloud infrastructure for Care Systems, a US healthcare workforce company, from home.",
  "Most days that means Terraform, Kubernetes and CI/CD. Outside work I'm an AWS Community Builder, I write up what I build on dev.to, and I keep my security skills sharp on TryHackMe.",
];

// Short lines shown next to each section on the home screen.
export const blurbs = {
  about: "DevOps engineer from Kinniya, Sri Lanka, working remotely for a US healthcare company.",
  experience: "Four roles since 2021, from Jenkins trainee to running AWS, Azure and Kubernetes for production teams.",
  certifications: "CKA, AWS Solutions Architect, Terraform Associate and eight more. Most are verifiable on Credly.",
  writing: "Hands-on articles about EKS, ECS, Terraform and serverless, written as an AWS Community Builder.",
};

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

export const experience: Job[] = [
  {
    title: "DevOps Engineer",
    company: "Care Systems, Inc.",
    start: "2024",
    end: "Now",
    location: "United States, remote",
    points: [
      "Manage and scale cloud infrastructure for healthcare workforce management products.",
      "Build and maintain CI/CD pipelines for reliable, automated releases.",
      "Provision infrastructure as code with Terraform.",
      "Strengthen security, monitoring and compliance across cloud environments.",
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
    since: "2023",
    start: "Aug 2023",
    note: "I write up what I build on AWS and share it with the builder community.",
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
