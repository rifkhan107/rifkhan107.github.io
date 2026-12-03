// Steps for the little CI/CD pipeline under the hero photo. Icon paths are
// inlined at build time (simple-icons is a dev dependency only).
import { siGit, siGithubactions, siDocker, siTerraform, siKubernetes } from "simple-icons";

export interface Stage {
  kind: string;
  label: string;
  path: string;
}

const CHECK = "M9.55 17.6 4.3 12.35l1.4-1.4 3.85 3.85 8.75-8.75 1.4 1.4z";

export const stages: Stage[] = [
  { kind: "git", label: "commit", path: siGit.path },
  { kind: "actions", label: "ci", path: siGithubactions.path },
  { kind: "docker", label: "build", path: siDocker.path },
  { kind: "terraform", label: "infra", path: siTerraform.path },
  { kind: "kubernetes", label: "deploy", path: siKubernetes.path },
  { kind: "live", label: "live", path: CHECK },
];
