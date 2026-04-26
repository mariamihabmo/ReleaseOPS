import { readProjectJson } from '../lib/readJson.js';

export async function inspectGithubContext({ repository = process.env.GITHUB_REPOSITORY || 'contoso/checkout-platform' } = {}) {
  const token = process.env.GITHUB_TOKEN;
  if (token && repository && !repository.startsWith('contoso/')) {
    const [owner, repo] = repository.split('/');
    const headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    const [prsResponse, issuesResponse] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=5`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/issues?state=open&labels=performance&per_page=5`, { headers })
    ]);
    if (prsResponse.ok && issuesResponse.ok) {
      return {
        source: 'github-live',
        repository,
        pullRequests: await prsResponse.json(),
        openIssues: await issuesResponse.json()
      };
    }
  }

  const data = await readProjectJson('data/github-signals.json');
  return {
    source: 'sample-github-snapshot',
    ...data
  };
}
