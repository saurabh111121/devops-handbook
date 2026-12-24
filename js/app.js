// ============================================================
// DevOps Handbook site script
//
// Every page loads this file in <head>. It sets the theme at once, then on DOMContentLoaded it
// injects the top navigation and footer, builds the breadcrumb and the "On this page" list,
// wraps wide tables so they scroll, and runs the search box.
//
// SITE (below) is the single source of truth for the navigation, breadcrumbs, section
// detection and the page-level search index. tools/check_site.py parses the JSON between the
// SITE-MAP markers, so keep that part strict JSON: double quotes, no trailing commas, no
// comments. Section-level search results come from js/search-index.js, which
// tools/build_search_index.py generates from each page's h2/h3 headings.
// ============================================================

// ------------------------------------------------------------
// THEME (runs immediately to prevent a flash of the wrong theme)
// The reader's choice wins; until they choose, follow the system light/dark setting.
// ------------------------------------------------------------
const THEME_KEY = 'devops-handbook-theme';

function storedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
}

function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

function currentTheme() {
    return document.documentElement.getAttribute('data-theme') || 'dark';
}

document.documentElement.setAttribute('data-theme', storedTheme() || systemTheme());

function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked: choice lasts for this page */ }
    updateToggleButton(next);
}

function updateToggleButton(theme) {
    const btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    btn.innerHTML = theme === 'light'
        ? '<span class="icon" aria-hidden="true">&#9790;</span> Dark'
        : '<span class="icon" aria-hidden="true">&#9788;</span> Light';
    btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
}

if (window.matchMedia) {
    const themeQuery = window.matchMedia('(prefers-color-scheme: light)');
    const followSystem = function () {
        if (storedTheme()) return;
        const theme = systemTheme();
        document.documentElement.setAttribute('data-theme', theme);
        updateToggleButton(theme);
    };
    if (themeQuery.addEventListener) themeQuery.addEventListener('change', followSystem);
    else if (themeQuery.addListener) themeQuery.addListener(followSystem);
}

