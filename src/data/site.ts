// All portfolio content lives here. Edit this file to update the site.

const CAREER_START_YEAR = 2022; // matches the previous site's "3 years in 2025"

export const yearsOfExperience = new Date().getFullYear() - CAREER_START_YEAR;

export const profile = {
  name: "Mohamed Rifkhan",
  firstName: "Mohamed",
  lastName: "Rifkhan",
  role: "DevOps Engineer",
  location: "Kinniya, Sri Lanka",
  email: "rifkhan561@gmail.com",
  whatsapp: { label: "+94 76 773 0555", href: "https://wa.me/94767730555" },
  description:
    "Mohamed Rifkhan is a DevOps engineer in Sri Lanka who builds and runs cloud infrastructure on AWS, Azure and Kubernetes.",
  // FormSubmit endpoint used by the contact form (unchanged from the previous site).
  formEndpoint: "https://formsubmit.co/0b0e3c3c19367b3e02760961f41190c0",
};

export const socials = [
  { label: "GitHub", href: "https://github.com/rifkhan107" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/rifkhan107/" },
  { label: "X", href: "https://x.com/rifkhan107" },
  { label: "dev.to", href: "https://dev.to/rifkhan107" },
];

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
    end: "Present",
    location: "United States, remote",
    points: [
      "Manage and scale cloud infrastructure for healthcare workforce management products.",
      "Build and maintain CI/CD pipelines for reliable, automated releases.",
      "Provision infrastructure as code with Terraform.",
      "Strengthen security, monitoring and compliance across cloud environments.",
      "Work with distributed engineering teams to improve reliability and delivery speed.",
    ],
  },
  {
    title: "DevOps Engineer, AWS",
    company: "Ceylon Solutions",
    start: "2023",
    end: "2024",
    location: "Colombo, Sri Lanka",
    points: [
      "Led implementation and optimisation of AWS cloud infrastructure.",
      "Designed and built CI/CD pipelines on AWS services.",
      "Managed cloud security and compliance requirements.",
      "Automated deployments with Terraform and AWS CloudFormation.",
      "Monitored and tuned cloud resources for cost efficiency.",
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
      "Configured and maintained Azure Kubernetes Service (AKS) clusters.",
      "Automated provisioning with Terraform and ARM templates.",
      "Set up monitoring and alerting with Azure Monitor and Application Insights.",
      "Helped development teams improve application performance and reliability.",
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
      "Supported the team with cloud infrastructure management.",
      "Took part in code reviews and testing.",
    ],
  },
];

export const skills: { group: string; items: string[] }[] = [
  { group: "Cloud", items: ["AWS", "Azure", "Google Cloud"] },
  { group: "Infrastructure as code", items: ["Terraform", "AWS CloudFormation", "Ansible"] },
  { group: "Containers", items: ["Kubernetes", "Docker", "Helm", "Argo CD"] },
  { group: "CI/CD", items: ["GitHub Actions", "GitLab CI/CD", "Jenkins", "Azure DevOps"] },
  { group: "Observability", items: ["Prometheus", "Grafana", "Datadog", "ELK Stack"] },
  { group: "Systems and scripting", items: ["Linux", "Bash", "Python"] },
  { group: "Source control and access", items: ["Git", "Bitbucket", "JumpCloud"] },
];

export interface Cert {
  title: string;
  issuer: string;
  issued: string;
  url?: string;
}

export const certifications: Cert[] = [
  {
    title: "Certified Kubernetes Administrator (CKA)",
    issuer: "The Linux Foundation",
    issued: "Jan 2026",
    url: "https://www.credly.com/badges/676f737a-643d-4960-ae4a-ac36f056f2ea/public_url",
  },
  {
    title: "AWS Certified Solutions Architect – Associate",
    issuer: "Amazon Web Services",
    issued: "Nov 2025",
    url: "https://www.credly.com/badges/298a3cd7-6b25-46ee-ad01-054109518830/public_url",
  },
  {
    title: "GitOps at Scale",
    issuer: "Codefresh",
    issued: "Jun 2024",
    url: "https://www.credly.com/badges/d0e48162-335b-4ae1-b601-312eab833e66/public_url",
  },
  {
    title: "HashiCorp Certified: Terraform Associate (003)",
    issuer: "HashiCorp",
    issued: "2024",
    url: "https://www.credly.com/badges/8ac7b190-6d9c-47b2-8dc3-5eccab6ff8e6/public_url",
  },
  {
    title: "GitOps Fundamentals",
    issuer: "Codefresh",
    issued: "Nov 2023",
    url: "https://www.credly.com/badges/509f54a6-8820-4182-a7ad-449a4c686eaa/public_url",
  },
  { title: "API Security Fundamentals", issuer: "APIsec University", issued: "2023" },
  { title: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", issued: "2022" },
  { title: "Kubernetes Network Security Administrator", issuer: "Palo Alto Networks", issued: "2022" },
  {
    title: "Microsoft Certified: Azure Fundamentals",
    issuer: "Microsoft",
    issued: "Nov 2021",
    url: "https://www.credly.com/badges/f0f9ce73-eda0-4877-a26a-0c180815b2f6/public_url",
  },
  {
    title: "Google IT Automation with Python",
    issuer: "Google / Coursera",
    issued: "Jul 2021",
    url: "https://www.credly.com/badges/00bada7a-424f-45a2-acbd-532af0c5e8c0/public_url",
  },
  { title: "WSO2 Certified API Manager Practitioner", issuer: "WSO2", issued: "2021" },
];

export const education = {
  degree: "BSc (Hons) Network Systems Engineering",
  school: "University of Sunderland, UK",
  period: "Sep 2019 – Oct 2022",
  summary:
    "Network architecture, systems design and IT infrastructure management, with a grounding in networking, cybersecurity and cloud computing. Coursework covered network protocols, Cisco networking, server administration, virtualisation and cloud infrastructure.",
};

export const community = [
  {
    role: "AWS Community Builder",
    org: "Amazon Web Services",
    period: "Aug 2023 – Present",
    summary:
      "I share what I learn about AWS through articles and community events, and get early access to AWS resources and the builder network in return.",
    link: {
      label: "Community Builders directory",
      href: "https://aws.amazon.com/developer/community/community-builders/community-builders-directory/?cb-cards.sort-by=item.additionalFields.cbName&cb-cards.sort-order=asc&awsf.builder-category=*all&awsf.location=*all&awsf.year=*all&cb-cards.q=rifkhan&cb-cards.q_operator=AND",
    },
  },
  {
    role: "Cybersecurity practitioner",
    org: "TryHackMe",
    period: "Jan 2023 – Present",
    summary:
      "Hands-on labs and challenges across offensive and defensive security, solved and discussed with the community.",
    link: { label: "TryHackMe profile", href: "https://tryhackme.com/p/R1fkh4n" },
  },
];
