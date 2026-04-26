const form = document.querySelector('#runForm');
const runSample = document.querySelector('#runSample');
const loadSample = document.querySelector('#loadSample');
const resultBody = document.querySelector('#resultBody');
const traceEl = document.querySelector('#trace');
const artifactGrid = document.querySelector('#artifactGrid');
const runtimeEl = document.querySelector('#runtime');

function formPayload() {
  return Object.fromEntries(new FormData(form).entries());
}

async function loadSampleRequest() {
  const sample = await fetch('/api/sample').then((res) => res.json());
  for (const [key, value] of Object.entries(sample)) {
    const field = form.elements.namedItem(key);
    if (field) field.value = value;
  }
}

function setLoading() {
  resultBody.innerHTML = '<div class="empty">Agent loop running: collecting signals, ranking hypotheses, and drafting artifacts...</div>';
  artifactGrid.innerHTML = '';
  traceEl.querySelectorAll('li').forEach((li) => li.classList.remove('done'));
}

function renderRun(run) {
  runtimeEl.textContent = `runtime: ${run.runtime}`;
  traceEl.innerHTML = run.trace.map((item) => `<li class="done"><strong>${item.stage}</strong><br>${item.message}</li>`).join('');

  resultBody.innerHTML = `
    <p class="summary"><span class="badge">${run.severity}</span>${run.executiveSummary}</p>
    ${run.hypotheses.map((h) => `
      <article class="hypothesis">
        <h3>${h.title}</h3>
        <p>Confidence: ${Math.round(h.confidence * 100)}%</p>
        <ul>${h.evidence.map((e) => `<li>${e}</li>`).join('')}</ul>
        <p><strong>Recommended action:</strong> ${h.recommendedAction}</p>
      </article>
    `).join('')}
  `;

  artifactGrid.innerHTML = `
    <article class="artifact card"><h3>GitHub issue draft</h3><pre>${run.artifacts.githubIssue.title}\n\n${run.artifacts.githubIssue.body}</pre></article>
    <article class="artifact card"><h3>Customer update</h3><pre>${run.artifacts.customerUpdate.subject}\n\n${run.artifacts.customerUpdate.body}</pre></article>
    <article class="artifact card"><h3>Canary checklist</h3><pre>${run.artifacts.canaryChecklist.map((c) => `- ${c.metric}: ${c.status}`).join('\n')}</pre></article>
  `;
}

async function runInvestigation(payload) {
  setLoading();
  const response = await fetch('/api/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Run failed');
  }
  renderRun(await response.json());
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await runInvestigation(formPayload());
  } catch (error) {
    resultBody.innerHTML = `<div class="empty">${error.message}</div>`;
  }
});

runSample.addEventListener('click', async () => {
  await loadSampleRequest();
  await runInvestigation(formPayload());
});

loadSample.addEventListener('click', loadSampleRequest);