// ------------------------------------------------------------
// SITE ROOT
// Derived from this script's own URL, so links work at any page depth and wherever the site is
// served from (GitHub Pages, a local checkout opened with file://, or another host path).
// ------------------------------------------------------------
const SCRIPT_URL = (document.currentScript && document.currentScript.src) || (function () {
    const s = document.querySelector('script[src*="js/app.js"]');
    return s ? s.src : '';
})();
const ROOT = SCRIPT_URL.replace(/js\/app\.js(?:[?#].*)?$/, '');

function siteUrl(path) {
    return ROOT + path;
}

// Path of the current page relative to the site root, e.g. "devops/git.html"; null when the
// page is outside the site (for example the 404 page served for an unknown URL).
function currentPath() {
    const here = window.location.href.split('#')[0].split('?')[0];
    if (!ROOT || here.indexOf(ROOT) !== 0) return null;
    let rel = here.slice(ROOT.length);
    try { rel = decodeURIComponent(rel); } catch (e) { /* keep the raw path */ }
    if (rel === '' || rel.endsWith('/')) rel += 'index.html';
    return rel;
}

// ------------------------------------------------------------
// SITE MAP
// label: nav and breadcrumb text. title: search result text (defaults to label).
// nav: false keeps a page out of the top menu. parent: an extra breadcrumb level.
// ------------------------------------------------------------
const SITE = /* SITE-MAP:BEGIN */{
    "sections": [
        {"dir": "containers", "label": "Containers", "pages": [
            {"path": "containers/docker.html", "label": "Docker, Compose & Images", "title": "Docker", "keywords": "docker dockerfile compose images containers volumes networking build buildx buildkit multi-stage registry push pull run exec"}
        ]},
        {"dir": "kubernetes-core", "label": "Kubernetes Core", "pages": [
            {"path": "kubernetes-core/architecture.html", "label": "Architecture", "keywords": "architecture control plane worker node api server etcd scheduler controller manager kubelet kube-proxy containerd"},
            {"path": "kubernetes-core/workloads.html", "label": "Workloads", "keywords": "pods deployments statefulsets daemonsets jobs cronjobs replicasets rolling update rollback lifecycle sidecar"},
            {"path": "kubernetes-core/networking.html", "label": "Networking", "keywords": "services clusterip nodeport loadbalancer ingress gateway api network policies dns coredns cni endpointslice kube-proxy"},
            {"path": "kubernetes-core/storage.html", "label": "Storage", "keywords": "volumes pv pvc persistentvolume persistentvolumeclaim storageclass configmap secret csi dynamic provisioning snapshot"},
            {"path": "kubernetes-core/scaling.html", "label": "Scaling & Scheduling", "keywords": "hpa vpa horizontal pod autoscaler vertical cluster autoscaler keda affinity taints tolerations resources limits requests"},
            {"path": "kubernetes-core/security.html", "label": "Security", "keywords": "rbac role clusterrole rolebinding service account pod security admission standards securitycontext capabilities validatingadmissionpolicy cis benchmark kube-bench node hardening kubelet"},
            {"path": "kubernetes-core/observability.html", "label": "Observability", "keywords": "liveness readiness startup probes health checks logging monitoring prometheus alerting metrics"}
        ]},
        {"dir": "kubernetes-advanced", "label": "K8s Advanced", "pages": [
            {"path": "kubernetes-advanced/advanced-topics.html", "label": "Strategies, Helm & Operators", "title": "Advanced Topics", "keywords": "deployment strategies blue green canary helm operators crd custom resource definitions init containers sidecar pdb finalizers gateway api"},
            {"path": "kubernetes-advanced/progressive-delivery.html", "label": "Progressive Delivery", "keywords": "progressive delivery canary blue green argo rollouts flagger analysis feature flags openfeature traffic splitting"},
            {"path": "kubernetes-advanced/service-mesh.html", "label": "Service Mesh (Istio)", "title": "Service Mesh", "keywords": "istio linkerd envoy sidecar ambient mtls virtualservice destinationrule traffic splitting circuit breaker"},
            {"path": "kubernetes-advanced/argocd-gitops.html", "label": "ArgoCD & GitOps", "keywords": "argocd gitops flux sync app of apps applicationset sync waves hooks drift detection reconciliation"},
            {"path": "kubernetes-advanced/multi-tier-deployment.html", "label": "Multi-Tier Deployment", "keywords": "multi-tier 3-tier frontend backend database networkpolicy kustomize scaling deployment patterns"},
            {"path": "kubernetes-advanced/cluster-lifecycle.html", "label": "Cluster Upgrades & Lifecycle", "keywords": "upgrade version skew kubeadm drain poddisruptionbudget pdb etcd backup restore deprecated removed apis eks lifecycle"},
            {"path": "kubernetes-advanced/karpenter.html", "label": "Karpenter & EKS Auto Mode", "keywords": "karpenter nodepool ec2nodeclass nodeclaim consolidation spot interruption eks auto mode node autoscaling"},
            {"path": "kubernetes-advanced/gpu-workloads.html", "label": "AI & GPU Workloads", "title": "AI & GPU Workloads on Kubernetes", "keywords": "gpu nvidia gpu operator device plugin mig time-slicing dynamic resource allocation dra kueue vllm kserve llm inference model serving dcgm training"},
            {"path": "kubernetes-advanced/troubleshooting.html", "label": "Troubleshooting", "keywords": "debug crashloopbackoff imagepullbackoff pending oomkilled notready kubectl describe logs exec events"},
            {"path": "kubernetes-advanced/yaml-reference.html", "label": "YAML Reference", "keywords": "yaml templates apiversion kind metadata spec deployment service ingress configmap secret pvc hpa role"}
        ]},
        {"dir": "devops", "label": "DevOps", "pages": [
            {"path": "devops/git.html", "label": "Git", "keywords": "git branch merge rebase conflict cherry-pick stash gitflow trunk-based hooks gitignore reflog bisect"},
            {"path": "devops/cicd.html", "label": "CI/CD & Pipelines", "keywords": "cicd pipeline github actions gitlab ci argocd helm deploy artifact registry continuous integration delivery security gates sast dast semgrep codeql"},
            {"path": "devops/jenkins.html", "label": "Jenkins", "keywords": "jenkins jenkinsfile declarative pipeline shared library groovy agents kubernetes plugin jcasc configuration as code"},
            {"path": "devops/supply-chain-security.html", "label": "Supply-Chain Security", "keywords": "supply chain slsa sbom cosign sigstore provenance attestation signing kyverno trivy syft grype pinning"},
            {"path": "devops/secrets-management.html", "label": "Secrets Management", "keywords": "secrets vault openbao external secrets operator eso sops sealed secrets csi rotation kms secrets manager"},
            {"path": "devops/sre.html", "label": "SRE Principles", "keywords": "sre sli slo sla error budget toil incident management postmortem chaos engineering dora metrics reliability change management cab freeze ai assistant on-call"},
            {"path": "devops/load-testing.html", "label": "Load Testing & Capacity", "title": "Load Testing & Capacity Planning", "keywords": "load testing performance k6 locust gatling stress soak spike capacity planning throughput latency percentiles"},
            {"path": "devops/observability.html", "label": "Observability", "keywords": "observability metrics logs traces alerting use method red method golden signals three pillars synthetic monitoring blackbox exporter real user monitoring rum core web vitals"},
            {"path": "devops/terraform.html", "label": "Terraform", "keywords": "terraform opentofu state modules hcl plan apply providers resources data sources count for_each lifecycle import moved test"},
            {"path": "devops/ansible.html", "label": "Ansible", "keywords": "ansible playbook role inventory module template vault idempotent agentless ssh handler jinja2 variable precedence"},
            {"path": "devops/platform-engineering.html", "label": "Platform Engineering", "keywords": "platform engineering internal developer platform idp backstage golden path paved road crossplane self-service portal"}
        ]},
        {"dir": "infrastructure", "label": "Infrastructure", "pages": [
            {"path": "infrastructure/linux-networking.html", "label": "Linux & Networking", "keywords": "linux processes namespaces cgroups tcp udp dns http load balancer circuit breaker vpc security groups"},
            {"path": "infrastructure/linux-performance.html", "label": "Linux Performance & eBPF", "keywords": "linux performance use method ebpf bpftrace bcc perf flame graph cpu memory disk io psi cgroup systemd journald"},
            {"path": "infrastructure/aws-cloud.html", "label": "AWS Cloud", "keywords": "aws eks ec2 s3 iam vpc rds lambda route53 cloudwatch alb nlb ebs efs fargate pod identity imdsv2"},
            {"path": "infrastructure/aws-organizations.html", "label": "AWS Organizations & Guardrails", "keywords": "aws organizations scp rcp service control policy resource control policy control tower identity center guardrails landing zone data perimeter"},
            {"path": "infrastructure/tls-certificates.html", "label": "TLS & Certificates", "keywords": "tls ssl https certificates cert-manager lets encrypt mtls openssl handshake public private key ca"},
            {"path": "infrastructure/databases.html", "label": "Databases", "keywords": "database sql nosql postgresql mysql mongodb redis valkey dynamodb replication sharding backup migration vacuum pgbouncer cap theorem"},
            {"path": "infrastructure/message-queues.html", "label": "Message Queues", "keywords": "kafka rabbitmq sqs sns message queue pub sub event driven saga cqrs event sourcing consumer producer"},
            {"path": "infrastructure/cost-finops.html", "label": "Cost & FinOps", "keywords": "cost optimization finops spot instances reserved savings plans kubecost opencost rightsizing tagging budget"},
            {"path": "infrastructure/disaster-recovery.html", "label": "Disaster Recovery", "keywords": "disaster recovery rpo rto backup restore velero multi region active passive failover runbook chaos"}
        ]},
        {"dir": "application", "label": "Application", "pages": [
            {"path": "application/microservices.html", "label": "Microservices", "keywords": "microservices monolith saga cqrs api gateway service discovery circuit breaker event driven decomposition ddd bounded context"},
            {"path": "application/api-rest.html", "label": "API & REST", "keywords": "api rest http methods status codes oauth jwt grpc graphql openapi swagger rate limiting cors authentication"},
            {"path": "application/scripting.html", "label": "Bash & Python", "keywords": "bash script python automation cron grep sed awk jq boto3 shell devops one-liner"},
            {"path": "application/prometheus-grafana.html", "label": "Prometheus & Grafana", "keywords": "prometheus grafana promql metrics counter gauge histogram alertmanager servicemonitor recording rules dashboards thanos"},
            {"path": "application/logging-stacks.html", "label": "Logging Stacks", "keywords": "logging elk elasticsearch logstash kibana fluentd fluent bit loki alloy promtail logql structured logging correlation"},
            {"path": "application/opentelemetry.html", "label": "OpenTelemetry & Alloy", "title": "OpenTelemetry & Grafana Alloy", "keywords": "opentelemetry otel otlp collector tracing spans instrumentation sampling alloy tempo jaeger exemplars"}
        ]},
        {"dir": "interview", "label": "Interview", "pages": [
            {"path": "interview/interview-prep.html", "label": "Interview Prep", "keywords": "interview system design scenarios behavioral star format gotcha questions aws cloud preparation mock"},
            {"path": "interview/coding-sizing.html", "label": "Coding & Sizing", "title": "Coding & Sizing Rounds", "keywords": "coding interview python practice problems rate limiter token bucket retry backoff jitter log parsing concurrency sizing back of the envelope capacity estimation latency numbers"},
            {"path": "interview/behavioral.html", "label": "Behavioral Interviews", "keywords": "behavioral interview star star-l story bank story matrix leadership principles amazon bar raiser competencies values round disagree and commit failure mistake follow-up probes senior manager genai fluency questions to ask two-week plan"},
            {"path": "interview/companies/index.html", "label": "Company Interviews", "keywords": "company interview guides databricks kong okta salesforce"},
            {"path": "interview/companies/databricks.html", "label": "Databricks", "title": "Databricks \u2014 Senior TSE (Platform)", "nav": false, "parent": "interview/companies/index.html", "keywords": "databricks tse technical solutions engineer platform support spark delta lake unity catalog lakehouse photon serverless privatelink cluster launch failure oom skew aqe dbr lakeflow asset bundles rca incident"},
            {"path": "interview/companies/kong.html", "label": "Kong", "title": "Kong Inc \u2014 Senior TSE", "nav": false, "parent": "interview/companies/index.html", "keywords": "kong api gateway konnect kong mesh ai gateway hybrid mode lua plugins troubleshooting tse support engineer rate limiting ingress controller kic upgrade lts deck mcp error map hands-on lab"},
            {"path": "interview/companies/okta.html", "label": "Okta", "title": "Okta \u2014 Senior Developer Support Engineer", "nav": false, "parent": "interview/companies/index.html", "keywords": "okta auth0 cic developer support engineer oauth2 oidc saml ws-fed ldap jwt pkce invalid_grant cors sso actions javascript debugging"},
            {"path": "interview/companies/okta-troubleshooting.html", "label": "Okta Troubleshooting", "title": "Okta \u2014 Troubleshooting Scenario Bank", "nav": false, "parent": "interview/companies/index.html", "keywords": "okta troubleshooting scenarios system log saml oidc scim mfa sign-on policy ad ldap agent threatinsight hooks sessions error codes"},
            {"path": "interview/companies/salesforce.html", "label": "Salesforce", "title": "Salesforce \u2014 Senior DevOps Engineer", "nav": false, "parent": "interview/companies/index.html", "keywords": "salesforce devops sre hyperforce kubernetes istio terraform spinnaker sfdx sf cli metadata copado gearset sandbox scratch org apex package.xml destructivechanges devops center"}
        ]}
    ]
}/* SITE-MAP:END */;

const PAGES = [];
SITE.sections.forEach(function (section) {
    section.pages.forEach(function (page) {
        PAGES.push(Object.assign({ section: section }, page));
    });
});

function findPage(path) {
    return PAGES.find(function (p) { return p.path === path; }) || null;
}

function findSection(path) {
    if (!path) return null;
    const dir = path.split('/')[0];
    return SITE.sections.find(function (s) { return s.dir === dir; }) || null;
}

function isSectionIndex(path) {
    const section = findSection(path);
    return !!section && path === section.dir + '/index.html';
}

function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

// ------------------------------------------------------------
// NAVIGATION AND FOOTER
// ------------------------------------------------------------
function buildNav(path) {
    const activeSection = findSection(path);
    const items = SITE.sections.map(function (section) {
        const indexPath = section.dir + '/index.html';
        const sectionAttrs = (activeSection === section ? ' class="active"' : '') +
            (path === indexPath ? ' aria-current="page"' : '');
        const links = section.pages.filter(function (p) { return p.nav !== false; }).map(function (p) {
            const current = p.path === path ? ' aria-current="page"' : '';
            return `
                    <a href="${siteUrl(p.path)}"${current}>${escapeHtml(p.label)}</a>`;
        }).join('');
        return `
            <div class="nav-item">
                <a href="${siteUrl(indexPath)}"${sectionAttrs}>${escapeHtml(section.label)}</a>
                <div class="nav-dropdown">${links}
                </div>
            </div>`;
    }).join('');

    return `
    <nav class="topnav" aria-label="Main">
        <a href="${siteUrl('index.html')}" class="brand">DevOps Handbook</a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-menu">
            <span aria-hidden="true">&#9776;</span> Menu
        </button>
        <div class="nav-menu" id="nav-menu">${items}
        </div>
        <div class="topnav-controls">
            <div class="search-wrapper">
                <span class="search-icon" aria-hidden="true">&#128269;</span>
                <input type="text" class="search-input" placeholder="Search... ( / )"
                       aria-label="Search the handbook" autocomplete="off" spellcheck="false"
                       aria-controls="search-results" aria-expanded="false">
                <div class="search-results" id="search-results" role="listbox" aria-label="Search results"></div>
            </div>
            <button class="theme-toggle" type="button"></button>
        </div>
    </nav>`;
}

function buildFooter() {
    return `
    <footer>
        DevOps Handbook | Built for study &amp; interview preparation | 2026
    </footer>`;
}

function initMenu() {
    const nav = document.querySelector('.topnav');
    const toggle = document.querySelector('.nav-toggle');
    if (!nav || !toggle) return;
    const setOpen = function (open) {
        nav.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
        setOpen(!nav.classList.contains('nav-open'));
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('nav-open')) {
            setOpen(false);
            toggle.focus();
        }
    });
}

// ------------------------------------------------------------
// BREADCRUMBS: always Home > Section > [Parent >] Page, from the site map
// ------------------------------------------------------------
function buildBreadcrumb(path) {
    const section = findSection(path);
    const page = findPage(path);
    if (!section) return null;
    const crumbs = [{ href: siteUrl('index.html'), text: 'Home' },
                    { href: siteUrl(section.dir + '/index.html'), text: section.label }];
    if (page && page.parent) {
        const parent = findPage(page.parent);
        if (parent) crumbs.push({ href: siteUrl(parent.path), text: parent.label });
    }
    if (page) {
        crumbs.push({ href: null, text: page.label });
    } else if (isSectionIndex(path)) {
        crumbs[crumbs.length - 1].href = null;
    } else {
        const h1 = document.querySelector('h1');
        crumbs.push({ href: null, text: h1 ? h1.textContent.trim() : document.title });
    }
    return crumbs.map(function (c, i) {
        return i === crumbs.length - 1
            ? `<span aria-current="page">${escapeHtml(c.text)}</span>`
            : `<a href="${c.href}">${escapeHtml(c.text)}</a>`;
    }).join('<span class="crumb-sep" aria-hidden="true">&rsaquo;</span>');
}

function renderBreadcrumbs(path) {
    const html = buildBreadcrumb(path);
    if (!html) return;
    document.querySelectorAll('.breadcrumb').forEach(function (el) {
        el.innerHTML = html;
        if (el.tagName !== 'NAV') el.setAttribute('role', 'navigation');
        el.setAttribute('aria-label', 'Breadcrumb');
    });
}

// ------------------------------------------------------------
// HEADINGS: ids, "On this page" list, link anchors
// tools/build_search_index.py and the static ids in the pages use the same slug rule.
// ------------------------------------------------------------
function stripSectionNumber(text) {
    return text.replace(/^\s*\d+(?:\.\d+)*[.)]?\s+/, '');
}

