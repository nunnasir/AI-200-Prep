(function () {
const r = String.raw;

const notes = r`
<h2>1. The big picture</h2>
<p>Azure Container Registry (ACR) is a managed <b>private</b> registry for container images, Helm charts and OCI artifacts. It replaces "build on my laptop and push" with central storage, cloud builds and traceable versions.</p>

<h2>2. Tiers</h2>
<table><tr><th>Feature</th><th>Basic</th><th>Standard</th><th>Premium</th></tr>
<tr><td>Included storage (GiB)</td><td>10</td><td>100</td><td>500</td></tr>
<tr><td>Anonymous pull</td><td>No</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Geo-replication</td><td>No</td><td>No</td><td>Yes</td></tr>
<tr><td>Private endpoints</td><td>No</td><td>No</td><td>Yes</td></tr>
<tr><td>Retention policy (untagged)</td><td>No</td><td>No</td><td>Yes (preview)</td></tr>
<tr><td>Content trust</td><td>No</td><td>No</td><td>Yes (being retired)</td></tr></table>

<h2>3. Hierarchy</h2>
<pre>Registry     contosoinference.azurecr.io     access control, geo-replication, policies
 └ Repository production/inference-api        same name, many tags; "/" gives namespaces
    └ Artifact  :v1.2.0                       tags + manifest + layers</pre>
<ul>
<li><b>Tag</b>: readable and <b>mutable</b>. One image can have many tags. No tag given means <code>latest</code>.</li>
<li><b>Layer</b>: a filesystem change from a Dockerfile instruction. Content-addressed, so shared layers are stored once.</li>
<li><b>Manifest</b>: lists layers and configuration. Identified by a <b>SHA-256 digest</b>, which is <b>immutable</b>.</li>
</ul>
<pre>docker push myregistry.azurecr.io/inference-api:v1.2.0      # by tag
docker pull myregistry.azurecr.io/inference-api@sha256:...  # by digest</pre>

<h2>4. ACR Tasks</h2>
<p>Builds run in Azure, so no local Docker is needed. Windows, Linux and ARM are supported.</p>
<table><tr><th>Need</th><th>Command</th></tr>
<tr><td>One-off build and push</td><td><code>az acr build</code></td></tr>
<tr><td>Run a command or image once</td><td><code>az acr run</code></td></tr>
<tr><td>Saved, triggered or scheduled task</td><td><code>az acr task create</code></td></tr>
<tr><td>Start a saved task by hand</td><td><code>az acr task run</code></td></tr>
<tr><td>Read build logs</td><td><code>az acr task logs</code></td></tr></table>
<p><b>Build context</b> can be a local folder (<code>.</code>), a Git repository, or a remote tarball. <code>/dev/null</code> means no source files.</p>
<pre>az acr build --registry myregistry --image inference-api:v1.0.0 .

az acr task create --registry myregistry --name build-inference-api \
  --image inference-api:{{.Run.ID}} \
  --context https://github.com/myorg/inference-api.git#main \
  --file Dockerfile --git-access-token $PAT</pre>
<h3>Triggers</h3>
<ul>
<li><b>Source code</b>: commit or pull request in GitHub or Azure DevOps. Needs a token (keep it in Key Vault).</li>
<li><b>Base image</b>: rebuilds when the image in <code>FROM</code> changes. On by default for <code>az acr task create</code>.</li>
<li><b>Schedule</b>: cron, in UTC. <code>"0 0 * * *"</code> is daily at midnight, <code>"0 0 * * 0"</code> weekly on Sunday.</li>
</ul>
<h3>Multi-step task (YAML)</h3>
<p>Build, test, then push, so a failed test stops the image reaching the registry:</p>
<pre>version: v1.1.0
steps:
  - build: -t {{.Run.Registry}}/inference-api:{{.Run.ID}} .
  - cmd: {{.Run.Registry}}/inference-api:{{.Run.ID}} python -m pytest tests/
  - push:
    - {{.Run.Registry}}/inference-api:{{.Run.ID}}</pre>

<h3>Schedule triggers: cron in detail</h3>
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
az acr task list-runs    --registry myregistry --name nightly-build --output table   # TRIGGER shows Timer or Manual</pre>

<h3>Behind the scenes: az acr build</h3>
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

<h2>5. Tagging and versioning</h2>
<table><tr><th></th><th>Stable tag (1, 1.1, latest)</th><th>Unique tag (1.1.0-build456, commit SHA)</th></tr>
<tr><td>Reused?</td><td>Yes</td><td>Never</td></tr>
<tr><td>Use for</td><td>Base images, development</td><td>Production, audit, rollback</td></tr></table>
<p><b>Semantic versioning</b> is MAJOR (breaking change) . MINOR (compatible feature) . PATCH (fix).</p>
<p>Unique tag patterns: build ID, Git commit SHA, timestamp, or all combined: <code>v1.2.0-build4567-abc123f</code>.</p>

<h2>6. Locking</h2>
<table><tr><th>Setting</th><th>Effect</th></tr>
<tr><td><code>--write-enabled false</code></td><td>No overwrite and no delete</td></tr>
<tr><td><code>--delete-enabled false</code></td><td>No delete, but can still be updated</td></tr>
<tr><td><code>--read-enabled false</code></td><td>No pull</td></tr></table>
<pre>az acr repository update --name myregistry \
  --image inference-api:v1.2.0 --write-enabled false</pre>

<h2>7. Cleanup: acr purge from zero</h2>

<h3>7.1 Words you need first</h3>
<table><tr><th>Word</th><th>Plain meaning</th></tr>
<tr><td>Manifest</td><td>The image itself (its list of layers), identified by a digest</td></tr>
<tr><td>Tag</td><td>A name sticker on a manifest, such as v1.0.0</td></tr>
<tr><td>Untagged manifest</td><td>An image with no sticker left. It still uses storage</td></tr>
<tr><td>Purge</td><td>Delete old tags and images. It <b>cannot be undone</b></td></tr></table>
<p>Images become untagged when you push a new image with a tag that already exists: the tag moves and the old image is left without it.</p>

<h3>7.2 What acr purge is and how to run it</h3>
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

<h3>7.3 --filter: which repository and which tag</h3>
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

<h3>7.4 --ago: how old</h3>
<p>Selects items <b>last modified</b> more than this long ago. Units are <code>d</code> (days), <code>h</code> (hours) and <code>m</code> (minutes). There is no week, month or year unit.</p>
<table><tr><th>Value</th><th>Meaning</th></tr>
<tr><td><code>--ago 30d</code></td><td>older than 30 days</td></tr>
<tr><td><code>--ago 1.5h</code></td><td>older than 1 hour 30 minutes</td></tr>
<tr><td><code>--ago 2d3h6m</code></td><td>older than 2 days, 3 hours, 6 minutes</td></tr>
<tr><td><code>--ago 0d</code></td><td>any age, so <b>all</b> matches</td></tr></table>

<h3>7.5 The three modes (most important for the exam)</h3>
<table><tr><th>You write</th><th>Old matching tags</th><th>Old untagged images</th></tr>
<tr><td>neither option</td><td>Deleted</td><td>Kept</td></tr>
<tr><td><code>--untagged</code></td><td>Deleted</td><td>Deleted</td></tr>
<tr><td><code>--untagged-only</code></td><td>Kept</td><td>Deleted</td></tr></table>
<p><code>--untagged</code> means "untagged <b>too</b>". <code>--untagged-only</code> means "untagged and nothing else". With <code>--untagged-only</code>, <code>--filter</code> and <code>--ago</code> are optional; without a filter it checks all repositories.</p>

<h3>7.6 Worked example</h3>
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

<h3>7.7 --dry-run: always first</h3>
<p>It prints what <b>would</b> be deleted and deletes nothing.</p>
<ol>
<li>Write the command with <code>--dry-run</code>.</li>
<li>Read every repository, tag and manifest in the output. Check the two totals at the end (number of deleted tags and manifests; in a dry run nothing is really deleted).</li>
<li>If something important is listed, narrow the filter, raise <code>--ago</code> or lock that image.</li>
<li>When the list is right, run the same command without <code>--dry-run</code>.</li>
</ol>

<h3>7.8 Protecting images</h3>
<table><tr><th>Option</th><th>Effect</th></tr>
<tr><td>Locked image (<code>write-enabled</code> or <code>delete-enabled</code> false)</td><td>Skipped by purge</td></tr>
<tr><td><code>--include-locked</code></td><td>Unlocks and <b>deletes</b> locked matches. Very dangerous</td></tr>
<tr><td><code>--keep N</code></td><td>Keeps the newest N of the items that would be deleted, per repository</td></tr>
<tr><td><code>--min-tags N</code></td><td>Protects the newest N matching tags from age-based deletion (needs <code>--ago</code>)</td></tr>
<tr><td><code>--max-tags N</code></td><td>Deletes matching tags beyond the newest N, whatever their age</td></tr>
<tr><td><code>--min-untagged-manifests N</code></td><td>Same as min-tags, for untagged images</td></tr>
<tr><td><code>--max-untagged-manifests N</code></td><td>Same as max-tags, for untagged images</td></tr></table>
<p><code>--keep</code> cannot be combined with any min or max option.</p>

<h3>7.9 Large cleanups</h3>
<p>The time limit is 600 seconds for <code>az acr run</code> and 3600 seconds for a scheduled task. If it runs out, only part is deleted. Raise it with <code>--timeout</code>, which belongs to <code>az acr run</code>, not to purge. <code>--concurrency N</code> sets how many deletions run at once.</p>
<pre>az acr run --registry myregistry --timeout 3600 \
  --cmd "acr purge --filter 'inference-api:.*' --untagged-only --ago 7d" /dev/null</pre>

<h3>7.10 Run it automatically</h3>
<pre># every Sunday at 01:00 UTC (07:00 in Dhaka)
az acr task create --registry myregistry --name weekly-cleanup \
  --cmd "acr purge --filter 'inference-api:.*' --untagged-only --ago 7d" \
  --schedule "0 1 * * Sun" \
  --context /dev/null

az acr task run       --registry myregistry --name weekly-cleanup   # run now (really deletes)
az acr task list-runs --registry myregistry --name weekly-cleanup --output table</pre>

<h3>7.11 Retention policy: the no-command alternative</h3>
<p>A setting on the registry that removes untagged images automatically.</p>
<pre>az acr config retention update --registry myregistry --status enabled --days 30 --type UntaggedManifests
az acr config retention show   --registry myregistry</pre>
<table><tr><th></th><th>acr purge</th><th>Retention policy</th></tr>
<tr><td>Deletes tags</td><td>Yes</td><td>No</td></tr>
<tr><td>Choose repositories</td><td>Yes, with --filter</td><td>No, whole registry</td></tr>
<tr><td>Tier</td><td>Not limited to Premium</td><td>Premium only (preview)</td></tr>
<tr><td>Older untagged images</td><td>Can delete them</td><td>Only images untagged after you enable it</td></tr></table>
<p>The default is 7 days.</p>

<div class="warn"><h3>Correction to the module</h3>
<p>The module says <code>acr purge --filter 'inference-api:.*' --untagged --ago 30d</code> removes untagged images. It also deletes <b>every unlocked tag</b> older than 30 days. The weekly <code>'.*:.*'</code> example does that across the whole registry. To remove only untagged images, use <code>--untagged-only</code>.</p></div>

<h3>7.12 Exam memory list</h3>
<ul>
<li>Test safely: <b>--dry-run</b></li>
<li>Untagged only: <b>--untagged-only</b></li>
<li>Tags and untagged: <b>--untagged</b></li>
<li>Age: <b>--ago</b>. Which items: <b>--filter repo:tag</b></li>
<li>Run once: <b>az acr run</b>. Repeat: <b>az acr task create --schedule</b></li>
<li>No source files: <b>/dev/null</b></li>
</ul>

<h2>8. Other points worth knowing</h2>
<ul>
<li>The module's YAML example pushes <i>before</i> testing. To gate the push on tests, put <code>cmd</code> before <code>push</code>.</li>
<li>A base image trigger needs the task to have built the image at least once. It follows stable tags, and in multi-stage builds only the runtime stage.</li>
<li>Tracked base images: same ACR, another ACR, public Docker Hub, Microsoft Container Registry.</li>
<li>Docker Content Trust cannot be newly enabled since 31 May 2026 and is removed on 31 March 2028. The replacement is Notary Project.</li>
</ul>

<h2>9. Last-minute memory list</h2>
<ul>
<li>Exact same image everywhere: <b>digest</b></li>
<li>No Docker on the machine: <b>az acr build</b></li>
<li>Patch in PyTorch base image: <b>base image trigger</b></li>
<li>Stop delete and overwrite: <b>write-enabled false</b></li>
<li>Replicate to regions, private endpoint: <b>Premium</b></li>
<li>Trace to source: <b>Git commit SHA tag</b></li>
</ul>`;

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

window.AI200.addModule({
  id: "01-acr",
  title: "Module 1: Store and manage containers in Azure Container Registry",
  domain: "containers",
  added: "2026-12-22",
  notes,
  cases: { contoso: "Case study: Contoso runs an inference API on Azure Kubernetes Service in three regions. Requirements: (1) images are pulled from a nearby region; (2) the registry is reachable only through private endpoints; (3) application images rebuild when the PyTorch base image is patched; (4) every node runs an identical image; (5) the release serving traffic cannot be deleted or overwritten." },
  questions
});
})();
