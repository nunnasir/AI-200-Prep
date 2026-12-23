(function () {
const r = String.raw;

const topics = [
{ id: "intro", title: "What a container registry is", html: r`
<h3>Start from zero</h3><table><tr><th>Word</th><th>Plain meaning</th></tr><tr><td>Dockerfile</td><td>A text file with the steps to build your application package</td></tr><tr><td>Image</td><td>The finished package: your code plus everything it needs to run</td></tr><tr><td>Container</td><td>A running copy of an image</td></tr><tr><td>Registry</td><td>An online store for images</td></tr><tr><td>Push / pull</td><td>Upload an image to the registry / download it</td></tr><tr><td>Artifact</td><td>Anything stored in the registry: an image, a Helm chart (a Kubernetes package) or other OCI content (OCI is an open standard format)</td></tr></table>
<h3>Azure Container Registry (ACR)</h3>
<p>ACR is Microsoft's managed <b>private</b> registry. Only people and services you allow can push or pull. It can also build images for you (ACR Tasks) and works with Azure Kubernetes Service, Azure Container Apps and App Service.</p>
<pre>Code + Dockerfile  ──build──►  Image  ──push──►  ACR  ──pull──►  AKS / Container Apps</pre>
<h3>Why teams use it</h3>
<ul><li>One central place instead of images on developers' laptops</li><li>Consistent cloud builds</li><li>Versions you can trace and roll back to</li></ul>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>ACR stores virtual machine disks or databases</td><td>It stores images, Helm charts and OCI artifacts</td></tr><tr><td>ACR is public like Docker Hub by default</td><td>It is private</td></tr></table>` },
{ id: "tiers", title: "Service tiers: Basic, Standard, Premium", html: r`
<p>A tier (also called SKU) is the price level. Most daily work (build, push, pull, tags, repositories) works the same on all three.</p><table><tr><th>Feature</th><th>Basic</th><th>Standard</th><th>Premium</th></tr><tr><td>Good for</td><td>Learning, development</td><td>Production</td><td>Enterprise</td></tr><tr><td>Included storage (GiB)</td><td>10</td><td>100</td><td>500</td></tr><tr><td>Anonymous pull</td><td>No</td><td>Yes</td><td>Yes</td></tr><tr><td>Geo-replication</td><td>No</td><td>No</td><td>Yes</td></tr><tr><td>Private endpoints</td><td>No</td><td>No</td><td>Yes</td></tr><tr><td>Retention policy (untagged)</td><td>No</td><td>No</td><td>Yes (preview)</td></tr><tr><td>Content trust</td><td>No</td><td>No</td><td>Yes (being retired)</td></tr></table>
<h3>Geo-replication</h3>
<p>One registry, copies in several Azure regions. Each region pulls from a near copy, so pulls are faster. Example: services in three regions, one registry name.</p>
<h3>Private endpoint</h3>
<p>Gives the registry a private IP address inside your virtual network, so traffic does not need the public internet.</p>
<h3>Content trust</h3>
<p>Signing of images. Docker Content Trust cannot be newly enabled since 31 May 2026 and is removed on 31 March 2028. Its replacement is Notary Project.</p>
<pre>az acr create --resource-group myrg --name myregistry --sku Premium
az acr update --name myregistry --sku Premium        # change the tier later
az acr replication create --registry myregistry --location westeurope</pre>
<p><b>Memory trick:</b> words like <i>geo-replication</i>, <i>private endpoint</i> or <i>retention policy</i> mean Premium.</p>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Standard is enough for private endpoints</td><td>Premium is needed</td></tr><tr><td>az acr build needs Premium</td><td>It works on every tier</td></tr><tr><td>There is a Free tier</td><td>The tiers are Basic, Standard and Premium</td></tr></table>` },
{ id: "hierarchy", title: "Registry, repository, namespace", html: r`
<pre>Registry     contosoinference.azurecr.io
 ├ Repository production/inference-api
 │   ├ :v1.0.0
 │   └ :v1.1.0
 └ Repository staging/inference-api
     └ :v1.2.0</pre><table><tr><th>Level</th><th>What it is</th><th>Think of it as</th></tr><tr><td>Registry</td><td>Top Azure resource. Login, access control, geo-replication, policies</td><td>A library</td></tr><tr><td>Repository</td><td>Images with the same name and different tags</td><td>One book title</td></tr><tr><td>Artifact</td><td>One stored image or chart, with tags, manifest and layers</td><td>One edition</td></tr><tr><td>Layer</td><td>A piece of the image</td><td>A chapter</td></tr></table>
<h3>Login server</h3><p>The registry's address is <code>&lt;registry-name&gt;.azurecr.io</code>. A full image name is <code>registry/repository:tag</code>.</p>
<h3>Namespaces</h3><p>A forward slash in the repository name groups repositories, for example <code>production/inference-api</code> or <code>ml-team/model-server</code>. They organise content and help with access control.</p>
<pre>az acr repository list      --name myregistry                              # repositories
az acr repository show-tags --name myregistry --repository inference-api   # tags of one repository</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A registry holds only one repository</td><td>It holds many</td></tr><tr><td>Versions go into different repositories</td><td>Versions are tags in one repository</td></tr><tr><td>To separate staging and production you need geo-replication</td><td>Use namespaces. Geo-replication is about regions</td></tr></table>` },
{ id: "artifacts", title: "Tags, digests, manifests and layers", html: r`
<h3>Layers</h3><p>Dockerfile instructions that change files create layers. A layer is identified by a hash of its content. If ten images use the same <code>python:3.11</code> base layers, ACR stores them <b>once</b>.</p>
<h3>Manifest</h3><p>The list that says which layers and configuration make up the image.</p>
<h3>Digest</h3><p>A SHA-256 fingerprint of the manifest, like <code>sha256:abc123...</code>. It <b>never changes</b> (immutable).</p>
<h3>Tag</h3><p>A readable name such as <code>v1.2.0</code>. It <b>can move</b> (mutable). One image can have many tags. If you give no tag, <code>latest</code> is used.</p>
<pre>Monday:   api:stable ──► sha256:aaa
Friday:   api:stable ──► sha256:bbb      (tag moved; aaa still exists)</pre>
<pre>docker pull myregistry.azurecr.io/inference-api:v1.2.0      # by tag
docker pull myregistry.azurecr.io/inference-api@sha256:...  # by digest (use the full 64-character value)
az acr manifest list-metadata --registry myregistry --name inference-api   # see digests (preview)</pre><table><tr><th></th><th>Tag</th><th>Digest</th></tr><tr><td>Easy to read</td><td>Yes</td><td>No</td></tr><tr><td>Can point to another image</td><td>Yes</td><td>No</td></tr><tr><td>Use when</td><td>Daily work</td><td>Every node must run exactly the same image</td></tr></table><h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A semantic version tag guarantees the same image</td><td>A tag can be overwritten. Only a digest (or a locked tag) is safe</td></tr><tr><td>Adding a tag changes the digest</td><td>It does not</td></tr><tr><td>latest means the newest image</td><td>It is only a tag name</td></tr></table>` },
{ id: "access", title: "Sign-in, permissions and importing images", html: r`
<p><i>This goes a little beyond the module, but it is close to it.</i></p><table><tr><th>Who</th><th>How to sign in</th><th>Permission</th></tr><tr><td>You, on your PC</td><td>az acr login --name myregistry</td><td>Your Azure role</td></tr><tr><td>Azure service (AKS, App Service, Container Apps)</td><td>Managed identity: an identity Azure manages, with no password for you to store</td><td>AcrPull to pull, AcrPush to push</td></tr><tr><td>Admin account</td><td>One shared user name and password. Off by default</td><td>Full push and pull. Avoid it</td></tr></table>
<p><b>Least privilege</b> means giving only what is needed: a service that only downloads gets pull only. Registries using the newer ABAC permission mode use roles such as <code>Container Registry Repository Reader</code> instead of AcrPull.</p>
<pre>az role assignment create --assignee &lt;identity-id&gt; --role AcrPull --scope &lt;registry-resource-id&gt;
az aks update --name myaks --resource-group myrg --attach-acr myregistry</pre>
<h3>Import without Docker</h3><p>Copies an image into your registry inside Azure.</p>
<pre>az acr import --name myregistry --source docker.io/library/nginx:latest --image nginx:latest</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Use the admin account for services</td><td>Use a managed identity</td></tr><tr><td>Give Owner so pulling works</td><td>AcrPull is enough</td></tr><tr><td>To copy a public image you must pull and push it</td><td>az acr import does it directly</td></tr></table>` },
{ id: "build", title: "ACR Tasks and az acr build", html: r`
<p><b>ACR Tasks</b> builds and runs containers <b>in Azure</b>. It solves "it works on my machine": every build runs in a controlled cloud environment, and your PC needs no Docker.</p><table><tr><th>Kind</th><th>Use</th></tr><tr><td>Quick task</td><td>Build once, now</td></tr><tr><td>Triggered task</td><td>Build on commit, base image change or schedule</td></tr><tr><td>Multi-step task</td><td>Build, test, push from a YAML file</td></tr></table><h3>Behind the scenes: az acr build</h3>
<pre>az acr build --registry myregistry --image inference-api:v1.0.0 .</pre>
<table><tr><th>Part</th><th>Meaning</th></tr>
<tr><td><code>--registry myregistry</code></td><td>Which registry builds and stores the image</td></tr>
<tr><td><code>--image inference-api:v1.0.0</code></td><td>Repository and tag to push</td></tr>
<tr><td><code>.</code></td><td>Build context: the current folder</td></tr></table>
<pre>Your PC                               Azure (ACR Tasks)
1 Sign-in and registry check
2 Apply .dockerignore, pack folder
3 Upload the archive            ───►  4 Queue a run and give it a Run ID
                                      5 A build agent picks it up
                                      6 Unpacks the context, runs docker build
                                        (pull base image, run each Dockerfile step)
                                      7 Pushes layers and manifest to
                                        myregistry.azurecr.io/inference-api:v1.0.0
9 Terminal shows the log       ◄───  8 Streams and stores the log</pre>
<ul>
<li>It runs <b>once</b>. No task is saved and no trigger is created.</li>
<li>No Docker is needed on your PC.</li>
<li>Default platform is Linux AMD64. Change it with <code>--platform</code>.</li>
<li>The result has a digest. Deploy by digest when every node must be identical.</li>
</ul>
<p>ARM64 (common on edge devices) can be built in the cloud:</p>
<pre>az acr build --registry myregistry --image api:arm --platform linux/arm64 .</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>You need Docker installed for az acr build</td><td>No</td></tr><tr><td>az acr build creates a trigger</td><td>It runs once</td></tr><tr><td>You need an ARM device to build ARM images</td><td>Use --platform</td></tr></table>` },
{ id: "context", title: "Build context and .dockerignore", html: r`
<p>The <b>context</b> is where ACR gets the files to build. It is the last item of the command.</p><table><tr><th>Context</th><th>Example</th></tr><tr><td>Local folder</td><td><code>.</code></td></tr><tr><td>Git repository</td><td><code>https://github.com/org/api.git</code></td></tr><tr><td>Git branch and folder</td><td><code>https://github.com/org/api.git#main:src</code></td></tr><tr><td>Remote tarball (compressed archive)</td><td><code>http://server/app.tar.gz</code></td></tr><tr><td>OCI artifact in a registry</td><td><code>oci://myregistry.azurecr.io/myartifact:mytag</code></td></tr><tr><td>Nothing needed</td><td><code>/dev/null</code></td></tr></table>
<p>With a Git URL you do not need to clone the repository first.</p>
<h3>.dockerignore</h3><p>A file listing what <b>not</b> to send. Smaller context means faster uploads and builds, and fewer secrets sent by accident.</p>
<pre># .dockerignore
.git
.env
data/
__pycache__/
*.log</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A running container can be a context</td><td>No</td></tr><tr><td>The dot means "do not push"</td><td>It means the current folder</td></tr></table>` },
{ id: "cache", title: "Dockerfile layer cache", html: r`
<p>When building, Docker can <b>reuse</b> a layer if that instruction and its files have not changed. Once one layer changes, <b>every layer after it is built again</b>. So put things that rarely change first and things that often change last.</p>
<h3>Slow order</h3>
<pre>FROM python:3.11
COPY . .                              # your code changes often
RUN pip install -r requirements.txt   # so this reinstalls every time
CMD ["python", "app.py"]</pre>
<h3>Fast order</h3>
<pre>FROM python:3.11
WORKDIR /app
COPY requirements.txt .               # changes rarely
RUN pip install -r requirements.txt   # reused from cache
COPY . .                              # changes often, so it is near the end
CMD ["python", "app.py"]</pre>
<p>The module states that ACR Tasks caches layers between builds. Order your Dockerfile the same way for any build.</p>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Put frequently changing instructions first</td><td>That rebuilds everything after them</td></tr><tr><td>Use one instruction for everything</td><td>Any change then repeats all the work</td></tr><tr><td>Order has no effect</td><td>Order decides what can be reused</td></tr></table>` },
{ id: "run", title: "Running an image and reading logs", html: r`
<h3>az acr run</h3><p>Runs a command in Azure, using an image in your registry. Use it to check that an image starts, that a tool exists, or to run a quick test.</p>
<pre>az acr run --registry myregistry --cmd 'inference-api:v1.0.0 python --version' /dev/null</pre><table><tr><th>Part</th><th>Meaning</th></tr><tr><td>inference-api:v1.0.0</td><td>Image to start</td></tr><tr><td>python --version</td><td>Command inside the container</td></tr><tr><td>/dev/null</td><td>No source files to upload</td></tr></table>
<h3>Logs</h3>
<pre>az acr task list-runs --registry myregistry --output table    # all runs and their status
az acr task logs --registry myregistry                        # log of the latest run
az acr task logs --registry myregistry --run-id cb1           # log of one run</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>az acr build checks an existing image</td><td>It builds a new one. Use az acr run</td></tr><tr><td>/dev/null deletes the output</td><td>It only means there is no context</td></tr></table>` },
{ id: "source", title: "Source code triggers: az acr task create", html: r`
<h3>Behind the scenes: az acr task create</h3>
<pre>az acr task create --registry myregistry --name build-inference-api \
  --image inference-api:{{.Run.ID}} \
  --context https://github.com/myorg/inference-api.git#main \
  --file Dockerfile --git-access-token $PAT</pre>
<table><tr><th>Part</th><th>Meaning</th></tr>
<tr><td><code>--name</code></td><td>Name of the saved task</td></tr>
<tr><td><code>--image inference-api:{{.Run.ID}}</code></td><td>Tag template, filled in at each run</td></tr>
<tr><td><code>--context ...git#main</code></td><td>Repository, and after <code>#</code> the branch (<code>#branch:folder</code> for a subfolder)</td></tr>
<tr><td><code>--file Dockerfile</code></td><td>Dockerfile path inside the context</td></tr>
<tr><td><code>--git-access-token $PAT</code></td><td>Lets ACR read commit status and create the webhook</td></tr></table>
<p><b>Creating the task does not build anything yet.</b></p>
<pre>At creation
  1 ACR saves the task definition in the registry
  2 ACR uses the PAT to add a webhook to the GitHub repository

Later, on every commit to main
  3 git push  ──►  GitHub
  4 GitHub webhook calls ACR
  5 ACR queues a run with a new Run ID
  6 The agent gets the source from branch main
  7 docker build using Dockerfile
  8 Push inference-api:(Run ID) to the registry
  9 Log is stored (not streamed to your screen)</pre>
<table><tr><th>Trigger</th><th>Default</th></tr>
<tr><td>Commit</td><td>On</td></tr>
<tr><td>Pull request</td><td>Off</td></tr>
<tr><td>Base image update</td><td>On</td></tr>
<tr><td>Schedule</td><td>Only with <code>--schedule</code></td></tr></table>
<p><b>PAT scopes on GitHub:</b> public repository needs <code>repo:status</code> and <code>public_repo</code>; private repository needs <code>repo</code>. Azure DevOps needs Code (Read). Commit and pull request triggers do not work with GitHub Enterprise repositories.</p>
<pre>az acr task run       --registry myregistry --name build-inference-api   # first run, also records the base image
az acr task list-runs --registry myregistry --output table
az acr task logs      --registry myregistry --name build-inference-api</pre>
<table><tr><th></th><th>az acr build</th><th>az acr task create</th></tr>
<tr><td>Runs</td><td>Immediately, once</td><td>When triggered</td></tr>
<tr><td>Saved in ACR</td><td>No task</td><td>Task definition</td></tr>
<tr><td>Source in this example</td><td>Your local folder</td><td>GitHub</td></tr>
<tr><td>Log</td><td>Streamed and stored</td><td>Stored</td></tr></table>
<h3>Keeping the token safe</h3><p>A PAT (personal access token) works like a password. Store it in Azure Key Vault. Never write it in a Dockerfile, a script or the repository.</p>
<p><code>{{.Run.ID}}</code> is replaced with the ID of each run, so every build gets its own tag.</p>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>az acr build creates a commit trigger</td><td>Only a saved task has triggers</td></tr><tr><td>Pull request builds are on by default</td><td>Only commit builds are</td></tr><tr><td>The branch is written ?branch=main</td><td>It is written #main</td></tr></table>` },
{ id: "baseimage", title: "Base image update triggers", html: r`
<p>A <b>base image</b> is the image named in the <code>FROM</code> line. Yours is built on top of it.</p>
<pre>FROM myregistry.azurecr.io/base/pytorch:2     # base image
COPY . /app                                  # your part</pre>
<p>When the base gets a security patch, ACR Tasks can rebuild your image automatically.</p>
<pre>Base image updated ──► ACR notices ──► your task runs ──► new application image</pre><table><tr><th>Rule</th><th>Detail</th></tr><tr><td>Default</td><td>On for az acr task create</td></tr><tr><td>First run</td><td>The task must build once so ACR learns the base image (az acr task run)</td></tr><tr><td>Tracked places</td><td>Same ACR, another ACR, public Docker Hub, Microsoft Container Registry</td></tr><tr><td>Timing</td><td>ACR base: immediately. Docker Hub or MCR: checked every 10 to 60 minutes</td></tr><tr><td>Tag</td><td>The base must be republished under the same (stable) tag</td></tr><tr><td>Multi-stage Dockerfile</td><td>Only the final (runtime) base image is tracked</td></tr></table>
<pre>az acr task update --registry myregistry --name mytask --base-image-trigger-enabled False   # turn off</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A commit trigger handles base patches</td><td>No code changed, so it does not fire</td></tr><tr><td>A new tag on the base triggers a rebuild</td><td>Your FROM line still names the old tag</td></tr><tr><td>It works before the task ever ran</td><td>Run it once first</td></tr></table>` },
{ id: "schedule", title: "Schedule triggers and cron", html: r`
<p>A scheduled task runs at set times, even if no code and no base image changed. Uses: nightly builds, rebuilds for patches, scans, cleanup.</p><h3>Schedule triggers: cron in detail</h3>
<p>Format is five fields, always in <b>UTC</b>. There is no seconds or year field.</p>
<pre>┌──────── minute        0-59
│ ┌────── hour          0-23
│ │ ┌──── day of month  1-31
│ │ │ ┌── month         1-12 or Jan-Dec
│ │ │ │ ┌ day of week   0-6 or Sun-Sat (0 = Sunday)
* * * * *</pre>
<table><tr><th>Symbol</th><th>Meaning</th><th>Example</th><th>Runs</th></tr>
<tr><td><code>*</code></td><td>every value</td><td><code>* 5 * * *</code></td><td>every minute from 05:00 to 05:59</td></tr>
<tr><td><code>,</code></td><td>list</td><td><code>20,30,40 * * * *</code></td><td>at minutes 20, 30 and 40 of each hour</td></tr>
<tr><td><code>-</code></td><td>range</td><td><code>0 1-3 * * *</code></td><td>01:00, 02:00, 03:00</td></tr>
<tr><td><code>/</code></td><td>step</td><td><code>*/10 * * * *</code></td><td>every 10 minutes</td></tr></table>
<table><tr><th>Cron</th><th>Meaning</th></tr>
<tr><td><code>0 * * * *</code></td><td>every hour, on the hour</td></tr>
<tr><td><code>0 */2 * * *</code></td><td>every 2 hours</td></tr>
<tr><td><code>0 0 * * *</code></td><td>daily at 00:00 UTC</td></tr>
<tr><td><code>30 9 * * 1-5</code></td><td>09:30 UTC, Monday to Friday</td></tr>
<tr><td><code>0 0 * * 0</code></td><td>Sunday 00:00 UTC</td></tr>
<tr><td><code>0 0 1 * *</code></td><td>1st day of each month, 00:00 UTC</td></tr>
<tr><td><code>30 9 * Jan Mon</code></td><td>09:30 UTC, Mondays in January</td></tr></table>
<p><b>Exam traps:</b> <code>* 0 * * *</code> runs 60 times (every minute of hour 0), not once. Dhaka is UTC+6, so midnight in Dhaka is <code>0 18 * * *</code>.</p>
<p>One task can have several timers, and can also keep commit and base image triggers.</p>
<pre>az acr task timer add    --registry myregistry --name nightly-build --timer-name noon --schedule "0 12 * * *"
az acr task timer update --registry myregistry --name nightly-build --timer-name noon --schedule "30 12 * * *"
az acr task timer list   --registry myregistry --name nightly-build
az acr task timer remove --registry myregistry --name nightly-build --timer-name noon
az acr task run          --registry myregistry --name nightly-build      # test now
az acr task list-runs    --registry myregistry --name nightly-build --output table   # TRIGGER shows Timer or Manual</pre>` },
{ id: "multistep", title: "Multi-step tasks", html: r`
<p>A YAML file lists steps that run inside ACR Tasks.</p><table><tr><th>Step</th><th>Does</th></tr><tr><td>build</td><td>Builds an image</td></tr><tr><td>cmd</td><td>Runs a container, for example tests</td></tr><tr><td>push</td><td>Uploads images</td></tr></table>
<pre>version: v1.1.0
steps:
  - build: -t {{.Run.Registry}}/inference-api:{{.Run.ID}} .
  - cmd: {{.Run.Registry}}/inference-api:{{.Run.ID}} python -m pytest tests/
  - push:
    - {{.Run.Registry}}/inference-api:{{.Run.ID}}</pre>
<p>Order: <b>build, test, push</b>. A failed step stops the run, so a broken image is not pushed. The module's example pushes before testing, which does not give that protection.</p>
<h3>Order and parallel steps</h3>
<ul><li>No <code>when</code>: the step waits for the one above it.</li><li><code>when: ["-"]</code>: starts at once (parallel).</li><li><code>when: ["id1", "id2"]</code>: waits for those steps.</li></ul>
<pre>az acr run --registry myregistry -f acr-task.yaml .        # run once
az acr task create --registry myregistry --name build-test-push \
  --context https://github.com/myorg/inference-api.git --file acr-task.yaml --git-access-token $PAT</pre>
<table><tr><th>Variable</th><th>Value</th></tr><tr><td>{{.Run.ID}}</td><td>Unique ID of the run</td></tr><tr><td>{{.Run.Registry}}</td><td>Registry login server</td></tr><tr><td>{{.Run.Date}}</td><td>Date and time of the run</td></tr></table><h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Step types are run, test, publish</td><td>They are build, cmd, push</td></tr><tr><td>Push first, then test</td><td>A bad image is then already in the registry</td></tr></table>` },
{ id: "tagging", title: "Tagging strategies", html: r`
<h3>Stable and unique tags</h3><table><tr><th></th><th>Stable tag</th><th>Unique tag</th></tr><tr><td>Example</td><td>1, 1.1, latest</td><td>1.1.0-build456, abc123f</td></tr><tr><td>Reused?</td><td>Yes, it moves</td><td>Never</td></tr><tr><td>Good for</td><td>Base images, development</td><td>Production, audit, rollback</td></tr></table>
<h3>Ways to make unique tags</h3><table><tr><th>Pattern</th><th>Example</th><th>Tells you</th></tr><tr><td>Build ID</td><td>build-4567</td><td>Which pipeline run</td></tr><tr><td>Git commit SHA</td><td>abc123f</td><td>Exact source code</td></tr><tr><td>Timestamp</td><td>20260102-143022</td><td>When</td></tr><tr><td>Combined</td><td>v1.2.0-build4567-abc123f</td><td>Version, run and code</td></tr></table>
<h3>Why latest is risky</h3><ul><li>Nodes pulling at different times can get different images</li><li>Deployments change without a planned release</li><li>You cannot tell which version is running</li></ul>
<pre>az acr build --registry myregistry --image inference-api:v1.2.0-{{.Run.ID}} .
# Kubernetes
image: myregistry.azurecr.io/inference-api:v1.2.0      # not :latest</pre>
<p>When a stable tag moves, the old image stays in the registry. If it has no other tag it is <b>untagged</b> and still uses storage.</p>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Stable tags are best for production</td><td>Use unique tags</td></tr><tr><td>The old image is deleted when a tag moves</td><td>It remains, untagged</td></tr></table>` },
{ id: "semver", title: "Semantic versioning", html: r`
<p>A version written as <b>MAJOR.MINOR.PATCH</b>, for example 1.4.2.</p><table><tr><th>Part</th><th>Increase when</th><th>From 1.4.2</th></tr><tr><td>MAJOR</td><td>Breaking change: users must change something</td><td>2.0.0</td></tr><tr><td>MINOR</td><td>New feature, old use still works</td><td>1.5.0</td></tr><tr><td>PATCH</td><td>Bug or security fix, same API</td><td>1.4.3</td></tr></table>
<p>When you increase a number, the numbers to its right go back to 0.</p>
<h3>Version tags that follow updates</h3><table><tr><th>Consumer uses</th><th>Receives</th></tr><tr><td>api:1</td><td>newest 1.x.x</td></tr><tr><td>api:1.1</td><td>newest 1.1.x</td></tr><tr><td>api:1.1.0</td><td>only 1.1.0</td></tr></table>
<pre>az acr build --registry myregistry --image api:1.1.0 --image api:1.1 --image api:1 .</pre>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A bug fix raises MINOR</td><td>It raises PATCH</td></tr><tr><td>2.0.0 is a safe automatic update from 1.x</td><td>MAJOR means breaking</td></tr></table>` },
{ id: "lock", title: "Locking images", html: r`
<p>A lock stops an image or a repository being deleted or changed. Use it for the version serving live traffic.</p><table><tr><th>Setting</th><th>Pull</th><th>Overwrite</th><th>Delete</th></tr><tr><td>Nothing locked</td><td>Yes</td><td>Yes</td><td>Yes</td></tr><tr><td>--write-enabled false</td><td>Yes</td><td>No</td><td>No</td></tr><tr><td>--delete-enabled false</td><td>Yes</td><td>Yes</td><td>No</td></tr><tr><td>--read-enabled false</td><td>No</td><td>(not a lock against change)</td><td>(not a lock against delete)</td></tr></table>
<pre>az acr repository update --name myregistry --image inference-api:v1.2.0 --write-enabled false      # one image
az acr repository update --name myregistry --repository inference-api --write-enabled false         # whole repository
az acr repository update --name myregistry --image inference-api:v1.2.0 --write-enabled true --delete-enabled true   # unlock</pre>
<p><code>--image</code> takes a tag or a digest. <code>--repository</code> takes a repository name. acr purge and retention policies leave delete-locked items alone, unless purge is given <code>--include-locked</code>.</p>
<h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>A namespace or second tag protects an image</td><td>Only a lock does</td></tr><tr><td>delete-enabled false also stops overwrite</td><td>It only stops deletion</td></tr><tr><td>A locked image cannot be pulled</td><td>It can, unless read is disabled</td></tr></table>` },
{ id: "purge", title: "Cleanup with acr purge", html: r`
<h3>Words you need first</h3>
<table><tr><th>Word</th><th>Plain meaning</th></tr>
<tr><td>Manifest</td><td>The image itself (its list of layers), identified by a digest</td></tr>
<tr><td>Tag</td><td>A name sticker on a manifest, such as v1.0.0</td></tr>
<tr><td>Untagged manifest</td><td>An image with no sticker left. It still uses storage</td></tr>
<tr><td>Purge</td><td>Delete old tags and images. It <b>cannot be undone</b></td></tr></table>
<p>Images become untagged when you push a new image with a tag that already exists: the tag moves and the old image is left without it.</p>

<h3>What acr purge is and how to run it</h3>
<p><code>acr purge</code> (preview) is not typed directly on your PC. It runs <b>inside Azure</b>, so you send it as text with <code>--cmd</code>.</p>
<pre>az acr run --registry myregistry --cmd "acr purge --filter 'inference-api:.*' --ago 30d --dry-run" /dev/null</pre>
<table><tr><th>Part</th><th>Meaning</th></tr>
<tr><td><code>az acr run</code></td><td>Run a command once in Azure</td></tr>
<tr><td><code>--registry myregistry</code></td><td>Which registry</td></tr>
<tr><td><code>--cmd "..."</code></td><td>The command to run there</td></tr>
<tr><td><code>--filter</code></td><td><b>Which</b> repositories and tags</td></tr>
<tr><td><code>--ago 30d</code></td><td><b>How old</b> they must be</td></tr>
<tr><td><code>--dry-run</code></td><td>Show only, delete nothing</td></tr>
<tr><td><code>/dev/null</code></td><td>No source files to upload</td></tr></table>

<h3>--filter: which repository and which tag</h3>
<p>Format: <code>'repository-pattern:tag-pattern'</code>. Both sides are <b>regular expressions</b> (regex), a small pattern language.</p>
<table><tr><th>Symbol</th><th>Meaning</th></tr>
<tr><td><code>.</code></td><td>any one character</td></tr>
<tr><td><code>.*</code></td><td>anything, any length (also empty)</td></tr>
<tr><td><code>.+</code></td><td>anything with at least one character</td></tr>
<tr><td><code>^</code></td><td>start of the text</td></tr>
<tr><td><code>$</code></td><td>end of the text</td></tr>
<tr><td><code>\.</code></td><td>a real dot</td></tr></table>
<table><tr><th>Filter</th><th>Selects</th></tr>
<tr><td><code>inference-api:.*</code></td><td>all tags in inference-api</td></tr>
<tr><td><code>inference-api:^1.*</code></td><td>tags that start with 1</td></tr>
<tr><td><code>inference-api:^dev-.*</code></td><td>tags that start with dev-</td></tr>
<tr><td><code>inference-api:^$</code></td><td>no tags at all (used to reach only untagged images, with --untagged)</td></tr>
<tr><td><code>.*/cache:.*</code></td><td>all tags in repositories ending in /cache</td></tr>
<tr><td><code>samples/.*:.*</code></td><td>all tags in repositories under samples/</td></tr>
<tr><td><code>.*:.*</code></td><td><b>everything</b> in the registry. Dangerous</td></tr></table>
<p>You can repeat the option: <code>--filter 'api:.*' --filter 'worker:.*'</code>. Put the filter in single quotes. Use <code>^</code> and <code>$</code> when you want an exact match.</p>

<h3>--ago: how old</h3>
<p>Selects items <b>last modified</b> more than this long ago. Units are <code>d</code> (days), <code>h</code> (hours) and <code>m</code> (minutes). There is no week, month or year unit.</p>
<table><tr><th>Value</th><th>Meaning</th></tr>
<tr><td><code>--ago 30d</code></td><td>older than 30 days</td></tr>
<tr><td><code>--ago 1.5h</code></td><td>older than 1 hour 30 minutes</td></tr>
<tr><td><code>--ago 2d3h6m</code></td><td>older than 2 days, 3 hours, 6 minutes</td></tr>
<tr><td><code>--ago 0d</code></td><td>any age, so <b>all</b> matches</td></tr></table>

<h3>The three modes (most important for the exam)</h3>
<table><tr><th>You write</th><th>Old matching tags</th><th>Old untagged images</th></tr>
<tr><td>neither option</td><td>Deleted</td><td>Kept</td></tr>
<tr><td><code>--untagged</code></td><td>Deleted</td><td>Deleted</td></tr>
<tr><td><code>--untagged-only</code></td><td>Kept</td><td>Deleted</td></tr></table>
<p><code>--untagged</code> means "untagged <b>too</b>". <code>--untagged-only</code> means "untagged and nothing else". With <code>--untagged-only</code>, <code>--filter</code> and <code>--ago</code> are optional; without a filter it checks all repositories.</p>

<h3>Worked example</h3>
<p>Repository inference-api contains:</p>
<table><tr><th>Item</th><th>Age</th><th>Note</th></tr>
<tr><td>tag v1.0.0</td><td>90 days</td><td></td></tr>
<tr><td>tag v1.1.0</td><td>45 days</td><td></td></tr>
<tr><td>tag v1.2.0</td><td>40 days</td><td>locked</td></tr>
<tr><td>tag v2.0.0</td><td>5 days</td><td></td></tr>
<tr><td>untagged image A</td><td>60 days</td><td></td></tr>
<tr><td>untagged image B</td><td>10 days</td><td></td></tr></table>
<table><tr><th>Options after --filter 'inference-api:.*'</th><th>Result</th></tr>
<tr><td><code>--ago 30d</code></td><td>Deletes tags v1.0.0 and v1.1.0</td></tr>
<tr><td><code>--ago 30d --untagged</code></td><td>Deletes those two tags and image A. The images that just lost their tags can go too; check with a dry run</td></tr>
<tr><td><code>--ago 30d --untagged-only</code></td><td>Deletes only image A</td></tr>
<tr><td><code>--ago 30d --keep 1</code></td><td>Of the two candidates, keeps the newer (v1.1.0) and deletes v1.0.0</td></tr></table>
<p>v1.2.0 survives because it is locked. v2.0.0 and image B survive because they are too new.</p>

<h3>--dry-run: always first</h3>
<p>It prints what <b>would</b> be deleted and deletes nothing.</p>
<ol>
<li>Write the command with <code>--dry-run</code>.</li>
<li>Read every repository, tag and manifest in the output. Check the two totals at the end (number of deleted tags and manifests; in a dry run nothing is really deleted).</li>
<li>If something important is listed, narrow the filter, raise <code>--ago</code> or lock that image.</li>
<li>When the list is right, run the same command without <code>--dry-run</code>.</li>
</ol>

<h3>Protecting images</h3>
<table><tr><th>Option</th><th>Effect</th></tr>
<tr><td>Locked image (<code>write-enabled</code> or <code>delete-enabled</code> false)</td><td>Skipped by purge</td></tr>
<tr><td><code>--include-locked</code></td><td>Unlocks and <b>deletes</b> locked matches. Very dangerous</td></tr>
<tr><td><code>--keep N</code></td><td>Keeps the newest N of the items that would be deleted, per repository</td></tr>
<tr><td><code>--min-tags N</code></td><td>Protects the newest N matching tags from age-based deletion (needs <code>--ago</code>)</td></tr>
<tr><td><code>--max-tags N</code></td><td>Deletes matching tags beyond the newest N, whatever their age</td></tr>
<tr><td><code>--min-untagged-manifests N</code></td><td>Same as min-tags, for untagged images</td></tr>
<tr><td><code>--max-untagged-manifests N</code></td><td>Same as max-tags, for untagged images</td></tr></table>
<p><code>--keep</code> cannot be combined with any min or max option.</p>

<h3>Large cleanups</h3>
<p>The time limit is 600 seconds for <code>az acr run</code> and 3600 seconds for a scheduled task. If it runs out, only part is deleted. Raise it with <code>--timeout</code>, which belongs to <code>az acr run</code>, not to purge. <code>--concurrency N</code> sets how many deletions run at once.</p>
<pre>az acr run --registry myregistry --timeout 3600 \
  --cmd "acr purge --filter 'inference-api:.*' --untagged-only --ago 7d" /dev/null</pre>

<h3>Run it automatically</h3>
<pre># every Sunday at 01:00 UTC (07:00 in Dhaka)
az acr task create --registry myregistry --name weekly-cleanup \
  --cmd "acr purge --filter 'inference-api:.*' --untagged-only --ago 7d" \
  --schedule "0 1 * * Sun" \
  --context /dev/null

az acr task run       --registry myregistry --name weekly-cleanup   # run now (really deletes)
az acr task list-runs --registry myregistry --name weekly-cleanup --output table</pre><div class="warn"><h3>Correction to the module</h3>
<p>The module says <code>acr purge --filter 'inference-api:.*' --untagged --ago 30d</code> removes untagged images. It also deletes <b>every unlocked tag</b> older than 30 days. The weekly <code>'.*:.*'</code> example does that across the whole registry. To remove only untagged images, use <code>--untagged-only</code>.</p></div><h3>Exam memory list</h3>
<ul>
<li>Test safely: <b>--dry-run</b></li>
<li>Untagged only: <b>--untagged-only</b></li>
<li>Tags and untagged: <b>--untagged</b></li>
<li>Age: <b>--ago</b>. Which items: <b>--filter repo:tag</b></li>
<li>Run once: <b>az acr run</b>. Repeat: <b>az acr task create --schedule</b></li>
<li>No source files: <b>/dev/null</b></li>
</ul>` },
{ id: "retention", title: "Retention policy", html: r`
<h3>Retention policy: the no-command alternative</h3>
<p>A setting on the registry that removes untagged images automatically.</p>
<pre>az acr config retention update --registry myregistry --status enabled --days 30 --type UntaggedManifests
az acr config retention show   --registry myregistry</pre>
<table><tr><th></th><th>acr purge</th><th>Retention policy</th></tr>
<tr><td>Deletes tags</td><td>Yes</td><td>No</td></tr>
<tr><td>Choose repositories</td><td>Yes, with --filter</td><td>No, whole registry</td></tr>
<tr><td>Tier</td><td>Not limited to Premium</td><td>Premium only (preview)</td></tr>
<tr><td>Older untagged images</td><td>Can delete them</td><td>Only images untagged after you enable it</td></tr></table>
<p>The default is 7 days.</p><h3>Wrong ideas the exam may offer</h3><table><tr><th>Wrong idea</th><th>Truth</th></tr><tr><td>Retention works on Basic</td><td>Premium only</td></tr><tr><td>It removes old tagged images</td><td>Only untagged manifests</td></tr><tr><td>It cleans images untagged before you enabled it</td><td>Only those untagged afterwards</td></tr></table>` },
{ id: "tips", title: "Corrections and last-minute memory list", html: r`
<ul><li>Exact same image everywhere: <b>digest</b></li><li>No Docker on the machine: <b>az acr build</b></li><li>Patch in base image: <b>base image trigger</b></li><li>Stop delete and overwrite: <b>write-enabled false</b></li><li>Regions or private endpoint: <b>Premium</b></li><li>Trace to source: <b>Git commit SHA tag</b></li><li>Untagged only: <b>--untagged-only</b></li></ul>
<h3>Where the module needs care</h3><ul><li>Its acr purge example with --untagged also deletes tags.</li><li>Its YAML example pushes before testing.</li><li>Docker Content Trust is being retired.</li></ul>` },
];
const topicMap = {
  intro: "c10",
  tiers: "c07 c08 c09 c11 k01",
  hierarchy: "c01 c02 c03 c15 x04",
  artifacts: "c04 c05 c06 c12 c13 c14 k03",
  access: "x01 x02 x03",
  build: "t01 t02 t03 t05 t20 t23 t24",
  context: "t04 t18",
  cache: "t19",
  run: "t12 t13 t17",
  source: "t07 t08 t09",
  baseimage: "t06 t21 t22 k02",
  schedule: "t10 t11 t25",
  multistep: "t14 t15 t16",
  tagging: "g01 g07 g08 g20 g21 g23",
  semver: "g02 g03 g04 g05 g06",
  lock: "g09 g10 g11 g12 g22 k04",
  purge: "g13 g14 g15 g16 g17 p01 p02 p03 p04 p05 p06 p07",
  retention: "g18 g19",
};

const U1 = "Registry concepts", U2 = "ACR Tasks", U3 = "Tagging and lifecycle";
const s = (id, unit, q, options, exp, code) => ({ id, unit, type: "single", q, options, answer: 0, exp, code });
const m = (id, unit, q, right, wrong, exp, code) => ({ id, unit, type: "multi", q, options: right.concat(wrong), answer: right.map((_, i) => i), exp, code });
const yn = (id, unit, q, statements, exp, code) => ({ id, unit, type: "yesno", q, statements, exp, code });
const dd = (id, unit, q, code, blanks, exp) => ({ id, unit, type: "dropdown", q, code, blanks: blanks.map(o => ({ options: o, answer: 0 })), exp });
const ord = (id, unit, q, items, exp) => ({ id, unit, type: "order", q, items, exp });

/* For s(): the FIRST option is the correct one. For dd(): the FIRST choice of each blank is correct.
   The app shuffles everything on screen. */
const questions = [
// ---------- Registry concepts ----------
s("c01",U1,"What is the login server of a registry named contosoinference?",["contosoinference.azurecr.io","contosoinference.azure.com","azurecr.io/contosoinference","contosoinference.docker.io"],"The format is <registry-name>.azurecr.io."),
s("c02",U1,"Which ACR level holds all versions of an image that share one name?",["Repository","Registry","Manifest","Layer"],"A repository is a collection of images with the same name and different tags."),
s("c03",U1,"You want to separate production and staging images inside one registry. What should you use?",["Repository namespaces with forward slashes","A second tag named production","A separate manifest per environment","Geo-replication"],"Names such as production/inference-api and staging/inference-api group repositories and help access control."),
s("c04",U1,"Which identifier never changes after an image is pushed?",["Manifest digest","Tag","Repository name","The latest tag"],"The SHA-256 digest is immutable. Tags can move."),
s("c05",U1,"Ten images share the same python:3.11 base layers. How does ACR store those layers?",["Once, and all ten images reference them","Ten times, one copy per repository","Once per tag","Only in Premium registries are they shared"],"Layers are content-addressed, so identical layers are stored once."),
s("c06",U1,"Which reference pulls an exact image even if its tag is pushed again?",["myregistry.azurecr.io/api@sha256:<hash>","myregistry.azurecr.io/api:latest","myregistry.azurecr.io/api:v1","myregistry.azurecr.io/api:stable"],"Digest addressing uses repository@sha256:hash."),
s("c07",U1,"Your AI service runs in three Azure regions and pulls are slow in two of them. What should you do?",["Use Premium and enable geo-replication","Use Standard and add namespaces","Lock the images","Add one tag per region"],"Geo-replication is a Premium feature that keeps images close to deployments."),
s("c08",U1,"The registry must be reachable only through a private endpoint. Which is the lowest tier that works?",["Premium","Basic","Standard","Any tier"],"Private endpoints need Premium."),
s("c09",U1,"Which tier suits learning and development at the lowest cost?",["Basic","Standard","Premium","Free"],"Basic is intended for development and learning. ACR tiers are Basic, Standard and Premium."),
m("c10",U1,"Which content can ACR store? Choose three.",["Docker images","Helm charts","OCI artifacts"],["Virtual machine disks in use","Azure SQL databases"],"ACR stores container images, Helm charts and other OCI artifacts."),
m("c11",U1,"Which features require the Premium tier? Choose two.",["Geo-replication","Private endpoints"],["Running az acr build","Repository namespaces","Pushing images by tag"],"Most developer workflows work on every tier."),
s("c12",U1,"You push an image without specifying a tag. Which tag is applied?",["latest","v1","The image digest","No image can be pushed without a tag"],"Docker uses latest by default."),
yn("c13",U1,"For each statement about tags and digests, choose Yes or No.",[["One image can have several tags.",true],["A tag always points to the same image.",false],["A digest changes when you add a new tag to the image.",false]],"Tags are movable labels. The digest identifies the manifest content."),
s("c14",U1,"Which object lists the layers and configuration that make up an image?",["Manifest","Tag","Repository","Namespace"],"The manifest describes the artifact's structure."),
ord("c15",U1,"Arrange from the top of the ACR hierarchy to the lowest.",["Registry","Repository","Artifact (tag and manifest)","Layer"],"A registry holds repositories, which hold artifacts made of layers."),

// ---------- ACR Tasks ----------
s("t01",U2,"Developers get different results from local builds. You need builds in a controlled environment with no persistent automation. What should you use?",["ACR Tasks quick task (az acr build)","Geo-replication","Repository namespaces","Image locking"],"A quick task builds in Azure and pushes the result."),
dd("t02",U2,"Complete the command to build the current folder in Azure and push it.",r`az acr [[1]] --registry myregistry [[2]] inference-api:v1.0.0 [[3]]`,[["build","push","import"],["--image","--name","--repository"],[".","/dev/null","latest"]],"az acr build --registry <name> --image <repo:tag> <context>."),
s("t03",U2,"What does the final period in this command mean?",["The current directory is the build context","Build the latest tag","Do not push the image","Use the default registry"],"The context is where ACR gets the source files.",r`az acr build --registry myregistry --image api:v1 .`),
m("t04",U2,"Which can be used as a build context? Choose three.",["A local directory","A Git repository URL","A remote tarball URL"],["A running container","An Azure Key Vault secret"],"The module lists local folders, Git repositories and remote tarballs."),
s("t05",U2,"You run this command. What happens?",["ACR builds from the GitHub repository and pushes api:v1; no local clone is needed","It only clones the repository to your computer","It creates a commit trigger","It fails because quick tasks need local files"],"A Git URL is a valid context for az acr build.",r`az acr build --registry myregistry --image api:v1 \
  https://github.com/myorg/api.git`),
s("t06",U2,"Your application image must rebuild when a patched PyTorch base image is published. Which trigger do you need?",["Base image update trigger","Source code commit trigger","Scheduled trigger","Manual quick task"],"ACR Tasks tracks the image in the FROM statement."),
s("t07",U2,"A build must start every time code is committed to main. Which command creates this?",["az acr task create with a Git --context and --git-access-token","az acr build with a local context","az acr run with /dev/null","az acr repository update"],"A source code trigger is part of a saved task."),
dd("t08",U2,"Complete the task so each triggered build from main gets a unique tag.",r`az acr task create --registry myregistry --name build-api \
  --image api:[[1]] \
  --context https://github.com/myorg/api.git[[2]] \
  --file Dockerfile [[3]] $PAT`,[["{{.Run.ID}}","latest","stable"],["#main","@main","?branch=main"],["--git-access-token","--password","--secret"]],"The branch follows # in the context URL."),
s("t09",U2,"Where should the Git personal access token be kept?",["Azure Key Vault","In the Dockerfile","In the repository README","Hard-coded in the pipeline script"],"Never commit or hard-code tokens."),
s("t10",U2,"Which cron expression runs a task every day at midnight UTC?",["0 0 * * *","0 0 * * 0","* 0 * * *","24 * * * *"],"Fields are minute, hour, day of month, month, day of week."),
s("t11",U2,"What does the schedule 0 0 * * 0 mean?",["Every Sunday at 00:00 UTC","Every day at 00:00 UTC","Every hour","On the first day of each month"],"Day of week 0 is Sunday."),
s("t12",U2,"What does /dev/null mean at the end of this command?",["No source files are needed","Discard the output","Delete the image after the run","Build an empty image"],"You are running an existing image, so there is nothing to upload.",r`az acr run --registry myregistry \
  --cmd 'inference-api:v1.0.0 python --version' /dev/null`),
s("t13",U2,"You want to check that Python is available in an image already in the registry, without pulling it locally. What should you use?",["az acr run","az acr build","az acr task logs","docker inspect"],"az acr run executes a command in a container from the image, in Azure."),
s("t14",U2,"You need one workflow that builds, tests and then pushes an image inside ACR. What should you use?",["A multi-step task defined in YAML","Three scheduled triggers","Geo-replication","A retention policy"],"Multi-step tasks run dependent steps in sequence."),
s("t15",U2,"An image must reach the registry only if its tests pass. Which step order is correct?",["build, cmd (tests), push","build, push, cmd (tests)","push, build, cmd (tests)","cmd (tests), build, push"],"A failed step stops the run, so push must come after the test. The module's own example pushes first."),
dd("t16",U2,"Complete the multi-step task file.",r`version: v1.1.0
steps:
  - [[1]]: -t {{.Run.Registry}}/api:{{.Run.ID}} .
  - [[2]]: {{.Run.Registry}}/api:{{.Run.ID}} python -m pytest tests/
  - [[3]]:
    - {{.Run.Registry}}/api:{{.Run.ID}}`,[["build","run","docker"],["cmd","test","exec"],["push","publish","upload"]],"The step types are build, cmd and push."),
s("t17",U2,"A build task failed. Which command shows its output?",["az acr task logs --registry myregistry","az acr repository show --name myregistry","az acr check-health","az acr task show-logs-url"],"Use az acr task logs to diagnose builds."),
s("t18",U2,"Builds are slow because a large data folder is uploaded each time. What should you do?",["Add the folder to .dockerignore","Use a Premium tag","Lock the repository","Add --no-logs"],".dockerignore keeps unneeded files out of the context."),
s("t19",U2,"How should you order Dockerfile instructions to use the layer cache well?",["Put frequently changing instructions near the end","Put frequently changing instructions first","Use one instruction for everything","Order has no effect"],"A changed layer invalidates the layers after it."),
s("t20",U2,"Edge devices use ARM64. Which statement is correct?",["ACR Tasks can build for ARM64 in the cloud","You must build on an ARM64 device","ACR stores only AMD64 images","Only Windows images support ARM64"],"ACR Tasks supports multiple platforms.",r`az acr build --registry myregistry --image api:arm --platform linux/arm64 .`),
yn("t21",U2,"For each statement about base image triggers, choose Yes or No.",[["az acr task create enables the base image trigger by default.",true],["A base image in public Docker Hub can be tracked.",true],["In a multi-stage Dockerfile, updates to build-stage images trigger a rebuild.",false]],"Only the runtime base image is tracked."),
s("t22",U2,"You created a task with a base image trigger but it has never run. The base image is updated and nothing happens. What should you do first?",["Run the task once with az acr task run","Upgrade to Premium","Enable geo-replication","Add a latest tag to your application image"],"ACR learns the dependency when the task builds the image."),
m("t23",U2,"Which are benefits of ACR Tasks? Choose two.",["No local Docker installation is needed","Every build runs in a controlled cloud environment"],["Source code is never required","Images are locked automatically"],"These solve the workstation consistency problem."),
ord("t24",U2,"Arrange what happens during az acr build with a local context.",["The local context is packed and uploaded","ACR builds the image from the Dockerfile","ACR pushes the image to the repository","The image is available to pull"],"It is like docker build and docker push, run in Azure."),
s("t25",U2,"You want builds that pick up new dependency versions every night, even without commits. Which trigger fits?",["Scheduled trigger","Pull request trigger","Commit trigger","Base image trigger"],"Schedules run regardless of code or base image changes."),

// ---------- Tagging and lifecycle ----------
s("g01",U3,"Production must allow traceability to source code and rollback to any release. Which tags should you use?",["Unique tags containing the Git commit SHA","Stable tags v1 and v2","Only latest","A stable tag named production"],"A unique SHA tag is never reused and points to the code."),
s("g02",U3,"Under semantic versioning, you make a breaking API change to 1.4.2. What is the new version?",["2.0.0","1.5.0","1.4.3","2.4.2"],"A breaking change increments MAJOR and resets the others."),
s("g03",U3,"You add a backward-compatible model endpoint to 1.0.1. What is the new version?",["1.1.0","2.0.0","1.0.2","1.1.1"],"New compatible features increment MINOR."),
s("g04",U3,"You fix a security bug without changing the API in 3.2.5. What is the new version?",["3.2.6","3.3.0","4.0.0","3.2.5.1"],"Fixes increment PATCH."),
s("g05",U3,"A consumer wants all compatible 1.x updates automatically. Which reference should they use?",["inference-api:1","inference-api:1.1","inference-api:1.1.0","inference-api@sha256:<hash>"],"The stable major tag moves to the latest 1.x.x."),
s("g06",U3,"A consumer wants patch updates for 1.1 only. Which tag?",["inference-api:1.1","inference-api:1","inference-api:latest","inference-api:2"],"The 1.1 stable tag follows the latest 1.1.x."),
m("g07",U3,"Why is latest risky in production? Choose two.",["Nodes may pull different images at different times","It is hard to know which version is running"],["ACR deletes latest after 7 days","latest images cannot be locked"],"latest is just a mutable tag."),
s("g08",U3,"A stable tag is pushed with a new image. What happens to the previous image?",["It stays in the registry but becomes untagged if it has no other tag","It is deleted immediately","It keeps the same tag too","It is renamed to latest"],"Untagged manifests still use storage."),
s("g09",U3,"Which command prevents both deletion and overwrite of inference-api:v1.2.0?",["--write-enabled false","--delete-enabled false","--read-enabled false","--list-enabled false"],"write-enabled false blocks updates and deletion.",r`az acr repository update --name myregistry \
  --image inference-api:v1.2.0 <option>`),
s("g10",U3,"An image must never be deleted, but updates to it must remain possible. Which settings?",["--delete-enabled false --write-enabled true","--write-enabled false","--read-enabled false","--delete-enabled true --write-enabled false"],"delete-enabled controls deletion only."),
s("g11",U3,"A vulnerable image must not be pulled, but you want to keep it for investigation. Which setting?",["--read-enabled false","--write-enabled false","--delete-enabled false","--list-enabled false"],"Disabling read stops pulls."),
dd("g12",U3,"Lock a whole repository against changes.",r`az acr [[1]] update --name myregistry \
  [[2]] inference-api [[3]] false`,[["repository","registry","task"],["--repository","--image","--namespace"],["--write-enabled","--read-enabled","--admin-enabled"]],"Use --repository for a repository and --image for one tag or digest."),
s("g13",U3,"You must remove only untagged manifests older than 30 days and keep every tagged image. Which command text is safe?",["acr purge --filter 'api:.*' --untagged-only --ago 30d","acr purge --filter 'api:.*' --untagged --ago 30d","acr purge --filter 'api:.*' --ago 30d","acr purge --filter '.*:.*' --untagged --ago 30d"],"--untagged also deletes matching tags. Only --untagged-only leaves tags alone."),
s("g14",U3,"What does this command delete?",["Matching tags older than 30 days, and untagged manifests","Only untagged manifests","Only tags, never manifests","Nothing, because it is a preview"],"--untagged is in addition to tag deletion.",r`acr purge --filter 'inference-api:.*' --untagged --ago 30d`),
s("g15",U3,"Which option shows what purge would delete without deleting anything?",["--dry-run","--what-if","--preview","--keep"],"Run with --dry-run first."),
s("g16",U3,"You want purge to always retain the 5 most recent matching tags. Which option?",["--keep 5","--ago 5","--min-age 5","--latest 5"],"--keep retains the newest N candidates per repository."),
dd("g17",U3,"Schedule a weekly cleanup of untagged manifests only.",r`az acr task create --registry myregistry --name cleanup \
  --cmd "acr purge --filter '.*:.*' [[1]] --ago 7d" \
  --schedule "[[2]]" \
  --context [[3]]`,[["--untagged-only","--untagged","--include-locked"],["0 0 * * 0","0 0 * * *","0 * * * *"],["/dev/null",".","Dockerfile"]],"A purge task needs no source context."),
s("g18",U3,"You want automatic removal of untagged manifests with one registry-wide setting and no tasks. What do you need?",["A retention policy on a Premium registry","A retention policy on a Basic registry","Image locking","A base image trigger"],"Retention policies are a Premium (preview) feature."),
yn("g19",U3,"A retention policy of 30 days is enabled today. Choose Yes or No.",[["Manifests that were already untagged yesterday are removed by it.",false],["Tagged images older than 30 days are removed by it.",false],["A manifest with delete-enabled set to false is kept.",true]],"It applies to manifests untagged after it was enabled.",r`az acr config retention update --registry myregistry \
  --status enabled --days 30 --type UntaggedManifests`),
s("g20",U3,"Which tag best gives the version, the pipeline run and the source commit?",["v1.2.0-build4567-abc123f","v1.2.0","20260102-143022","build-4567"],"A combined tag carries all three."),
s("g21",U3,"Which run variable gives each ACR task build a unique value?",["{{.Run.ID}}","{{.Run.Registry}}","$PAT","{{.Build.Number}}"],"{{.Run.Registry}} is the registry login server, not a unique ID."),
yn("g22",U3,"An image is locked with write-enabled false. Choose Yes or No.",[["It can still be pulled.",true],["A push with the same tag succeeds.",false],["acr purge without --include-locked skips it.",true]],"Write lock blocks change and deletion, not reading."),
s("g23",U3,"Where are stable tags the recommended choice?",["Base images that receive security updates","Production Kubernetes manifests","Audit records","Rollback targets"],"Stable tags let patches flow to dependent builds."),

// ---------- acr purge ----------
s("p01",U3,"Which filter selects only tags that start with dev- in the api repository?",["api:^dev-.*","api:.*","^dev-.*:api","api:dev$"],"The format is repository:tag. ^ marks the start of the tag."),
s("p02",U3,"Which value is a valid way to say older than 2 days and 3 hours?",["--ago 2d3h","--ago 2w","--ago 1y","--ago 2days3hours"],"--ago uses d, h and m."),
s("p03",U3,"A large on-demand purge stops after deleting only part of the images. What should you change?",["Add --timeout with a larger value to az acr run","Add --dry-run","Add --include-locked","Change --ago to 0d"],"The default limit for az acr run is 600 seconds."),
s("p04",U3,"Tags v1 (90 days), v2 (45 days) and v3 (5 days) are unlocked. Which tags does this delete?",["v1","v1 and v2","v2","None"],"v1 and v2 are candidates; --keep 1 retains the newer one, v2. v3 is too new.",r`acr purge --filter 'api:.*' --ago 30d --keep 1`),
s("p05",U3,"What is the effect of --include-locked?",["Locked matches are unlocked and deleted","Locked items are listed but kept","It locks every matching image","It shows the output without deleting"],"It overrides the lock."),
yn("p06",U3,"For each statement about acr purge, choose Yes or No.",[["--dry-run deletes nothing.",true],["--untagged leaves all tags in place.",false],["--untagged-only can run without --filter.",true]],"--untagged deletes tags as well; --untagged-only does not."),
ord("p07",U3,"Arrange the safe way to introduce a cleanup job.",["Write the purge command with --dry-run","Review the listed tags and manifests","Run it without --dry-run","Schedule it with az acr task create"],"Check before deleting, and verify before automating."),

// ---------- Beyond this module (likely exam neighbours) ----------
...[
s("x01",U1,"An Azure service must pull images from ACR without stored passwords, with the least privilege. What should you use? (classic RBAC registry)",["A managed identity with the AcrPull role","The admin account","A managed identity with the Owner role","Anonymous pull"],"Managed identity plus AcrPull avoids secrets and grants pull only."),
s("x02",U1,"Which command signs your local Docker client in to a registry using your Azure login?",["az acr login --name myregistry","az acr build --login","docker login azure","az login --registry myregistry"],"az acr login is used before docker push or pull."),
s("x03",U1,"You need to copy a public image into your registry without pulling it to your computer. Which command?",["az acr import","az acr build","docker save","az acr replication create"],"az acr import copies between registries in Azure.",r`az acr import --name myregistry \
  --source docker.io/library/nginx:latest --image nginx:latest`),
s("x04",U3,"Which command lists the tags of a repository?",["az acr repository show-tags","az acr repository list","az acr task list","az acr list"],"repository list shows repositories; show-tags shows tags.",r`az acr repository show-tags --name myregistry --repository inference-api`),
].map(q => Object.assign(q, { beyond: true })),

// ---------- Case study ----------
...[
s("k01",U1,"Which registry tier should Contoso choose?",["Premium","Standard","Basic","Either Basic or Standard"],"Regional replicas and private endpoints both need Premium."),
s("k02",U2,"How should Contoso meet the automatic rebuild requirement for base image patches?",["A task with a base image trigger","A nightly az acr build from a laptop","A retention policy","Geo-replication"],"The base image trigger reacts to the base image change."),
s("k03",U1,"How should the Kubernetes manifests reference the image to meet the identical-image requirement?",["By digest","By the latest tag","By the major version tag","By repository name only"],"Only the digest is immutable."),
s("k04",U3,"How should Contoso protect the release that is serving traffic?",["Set write-enabled to false on it","Add a second tag","Use a namespace","Enable anonymous pull"],"The write lock stops delete and overwrite."),
].map(q => Object.assign(q, { caseId: "contoso" })),
];

Object.entries(topicMap).forEach(([t, ids]) => ids.split(" ").forEach(id => { const q = questions.find(x => x.id === id); if (q) q.topic = t; }));

window.AI200.addModule({
  id: "01-acr",
  title: "Module 1: Store and manage containers in Azure Container Registry",
  domain: "containers",
  added: "2026-12-22",
  topics,
  cases: { contoso: "Case study: Contoso runs an inference API on Azure Kubernetes Service in three regions. Requirements: (1) images are pulled from a nearby region; (2) the registry is reachable only through private endpoints; (3) application images rebuild when the PyTorch base image is patched; (4) every node runs an identical image; (5) the release serving traffic cannot be deleted or overwritten." },
  questions
});
})();