function slugify(text) {
    const slug = stripSectionNumber(text).toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .replace(/-+$/, '');
    return slug || 'section';
}

function ensureHeadingIds(container) {
    const used = new Set(Array.from(document.querySelectorAll('[id]')).map(function (el) { return el.id; }));
    container.querySelectorAll('h2, h3').forEach(function (h) {
        if (h.id) return;
        const base = slugify(h.textContent);
        let id = base;
        let n = 2;
        while (used.has(id)) id = base + '-' + (n++);
        h.id = id;
        used.add(id);
    });
}

function buildPageToc(container, path) {
    if (document.querySelector('.page-toc') || path === 'index.html' || isSectionIndex(path)) return;
    const headings = Array.from(container.querySelectorAll('h2[id]'))
        .filter(function (h) { return !h.closest('.qa, .card, .scenario, .toc-card'); });
    if (headings.length < 4) return;
    const toc = document.createElement('details');
    toc.className = 'page-toc';
    toc.open = !window.matchMedia || window.matchMedia('(min-width: 901px)').matches;
    toc.innerHTML = '<summary>On this page</summary><ol>' + headings.map(function (h) {
        return `<li><a href="#${encodeURIComponent(h.id)}">${escapeHtml(h.textContent.trim())}</a></li>`;
    }).join('') + '</ol>';
    const anchor = container.querySelector('.page-meta') || container.querySelector('.subtitle') ||
        container.querySelector('h1');
    if (anchor) anchor.insertAdjacentElement('afterend', toc);
    else container.insertBefore(toc, container.firstChild);
}

