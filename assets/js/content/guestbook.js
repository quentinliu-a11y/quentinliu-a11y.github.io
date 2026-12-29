// Where the guestbook lives: one issue of a public GitHub repository. Each comment on that
// issue is one entry. The site only reads them; visitors write on GitHub.
//
//   owner, repo   the repository
//   issue         the number of the issue. With null here the guestbook is "not open yet":
//                 the site says so and sends no request.
//
// To remove an entry, delete the comment on GitHub. To close the guestbook, lock the issue
// (what is there stays readable) or put null here.
//
// This is the only place these three values are written.

export const GUESTBOOK = {
  owner: 'quentinliu-a11y',
  repo: 'quentinliu-a11y.github.io',
  issue: 1,
};
