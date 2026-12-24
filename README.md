# DevOps & SRE Handbook

A study and reference site for DevOps and SRE engineers, from Docker and Kubernetes to AWS, Terraform, CI/CD, observability and interview preparation. It is plain HTML, CSS and JavaScript, so it also works offline.

**[Open the Handbook](https://saurabh111121.github.io/devops-handbook/)**

---

## What's Inside

| Category | Pages | Topics |
|----------|-------|--------|
| **Containers** | 1 | Docker, Dockerfile, BuildKit, Compose, Docker vs K8s |
| **Kubernetes Core** | 7 | Architecture, Workloads, Networking, Storage, Scaling & Scheduling, Security, Observability |
| **Kubernetes Advanced** | 10 | Strategies, Helm & Operators, Progressive Delivery, Service Mesh (Istio), ArgoCD & GitOps, Multi-Tier Deployment, Cluster Upgrades & Lifecycle, Karpenter & EKS Auto Mode, AI & GPU Workloads, Troubleshooting, YAML Reference |
| **DevOps** | 11 | Git, CI/CD, Jenkins, Supply-Chain Security, Secrets Management, SRE Principles, Load Testing & Capacity, Observability, Terraform, Ansible, Platform Engineering |
| **Infrastructure** | 9 | Linux & Networking, Linux Performance & eBPF, AWS Cloud, AWS Organizations & Guardrails, TLS & Certificates, Databases, Message Queues, Cost & FinOps, Disaster Recovery |
| **Application** | 6 | Microservices, API & REST, Bash & Python Scripting, Prometheus & Grafana, Logging Stacks, OpenTelemetry & Grafana Alloy |
| **Interview** | 8 | Interview Prep (system design, scenarios, gotchas, AWS, behavioural), Coding & Sizing Rounds, Behavioral Interviews (STAR-L, story bank, Leadership Principles, worked answers) + company prep: Kong, Okta, Okta Troubleshooting, Salesforce, Databricks |

**Total: 52 topic pages (62 HTML files including the index pages and the 404 page) | 7 categories | 380+ YAML examples | 570+ interview Q&A**

Every topic page starts with a "Last reviewed" line that names the tool versions its examples assume (for example Kubernetes 1.37). Cloud examples are AWS-first; the AWS pages note the GCP and Azure equivalents.

---

## Features

- **Offline-first**: pure HTML/CSS/JS with no CDN or other external files. Open `index.html` from Finder or any browser.
- **Theme**: follows your system's light or dark setting until you pick one with the toggle; the choice is remembered in the browser.
- **Search**: covers the section headings of every page (about 1,900 entries). Press `/` to focus it, use the arrow keys and Enter to open a result.
- **"On this page" list** on long pages, and a `#` link on every section heading so you can share a link to it.
- **Breadcrumbs** on every page: Home › Section › Page.
- **Phone and tablet layout**: below 1200px wide the top menu folds into a Menu button; tables scroll inside their own box.
- **Priority badges**: Must Know / High / Medium on each topic.
- **Production-ready YAML**: copy-paste templates for common Kubernetes resources.
- **Real-world troubleshooting**: debug scenarios with exact `kubectl` commands.
- **ASCII diagrams** and **interview-ready** Q&A blocks, system design walkthroughs and gotcha questions.

---

## Directory Structure

```
devops-handbook/
├── index.html                  ← Home page (7 category cards)
├── 404.html                    ← "Page not found" page (GitHub Pages serves it for unknown URLs)
├── favicon.svg
├── css/style.css               ← Shared stylesheet (light and dark themes, phone layout)
├── js/app.js                   ← Site map, menu, breadcrumbs, footer, search, theme, heading links
├── js/search-index.js          ← Generated search index (do not edit by hand)
├── tools/
│   ├── build_search_index.py   ← Rebuilds js/search-index.js from the page headings
│   └── check_site.py           ← Checks pages, links, anchors, the site map and the search index
├── .github/workflows/
│   └── site-check.yml          ← Runs check_site.py on pushes to main, pull requests and weekly
│
├── containers/                 ← Docker
├── kubernetes-core/            ← Architecture, Workloads, Networking, Storage, Scaling, Security, Observability
├── kubernetes-advanced/        ← Helm, Progressive Delivery, Istio, ArgoCD, Multi-Tier, Upgrades, Karpenter, GPU Workloads, Troubleshooting, YAML
├── devops/                     ← Git, CI/CD, Jenkins, Supply Chain, Secrets, SRE, Load Testing, Observability, Terraform, Ansible, Platform Eng.
├── infrastructure/             ← Linux, Linux Performance, AWS, AWS Organizations, TLS, Databases, Queues, FinOps, DR
├── application/                ← Microservices, APIs, Scripting, Prometheus, Logging, OpenTelemetry
└── interview/                  ← Interview prep, Coding & Sizing Rounds, Behavioral Interviews
    └── companies/              ← Company hub: Kong, Okta, Okta Troubleshooting, Salesforce, Databricks
```

---

## How to Use

1. Clone or download this repo.
2. Open `index.html` in any browser.
3. Navigate by category, or use the search box (press `/` to focus it).
4. Switch between light and dark with the button in the top-right.

No build step, no dependencies, no internet required.

---

## Adding or Changing a Page

1. Copy an existing page in the same folder as a template. Keep the shared skeleton: the `<head>` tags, `<div id="topnav"></div>`, the `.container` with breadcrumb, `h1`, `p.subtitle` and `p.page-meta` ("Last reviewed" line), and `<div id="footer"></div>`.
2. Use `h2` for sections and `h3` for subsections, without skipping a level. A card title directly under an `h2` is `<h3 class="heading-sm">` (it keeps the smaller look). Give each `h2`/`h3` an `id`; links to sections use these ids.
3. Add the page to the site map in `js/app.js`, between `/* SITE-MAP:BEGIN */` and `/* SITE-MAP:END */`. The menu, breadcrumbs and search all read it. Use `"nav": false` and `"parent"` for pages that should not appear in the top menu (as the company pages do).
4. Add a card for it on its section's `index.html`, and update the page counts on the home page and in this README.
5. Rebuild the search index and check the site (Python 3, standard library only):

   ```
   python3 tools/build_search_index.py
   python3 tools/check_site.py              # must report 0 errors
   python3 tools/check_site.py --external   # also fetches every external link (slow)
   ```

The **Site check** GitHub workflow runs the same check on every push to `main` and every pull request, and the external-link check every Monday.

### Local-only pages

To keep a page on your own machine only (personal notes, or material you may not publish), put it in a folder named `private/` inside a section folder. Git ignores every `private/` folder, `check_site.py` skips them, and the search index never includes them. The check fails if the site map or a public page links into a `private/` folder, so the published site never points at a page that is not there. A local-only page can still load `css/style.css` and `js/app.js`: it gets the menu, the theme and a breadcrumb, but no menu entry and no search results.

---

## Topics Covered

### Kubernetes
Architecture (control plane, worker nodes, etcd, scheduler) · Pods, native sidecars, Deployments, StatefulSets, DaemonSets, Jobs · Services, Gateway API, Network Policies, DNS · PV/PVC, StorageClasses, ConfigMaps, Secrets · HPA, VPA, KEDA, Karpenter, affinity, taints · RBAC, Pod Security, Kyverno and admission policies · Probes, logging, monitoring, alerting, tracing · Helm, Operators, CRDs · Argo Rollouts and Flagger · Service mesh (Istio, Linkerd) · ArgoCD, GitOps · Cluster upgrades and etcd backup · Troubleshooting with debug flowcharts

### DevOps & SRE
Git branching (GitFlow, trunk-based) · CI/CD pipelines (GitHub Actions, Jenkins) · Supply-chain security (SLSA, SBOMs, cosign) · Secrets management (Vault, External Secrets, SOPS) · SLI/SLO/SLA, error budgets, burn-rate alerts · Incident management, postmortems · DORA metrics · Load testing (k6, Locust) and capacity planning · Chaos engineering · Terraform (state, modules, testing) · Ansible (playbooks, roles, vault) · Platform engineering (Backstage, golden paths)

### Infrastructure
Linux (processes, namespaces, cgroups) · Linux performance (USE method, perf, eBPF) · TCP/IP, DNS, load balancing · AWS (EKS, IAM, VPC, S3, Lambda, Route 53) · AWS Organizations (SCPs, RCPs, Control Tower, Identity Center) · TLS, cert-manager, mTLS · Databases (SQL/NoSQL, replication, sharding) · Message queues (Kafka, RabbitMQ, SQS) · Cost optimization / FinOps · Disaster recovery (RPO/RTO, Velero)

### Application
Microservices (saga, CQRS, circuit breaker) · REST APIs, gRPC, GraphQL · OAuth/JWT · Bash & Python scripting · Prometheus, PromQL, Grafana · ELK, OpenSearch, Loki · OpenTelemetry, Collector, Grafana Alloy

---

## Built With

- HTML5 + CSS3 (custom properties for theming)
- Vanilla JavaScript (no frameworks, no external files at runtime)
- Python 3 standard library for the maintenance tools in `tools/`

---

## Author

**Saurabh Kala**: DevOps Engineer  
[GitHub](https://github.com/saurabh111121) · [Portfolio](https://saurabh111121.github.io)