function addHeadingAnchors(container) {
    container.querySelectorAll('h2[id], h3[id]').forEach(function (h) {
        if (h.querySelector('.heading-anchor') || h.closest('.toc-card, .qa, .jd-content')) return;
        const a = document.createElement('a');
        a.className = 'heading-anchor';
        a.href = '#' + encodeURIComponent(h.id);
        a.setAttribute('aria-label', 'Link to this section');
        a.textContent = '#';
        h.appendChild(a);
    });
}

// Wide tables scroll inside their own box instead of widening the whole page on phones.
function wrapTables(container) {
    container.querySelectorAll('table').forEach(function (table) {
        if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
        const wrap = document.createElement('div');
        wrap.className = 'table-wrap';
        table.parentNode.insertBefore(wrap, table);
        wrap.appendChild(table);
    });
}

function addSkipLink(container) {
    if (!container.id) container.id = 'main-content';
    container.setAttribute('tabindex', '-1');
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + container.id;
    skip.textContent = 'Skip to content';
    document.body.insertBefore(skip, document.body.firstChild);
}

// ------------------------------------------------------------
// SEARCH: pages (from the site map) and their sections (from js/search-index.js)
// ------------------------------------------------------------
let sectionIndexState = 'idle';   // idle | loading | ready | failed
let entriesCache = null;

