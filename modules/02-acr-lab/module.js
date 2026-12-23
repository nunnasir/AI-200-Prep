window.AI200.addModule({
 "id": "02-acr-lab",
 "title": "Module 1 lab: Build and run a container image with ACR Tasks",
 "domain": "containers",
 "added": "2026-12-23",
 "topics": [
  {
   "id": "overview",
   "title": "Lab overview: what you will do",
   "html": "<p>You build and manage a container image <b>entirely in Azure</b>. The app is a small Python (Flask) inference API. No Docker is needed on your PC. The exercise takes about 30 minutes.</p>\n<div class=\"warn\"><p><b>Cost:</b> ACR task runs are paused for Azure free credits, so you need Pay-As-You-Go or another paid plan. Delete the resource group when you finish.</p></div><table><tr><th>You need</th><th>Why</th></tr><tr><td>Azure subscription with permission to create resources</td><td>To create the registry</td></tr><tr><td>Visual Studio Code</td><td>To edit files and use the terminal</td></tr><tr><td>Latest Azure CLI</td><td>The az commands</td></tr><tr><td>Python 3.12 or newer</td><td>To run azdeploy.py</td></tr></table><h3>The whole lab in one picture</h3><pre>Download files -&gt; az login -&gt; deploy registry -&gt; az acr build (v1.0.0)\n -&gt; check repository, tags, digest -&gt; az acr run -&gt; build v1.1.0\n -&gt; view run history -&gt; lock v1.0.0 -&gt; delete resource group</pre>"
  },
  {
   "id": "setup",
   "title": "Lab setup: files, login, deployment",
   "html": "<ol><li>Download the starter file in a browser: <code>https://github.com/MicrosoftLearning/mslearn-azure-ai/raw/main/downloads/python/acr-tasks-python.zip</code></li><li>Unzip it and open the folder in VS Code (File, Open Folder).</li><li>In <code>azdeploy.py</code>, change only the resource group name and region at the top. Save.</li><li>Open Terminal, New Terminal.</li></ol><pre>az login\naz provider register --namespace Microsoft.ContainerRegistry\npython azdeploy.py</pre><table><tr><th>Command</th><th>What it does</th></tr><tr><td>az login</td><td>Signs you in and lets you pick the subscription</td></tr><tr><td>az provider register</td><td>Turns on the Container Registry service type in your subscription. Needed once per subscription</td></tr><tr><td>python azdeploy.py</td><td>Creates the registry (a few minutes) and writes the environment variable files</td></tr></table><h3>Load the variables</h3><h4>Bash</h4><pre>source .env\necho $ACR_NAME</pre><h4>PowerShell</h4><pre>. .\\.env.ps1\necho $env:ACR_NAME</pre><p>An <b>environment variable</b> is a named value held by the terminal. <code>ACR_NAME</code> holds your registry name. A new terminal does not have it, so load it again. If echo prints nothing, commands will fail.</p><h3>Bash and PowerShell differences</h3><table><tr><th></th><th>Bash</th><th>PowerShell</th></tr><tr><td>Variable</td><td>$ACR_NAME</td><td>$env:ACR_NAME</td></tr><tr><td>Continue a line</td><td>\\ at the end</td><td>` (backtick) at the end</td></tr><tr><td>Load the file</td><td>source .env</td><td>. .\\.env.ps1</td></tr></table><p>There must be nothing after the \\ or backtick, not even a space.</p>"
  },
  {
   "id": "build",
   "title": "Lab step 1: build the image",
   "html": "<p>Run this from the project root, the folder that contains <code>api</code>.</p><h4>Bash</h4><pre>az acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    ./api</pre><h4>PowerShell</h4><pre>az acr build `\n    --registry $env:ACR_NAME `\n    --image inference-api:v1.0.0 `\n    ./api</pre><table><tr><th>Part</th><th>Meaning</th></tr><tr><td>az acr build</td><td>Quick task: build in Azure and push</td></tr><tr><td>--registry</td><td>Your registry</td></tr><tr><td>--image inference-api:v1.0.0</td><td>Repository name and tag</td></tr><tr><td>./api</td><td>Build context: the api folder is uploaded</td></tr></table><h3>What you watch in the output</h3><ol><li>The source context is packed and uploaded</li><li>The run is queued and started</li><li>Each Dockerfile step runs</li><li>The image is pushed</li><li>The digest and run status are shown</li></ol>"
  },
  {
   "id": "verify",
   "title": "Lab step 2: verify the image",
   "html": "<h3>List repositories</h3><h4>Bash</h4><pre>az acr repository list --name $ACR_NAME --output table</pre><h4>PowerShell</h4><pre>az acr repository list --name $env:ACR_NAME --output table</pre><p>You should see <code>inference-api</code>.</p><h3>List tags</h3><h4>Bash</h4><pre>az acr repository show-tags \\\n    --name $ACR_NAME \\\n    --repository inference-api \\\n    --output table</pre><h4>PowerShell</h4><pre>az acr repository show-tags `\n    --name $env:ACR_NAME `\n    --repository inference-api `\n    --output table</pre><p>You should see <code>v1.0.0</code>.</p><h3>Show manifests and digest</h3><h4>Bash</h4><pre>az acr manifest list-metadata \\\n    --registry $ACR_NAME \\\n    --name inference-api \\\n    --output table</pre><h4>PowerShell</h4><pre>az acr manifest list-metadata `\n    --registry $env:ACR_NAME `\n    --name inference-api `\n    --output table</pre><p>Note the <code>sha256:...</code> value. It identifies this image whatever its tags. (This command is in preview.)</p><h3>Exam trap: --name does not always mean the same thing</h3><table><tr><th>Command</th><th>Registry goes in</th><th>--name means</th></tr><tr><td>az acr repository list / show-tags / show / update</td><td>--name</td><td>the registry</td></tr><tr><td>az acr manifest list-metadata</td><td>--registry</td><td>the repository</td></tr><tr><td>az acr build / run / task list-runs</td><td>--registry</td><td>not used for the registry here</td></tr></table><p><code>--output table</code> prints a readable table instead of JSON.</p>"
  },
  {
   "id": "run",
   "title": "Lab step 3: run the image",
   "html": "<p>This starts a container from your image in Azure and checks that the Flask app can be imported.</p><h4>Bash</h4><pre>az acr run \\\n    --registry $ACR_NAME \\\n    --cmd \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" \\\n    /dev/null</pre><h4>PowerShell</h4><pre>az acr run `\n    --registry $env:ACR_NAME `\n    --cmd \"$env:ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" `\n    /dev/null</pre><table><tr><th>Part</th><th>Meaning</th></tr><tr><td>az acr run</td><td>Run once in Azure</td></tr><tr><td>--cmd \"...\"</td><td>Image to start, followed by the command to run inside it</td></tr><tr><td>$ACR_NAME.azurecr.io/inference-api:v1.0.0</td><td>Full image name</td></tr><tr><td>python -c 'from app import app'</td><td>Run one line of Python: import the app</td></tr><tr><td>/dev/null</td><td>No source files to upload</td></tr></table><p>The output shows the image being pulled and ends with <code>Run ID: ... was successful</code>. An import error would make the run fail. This test checks loading only. It does not start the web server or send a request.</p><p>Use double quotes outside and single quotes inside.</p>"
  },
  {
   "id": "version",
   "title": "Lab step 4: build a second version",
   "html": "<p>Same command with a new tag.</p><h4>Bash</h4><pre>az acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.1.0 \\\n    ./api</pre><h4>PowerShell</h4><pre>az acr build `\n    --registry $env:ACR_NAME `\n    --image inference-api:v1.1.0 `\n    ./api</pre><p>Then list the tags again:</p><h4>Bash</h4><pre>az acr repository show-tags \\\n    --name $ACR_NAME \\\n    --repository inference-api \\\n    --output table</pre><h4>PowerShell</h4><pre>az acr repository show-tags `\n    --name $env:ACR_NAME `\n    --repository inference-api `\n    --output table</pre><p>Both <code>v1.0.0</code> and <code>v1.1.0</code> appear. One repository keeps several versions, so you can go back to the older one.</p>"
  },
  {
   "id": "lock",
   "title": "Lab step 5: history, lock, clean up",
   "html": "<h3>Run history</h3><h4>Bash</h4><pre>az acr task list-runs \\\n    --registry $ACR_NAME \\\n    --output table</pre><h4>PowerShell</h4><pre>az acr task list-runs `\n    --registry $env:ACR_NAME `\n    --output table</pre><p>Each run shows its ID, status, trigger type and duration.</p><h3>Lock v1.0.0</h3><h4>Bash</h4><pre>az acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled false</pre><h4>PowerShell</h4><pre>az acr repository update `\n    --name $env:ACR_NAME `\n    --image inference-api:v1.0.0 `\n    --write-enabled false</pre><h3>Check the lock</h3><h4>Bash</h4><pre>az acr repository show \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0</pre><h4>PowerShell</h4><pre>az acr repository show `\n    --name $env:ACR_NAME `\n    --image inference-api:v1.0.0</pre><p>In the JSON, <code>writeEnabled</code> is false. The image cannot be overwritten or deleted, and can still be pulled.</p><h3>Unlock if needed</h3><h4>Bash</h4><pre>az acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled true</pre><h4>PowerShell</h4><pre>az acr repository update `\n    --name $env:ACR_NAME `\n    --image inference-api:v1.0.0 `\n    --write-enabled true</pre><h3>Delete everything</h3><pre>az group delete --name &lt;rg-name&gt; --no-wait --yes</pre><table><tr><th>Part</th><th>Meaning</th></tr><tr><td>az group delete</td><td>Deletes the resource group and <b>all</b> resources in it</td></tr><tr><td>--name</td><td>The resource group you chose</td></tr><tr><td>--no-wait</td><td>Return at once; deletion continues in Azure</td></tr><tr><td>--yes</td><td>Do not ask for confirmation</td></tr></table><div class=\"warn\"><p>If you used an existing resource group, everything else in it is deleted too.</p></div>"
  },
  {
   "id": "trouble",
   "title": "Lab troubleshooting",
   "html": "<table><tr><th>Problem</th><th>Check</th></tr><tr><td>Wrong subscription</td><td>az account show</td></tr><tr><td>Variable is empty</td><td>echo $ACR_NAME or $env:ACR_NAME, then load the file again</td></tr><tr><td>Registry not found</td><td>az acr list --output table, and Provisioning State in the portal is Succeeded</td></tr><tr><td>Build fails: missing Dockerfile or path</td><td>Are you in the project root, next to the api folder?</td></tr><tr><td>Which build failed?</td><td>az acr task list-runs --registry $ACR_NAME --output table, then az acr task logs --registry $ACR_NAME --run-id <id></td></tr><tr><td>Task runs are paused</td><td>Free credit subscription. Use a paid plan</td></tr></table><p>The exercise text writes <code>. ..env.ps1</code> in its troubleshooting part. The correct command is <code>. .\\.env.ps1</code>.</p>"
  },
  {
   "id": "cheat",
   "title": "Lab command sheet (Bash)",
   "html": "<pre># Sign in to Azure\naz login\n\n# Register the Container Registry provider\naz provider register --namespace Microsoft.ContainerRegistry\n\n# Build and push inference-api:v1.0.0 from ./api\naz acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    ./api\n\n# List the repositories as a table\naz acr repository list --name $ACR_NAME --output table\n\n# List the tags of inference-api as a table\naz acr repository show-tags \\\n    --name $ACR_NAME \\\n    --repository inference-api \\\n    --output table\n\n# Show manifest details of inference-api as a table\naz acr manifest list-metadata \\\n    --registry $ACR_NAME \\\n    --name inference-api \\\n    --output table\n\n# Run python -c 'from app import app' inside inference-api:v1.0.0\naz acr run \\\n    --registry $ACR_NAME \\\n    --cmd \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" \\\n    /dev/null\n\n# Build version v1.1.0\naz acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.1.0 \\\n    ./api\n\n# Show the run history as a table\naz acr task list-runs \\\n    --registry $ACR_NAME \\\n    --output table\n\n# Lock inference-api:v1.0.0 against changes\naz acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled false\n\n# Show the details of inference-api:v1.0.0\naz acr repository show \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0\n\n# Unlock inference-api:v1.0.0 for writing\naz acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled true\n\n# Delete the resource group rg1 without waiting or confirming\naz group delete --name rg1 --no-wait --yes</pre>"
  }
 ],
 "cases": {},
 "questions": [
  {
   "id": "l01",
   "unit": "Hands-on lab",
   "topic": "overview",
   "type": "single",
   "q": "Your subscription uses only Azure free credits and ACR task runs do not work. Why?",
   "options": [
    "Task runs are paused for free credits",
    "Docker is not installed",
    "The registry needs a lock",
    "Python is too new"
   ],
   "answer": 0,
   "exp": "The exercise needs a paid plan."
  },
  {
   "id": "l02",
   "unit": "Hands-on lab",
   "topic": "setup",
   "type": "single",
   "q": "Which command makes sure your subscription can create container registries?",
   "options": [
    "az provider register --namespace Microsoft.ContainerRegistry",
    "az acr login --name Microsoft.ContainerRegistry",
    "az extension add --name acr",
    "az group create --name ContainerRegistry"
   ],
   "answer": 0,
   "exp": "It registers the resource provider."
  },
  {
   "id": "l03",
   "unit": "Hands-on lab",
   "topic": "setup",
   "type": "single",
   "q": "In PowerShell, how do you read the variable ACR_NAME?",
   "options": [
    "$env:ACR_NAME",
    "$ACR_NAME",
    "%ACR_NAME%",
    "${env.ACR_NAME}"
   ],
   "answer": 0,
   "exp": "PowerShell environment variables use $env:."
  },
  {
   "id": "l04",
   "unit": "Hands-on lab",
   "topic": "setup",
   "type": "single",
   "q": "You open a new terminal and az acr commands fail because the registry name is empty. What should you do?",
   "options": [
    "Load the environment file again",
    "Deploy a second registry",
    "Run az acr build",
    "Delete the resource group"
   ],
   "answer": 0,
   "exp": "Variables belong to the terminal session."
  },
  {
   "id": "l05",
   "unit": "Hands-on lab",
   "topic": "setup",
   "type": "single",
   "q": "Which command loads the variables in Bash?",
   "options": [
    "source .env",
    ". .\\.env.ps1",
    "az env load",
    "python .env"
   ],
   "answer": 0,
   "exp": "source runs the file in the current shell."
  },
  {
   "id": "l06",
   "unit": "Hands-on lab",
   "topic": "build",
   "type": "dropdown",
   "q": "Complete the lab build command.",
   "code": "az acr build \\\n    [[1]] $ACR_NAME \\\n    [[2]] inference-api:v1.0.0 \\\n    [[3]]",
   "blanks": [
    {
     "options": [
      "--registry",
      "--name",
      "--repository"
     ],
     "answer": 0
    },
    {
     "options": [
      "--image",
      "--tag",
      "--file"
     ],
     "answer": 0
    },
    {
     "options": [
      "./api",
      "/dev/null",
      "azdeploy.py"
     ],
     "answer": 0
    }
   ],
   "exp": "The api folder is the build context."
  },
  {
   "id": "l07",
   "unit": "Hands-on lab",
   "topic": "build",
   "type": "order",
   "q": "Arrange what az acr build does in the lab.",
   "items": [
    "Pack and upload the source context",
    "Queue and start the run",
    "Run the Dockerfile steps",
    "Push the image to the registry"
   ],
   "exp": "The digest and status are reported at the end."
  },
  {
   "id": "l08",
   "unit": "Hands-on lab",
   "topic": "verify",
   "type": "single",
   "q": "Which command lists the repositories in the registry?",
   "options": [
    "az acr repository list --name $ACR_NAME",
    "az acr repository show-tags --name $ACR_NAME",
    "az acr list --name $ACR_NAME",
    "az acr task list --name $ACR_NAME"
   ],
   "answer": 0,
   "exp": "repository list shows repositories."
  },
  {
   "id": "l09",
   "unit": "Hands-on lab",
   "topic": "verify",
   "type": "dropdown",
   "q": "List the tags of inference-api.",
   "code": "az acr repository [[1]] \\\n    [[2]] $ACR_NAME \\\n    [[3]] inference-api",
   "blanks": [
    {
     "options": [
      "show-tags",
      "list",
      "show"
     ],
     "answer": 0
    },
    {
     "options": [
      "--name",
      "--registry",
      "--image"
     ],
     "answer": 0
    },
    {
     "options": [
      "--repository",
      "--name",
      "--image"
     ],
     "answer": 0
    }
   ],
   "exp": "For repository commands, --name is the registry."
  },
  {
   "id": "l10",
   "unit": "Hands-on lab",
   "topic": "verify",
   "type": "dropdown",
   "q": "Show the manifests and digests of inference-api.",
   "code": "az acr manifest list-metadata \\\n    [[1]] $ACR_NAME \\\n    [[2]] inference-api",
   "blanks": [
    {
     "options": [
      "--registry",
      "--name",
      "--repository"
     ],
     "answer": 0
    },
    {
     "options": [
      "--name",
      "--repository",
      "--image"
     ],
     "answer": 0
    }
   ],
   "exp": "Here --registry is the registry and --name is the repository."
  },
  {
   "id": "l11",
   "unit": "Hands-on lab",
   "topic": "run",
   "type": "single",
   "q": "Why does this command end with /dev/null?",
   "options": [
    "No source files are needed",
    "The output is thrown away",
    "The container is deleted first",
    "The image is built empty"
   ],
   "answer": 0,
   "exp": "The image already exists.",
   "code": "az acr run \\\n    --registry $ACR_NAME \\\n    --cmd \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" \\\n    /dev/null"
  },
  {
   "id": "l12",
   "unit": "Hands-on lab",
   "topic": "run",
   "type": "single",
   "q": "What does a successful run of this lab test prove?",
   "options": [
    "The Flask app can be imported inside the container",
    "The web server answers requests",
    "The image is locked",
    "The model is accurate"
   ],
   "answer": 0,
   "exp": "It only imports the app.",
   "code": "az acr run \\\n    --registry $ACR_NAME \\\n    --cmd \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" \\\n    /dev/null"
  },
  {
   "id": "l13",
   "unit": "Hands-on lab",
   "topic": "run",
   "type": "dropdown",
   "q": "Complete the run command.",
   "code": "az acr [[1]] --registry $ACR_NAME \\\n    [[2]] \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python --version\" \\\n    [[3]]",
   "blanks": [
    {
     "options": [
      "run",
      "build",
      "exec"
     ],
     "answer": 0
    },
    {
     "options": [
      "--cmd",
      "--command",
      "--image"
     ],
     "answer": 0
    },
    {
     "options": [
      "/dev/null",
      "./api",
      "--no-wait"
     ],
     "answer": 0
    }
   ],
   "exp": "az acr run uses --cmd."
  },
  {
   "id": "l14",
   "unit": "Hands-on lab",
   "topic": "version",
   "type": "single",
   "q": "After you build v1.1.0, what does the repository contain?",
   "options": [
    "Both v1.0.0 and v1.1.0",
    "Only v1.1.0",
    "Two repositories",
    "Only latest"
   ],
   "answer": 0,
   "exp": "A new tag does not replace a different tag."
  },
  {
   "id": "l15",
   "unit": "Hands-on lab",
   "topic": "lock",
   "type": "single",
   "q": "Which command shows the history of all builds and runs?",
   "options": [
    "az acr task list-runs --registry $ACR_NAME",
    "az acr task list --registry $ACR_NAME",
    "az acr repository show-tags --name $ACR_NAME",
    "az acr show-usage --name $ACR_NAME"
   ],
   "answer": 0,
   "exp": "list-runs shows runs; task list shows saved tasks."
  },
  {
   "id": "l16",
   "unit": "Hands-on lab",
   "topic": "lock",
   "type": "dropdown",
   "q": "Lock the v1.0.0 image.",
   "code": "az acr repository [[1]] \\\n    --name $ACR_NAME \\\n    [[2]] inference-api:v1.0.0 \\\n    [[3]] false",
   "blanks": [
    {
     "options": [
      "update",
      "show",
      "lock"
     ],
     "answer": 0
    },
    {
     "options": [
      "--image",
      "--repository",
      "--tag"
     ],
     "answer": 0
    },
    {
     "options": [
      "--write-enabled",
      "--read-enabled",
      "--list-enabled"
     ],
     "answer": 0
    }
   ],
   "exp": "write-enabled false stops overwrite and delete."
  },
  {
   "id": "l17",
   "unit": "Hands-on lab",
   "topic": "lock",
   "type": "single",
   "q": "Which output field confirms the lock?",
   "options": [
    "writeEnabled is false",
    "readEnabled is false",
    "locked is true",
    "deleteStatus is blocked"
   ],
   "answer": 0,
   "exp": "Check with az acr repository show."
  },
  {
   "id": "l18",
   "unit": "Hands-on lab",
   "topic": "lock",
   "type": "single",
   "q": "v1.0.0 is locked. You run az acr build with --image inference-api:v1.0.0 again. What happens at the push?",
   "options": [
    "It fails because the tag cannot be overwritten",
    "It overwrites the image",
    "It creates v1.0.1 automatically",
    "It unlocks the image"
   ],
   "answer": 0,
   "exp": "A write lock blocks overwriting."
  },
  {
   "id": "l19",
   "unit": "Hands-on lab",
   "topic": "lock",
   "type": "yesno",
   "q": "For each statement about az group delete --name rg1 --no-wait --yes, choose Yes or No.",
   "statements": [
    [
     "It deletes every resource in rg1.",
     true
    ],
    [
     "The terminal waits until deletion finishes.",
     false
    ],
    [
     "It asks for confirmation first.",
     false
    ]
   ],
   "exp": "--no-wait returns at once and --yes skips the prompt."
  },
  {
   "id": "l20",
   "unit": "Hands-on lab",
   "topic": "trouble",
   "type": "single",
   "q": "Which command shows the subscription you are signed in to?",
   "options": [
    "az account show",
    "az login --show",
    "az acr list",
    "az group list"
   ],
   "answer": 0,
   "exp": "Check this first when resources seem missing."
  },
  {
   "id": "l21",
   "unit": "Hands-on lab",
   "topic": "trouble",
   "type": "multi",
   "q": "az acr build fails with a missing Dockerfile or path error. What should you check? Choose two.",
   "options": [
    "You are in the project root folder",
    "The context path points to the api folder",
    "The image is locked",
    "The registry is Premium"
   ],
   "answer": [
    0,
    1
   ],
   "exp": "These errors come from a wrong folder or path."
  },
  {
   "id": "l22",
   "unit": "Hands-on lab",
   "topic": "overview",
   "type": "order",
   "q": "Arrange the lab steps.",
   "items": [
    "Deploy the registry",
    "Build inference-api:v1.0.0",
    "Run a test in the image",
    "Build inference-api:v1.1.0",
    "Lock v1.0.0",
    "Delete the resource group"
   ],
   "exp": "Build, verify, version, protect, clean up."
  }
 ],
 "drills": [
  {
   "task": "Sign in to Azure",
   "cmd": "az login"
  },
  {
   "task": "Register the Container Registry provider",
   "cmd": "az provider register --namespace Microsoft.ContainerRegistry"
  },
  {
   "task": "Build and push inference-api:v1.0.0 from ./api",
   "cmd": "az acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    ./api"
  },
  {
   "task": "List the repositories as a table",
   "cmd": "az acr repository list --name $ACR_NAME --output table"
  },
  {
   "task": "List the tags of inference-api as a table",
   "cmd": "az acr repository show-tags \\\n    --name $ACR_NAME \\\n    --repository inference-api \\\n    --output table"
  },
  {
   "task": "Show manifest details of inference-api as a table",
   "cmd": "az acr manifest list-metadata \\\n    --registry $ACR_NAME \\\n    --name inference-api \\\n    --output table"
  },
  {
   "task": "Run python -c 'from app import app' inside inference-api:v1.0.0",
   "cmd": "az acr run \\\n    --registry $ACR_NAME \\\n    --cmd \"$ACR_NAME.azurecr.io/inference-api:v1.0.0 python -c 'from app import app'\" \\\n    /dev/null"
  },
  {
   "task": "Build version v1.1.0",
   "cmd": "az acr build \\\n    --registry $ACR_NAME \\\n    --image inference-api:v1.1.0 \\\n    ./api"
  },
  {
   "task": "Show the run history as a table",
   "cmd": "az acr task list-runs \\\n    --registry $ACR_NAME \\\n    --output table"
  },
  {
   "task": "Lock inference-api:v1.0.0 against changes",
   "cmd": "az acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled false"
  },
  {
   "task": "Show the details of inference-api:v1.0.0",
   "cmd": "az acr repository show \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0"
  },
  {
   "task": "Unlock inference-api:v1.0.0 for writing",
   "cmd": "az acr repository update \\\n    --name $ACR_NAME \\\n    --image inference-api:v1.0.0 \\\n    --write-enabled true"
  },
  {
   "task": "Delete the resource group rg1 without waiting or confirming",
   "cmd": "az group delete --name rg1 --no-wait --yes"
  }
 ]
});
