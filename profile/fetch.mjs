import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const {username} = JSON.parse(readFileSync('profile/config.json'))
const local = process.argv.includes('--gh')
if (!process.env.GITHUB_TOKEN && !local) {
  console.log('No token. Keeping existing data. Use npm run fetch -- --gh with GitHub CLI locally.')
  process.exit(0)
}
const query = `query($login:String!, $after:String){
  user(login:$login){
    followers{totalCount}
    contributionsCollection {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar {weeks{contributionDays{date contributionCount}}}
    }
    repositories(first:50,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false) {
      pageInfo {hasNextPage endCursor}
      nodes {name stargazerCount languages(first:50,orderBy:{field:SIZE,direction:DESC}){
        edges {size node{name color}}
      }}
    }
  }
}`
async function getPage(after) {
  const body = JSON.stringify({query,variables:{login:username,after}})
  let result
  if (local) {
    result = JSON.parse(execFileSync('gh',['api','graphql','--input','-'],{input:body}))
  } else {
    const response = await fetch('https://api.github.com/graphql',{method:'POST',body,
      headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'}})
    if (!response.ok) throw Error('GitHub API '+response.status)
    result = await response.json()
  }
  if (result.errors) throw Error(JSON.stringify(result.errors))
  return result.data.user
}

let after = null, page
const repos = []
do {
  page = await getPage(after)
  repos.push(...page.repositories.nodes)
  const info = page.repositories.pageInfo
  after = info.hasNextPage ? info.endCursor : null
} while (after)
const c = page.contributionsCollection
const days = c.contributionCalendar.weeks.flatMap(w=>w.contributionDays.map(d=>[d.date,d.contributionCount]))
const languages = {}
for (const repo of repos) {
  for (const {size,node} of repo.languages.edges) {
    // Generated README artwork should not affect the programming language split.
    if (repo.name === username) continue
    languages[node.name] = (languages[node.name] || 0) + size
  }
}
const data = {username,days,languages,followers:page.followers.totalCount,
  stats:{Commits:c.totalCommitContributions,PRs:c.totalPullRequestContributions,
    Issues:c.totalIssueContributions,Stars:repos.reduce((n,r)=>n+r.stargazerCount,0),Repos:repos.length}}
mkdirSync('profile/data',{recursive:true})
writeFileSync('profile/data/github.json', JSON.stringify(data))
console.log(days[0],days.at(-1),data.stats,languages)