function loadSectionIndex(onReady) {
    if (window.HANDBOOK_SECTIONS) {
        if (sectionIndexState !== 'ready') { sectionIndexState = 'ready'; entriesCache = null; }
        if (onReady) onReady();
        return;
    }
    if (sectionIndexState !== 'idle') return;
    sectionIndexState = 'loading';
    const s = document.createElement('script');
    s.src = siteUrl('js/search-index.js');
    s.onload = function () {
        sectionIndexState = window.HANDBOOK_SECTIONS ? 'ready' : 'failed';
        entriesCache = null;
        if (onReady) onReady();
    };
    s.onerror = function () { sectionIndexState = 'failed'; };
    document.head.appendChild(s);
}

function searchEntries() {
    if (entriesCache) return entriesCache;
    const entries = PAGES.map(function (p) {
        const title = p.title || p.label;
        return { kind: 'page', title: title, meta: p.section.label, path: p.path,
                 name: (title + ' ' + p.label).toLowerCase(),
                 category: p.section.label.toLowerCase(),
                 keywords: (p.keywords || '').toLowerCase() };
    });
    (window.HANDBOOK_SECTIONS || []).forEach(function (row) {
        const page = findPage(row[0]);
        if (!page) return;
        const heading = stripSectionNumber(row[2]);
        entries.push({ kind: 'section', title: heading, meta: page.label + ' \u00b7 ' + page.section.label,
                       path: row[0] + '#' + row[1], name: heading.toLowerCase(),
                       pageName: ((page.title || '') + ' ' + page.label).toLowerCase() });
    });
    entriesCache = entries;
    return entries;
}

