import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { renderTree, renderBombs } from './art.mjs';

const { GITHUB_TOKEN, GITHUB_REPOSITORY_OWNER: login, GUEST } = process.env;
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{weeks{contributionDays{date weekday contributionCount}}}}}}`;
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { authorization: `bearer ${GITHUB_TOKEN}`, 'user-agent': login },
  body: JSON.stringify({ query, variables: { login } }),
});
const body = await res.json();
if (!res.ok || !body.data?.user) throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body)}`);

const all = body.data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const days = all.slice(all.findIndex((d) => d.weekday === 0)).map((d) => ({ date: d.date, count: d.contributionCount }));

let guests = JSON.parse(readFileSync('guests.json', 'utf8'));
if (GUEST) {
  guests = [...guests.filter((g) => g !== GUEST), GUEST];
  writeFileSync('guests.json', JSON.stringify(guests, null, 2) + '\n');
}
const now = new Date();
mkdirSync('assets', { recursive: true });
for (const theme of ['dark', 'light']) {
  writeFileSync(`assets/tree-${theme}.svg`, renderTree({ days, guests, theme, now }));
  writeFileSync(`assets/bombs-${theme}.svg`, renderBombs({ days, theme }));
}