function scoreEntry(entry, terms) {
    let score = 0;
    terms.forEach(function (term) {
        if (entry.name.includes(term)) score += entry.kind === 'page' ? 10 : 6;
        else if (entry.kind === 'page' && entry.category.includes(term)) score += 5;
        else if (entry.kind === 'page' && entry.keywords.includes(term)) score += 3;
        else if (entry.kind === 'section' && entry.pageName.includes(term)) score += 2;
        else score -= 2;
    });
    return score;
}

function initSearch() {
    const input = document.querySelector('.search-input');
    const results = document.querySelector('.search-results');
    if (!input || !results) return;
    let activeIndex = -1;

    const hide = function () {
        results.classList.remove('active');
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        activeIndex = -1;
    };

    const run = function () {
        const terms = input.value.trim().toLowerCase().split(/\s+/)
            .filter(function (t) { return t.length >= 2; });
        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');
        if (!terms.length) { hide(); return; }
        const found = searchEntries()
            .map(function (e, i) { return { e: e, s: scoreEntry(e, terms), i: i }; })
            .filter(function (x) { return x.s > 0; })
            .sort(function (a, b) {
                if (b.s !== a.s) return b.s - a.s;
                if (a.e.kind !== b.e.kind) return a.e.kind === 'page' ? -1 : 1;
                return a.i - b.i;
            })
            .slice(0, 10)
            .map(function (x) { return x.e; });
        results.innerHTML = found.length ? found.map(function (r, i) {
            return `<a href="${siteUrl(r.path)}" role="option" id="search-option-${i}" aria-selected="false">` +
                `<span class="result-title">${escapeHtml(r.title)}</span>` +
                `<span class="result-category">${escapeHtml(r.meta)}</span></a>`;
        }).join('') : '<div class="no-results">No results found</div>';
        results.classList.add('active');
        input.setAttribute('aria-expanded', 'true');
    };

    input.addEventListener('focus', function () {
        loadSectionIndex(function () { if (input.value.trim()) run(); });
    });
    input.addEventListener('input', run);
    input.addEventListener('keydown', function (e) {
        const options = Array.from(results.querySelectorAll('a'));
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (!options.length) return;
            e.preventDefault();
            activeIndex = e.key === 'ArrowDown'
                ? (activeIndex + 1) % options.length
                : (activeIndex - 1 + options.length) % options.length;
            options.forEach(function (o, i) {
                o.classList.toggle('selected', i === activeIndex);
                o.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
            });
            options[activeIndex].scrollIntoView({ block: 'nearest' });
            input.setAttribute('aria-activedescendant', options[activeIndex].id);
        } else if (e.key === 'Enter') {
            const target = options[activeIndex >= 0 ? activeIndex : 0];
            if (target) {
                e.preventDefault();
                hide();
                window.location.href = target.href;
            }
        } else if (e.key === 'Escape') {
            input.value = '';
            hide();
            input.blur();
        }
    });
    results.addEventListener('click', hide);
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.search-wrapper')) hide();
    });

    // Keyboard shortcut: / focuses search (not while typing in a field)
    document.addEventListener('keydown', function (e) {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        const el = document.activeElement;
        if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' ||
                   el.isContentEditable)) return;
        e.preventDefault();
        input.focus();
    });
}

// ------------------------------------------------------------
// INIT
// ------------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
    const path = currentPath();

    const navEl = document.getElementById('topnav');
    if (navEl) navEl.innerHTML = buildNav(path);
    const footerEl = document.getElementById('footer');
    if (footerEl) footerEl.innerHTML = buildFooter();

    updateToggleButton(currentTheme());
    const themeButton = document.querySelector('.theme-toggle');
    if (themeButton) themeButton.addEventListener('click', toggleTheme);

    renderBreadcrumbs(path);

    const container = document.querySelector('.container');
    if (container) {
        addSkipLink(container);
        wrapTables(container);
        ensureHeadingIds(container);
        buildPageToc(container, path);
        addHeadingAnchors(container);
    }

    initMenu();
    initSearch();

    // A #fragment for a heading: scroll again now that the nav and contents list are in place.
    if (window.location.hash.length > 1) {
        let id = window.location.hash.slice(1);
        try { id = decodeURIComponent(id); } catch (e) { /* use as is */ }
        const target = document.getElementById(id);
        if (target) target.scrollIntoView();
    }
});
