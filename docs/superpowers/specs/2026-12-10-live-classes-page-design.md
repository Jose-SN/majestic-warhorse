# Live classes page redesign: design

Date: 2026-12-10. Status: draft, awaiting approval.

Mockup: [live class.html](../../petaxai-laerning%202.0/design/live%20class.html). Items marked **(my call)** were not discussed.

## Intent

Rebuild the content of `/live-classes` to match the mockup, showing only data the app really has. A student should see what is on now, what is next and what they can watch again.

## Approaches

| Approach | Trade-off |
|---|---|
| A. New layout, real data only | Frontend only, but no category filters or student replays. |
| **B. A plus small backend changes (chosen)** | Adds category filters and replays. Touches both repos. |
| C. The whole mockup | Also needs reminders, seat limits, viewer counts and captions, each a separate project. |

## Non-goals

Viewer or learner counts, seats, "Remind me", video preview, AI captions and notes, Q&A counts, AI prep guides, the classroom screen, and the mockup's sidebar and top bar (the app keeps its own).

## Page

```
Live classes                         [● N live]  [Add to calendar]
[Live now: N] [Later today: N] [Replays: N]
[All] [category] [category] ...

LIVE NOW  title · course · host            [Join]     | week calendar
                                                      | that day's classes
Upcoming and replays                                  |
[card] [card]                                         | Before class
[card] [card]                                         | resources for the next class
```

On narrow screens the right column moves below the cards.

| Part | Source and behaviour |
|---|---|
| Live now card | Classes with status `live`. With several, the earliest start is featured and the rest appear as cards. With none, the next scheduled class is shown as "Next up". With neither, the card is hidden. |
| Host name | `createdBy` looked up in the user list loaded at login. The line is omitted when there is no match. |
| Category pills | Built from the categories of the listed classes. Hidden when there are fewer than two. Nothing is hardcoded, so "Kids & Youth" appears when a course has that category. |
| Search | The existing top bar search filters by title, course and host **(my call)**. |
| Week calendar | Monday to Sunday, from the classes and replays already loaded. Arrows change the week. |
| Before class | Existing resources of the next scheduled or live class. Hidden when there are none. |
| Add to calendar | Downloads an `.ics` file of upcoming classes **(my call)**. |
| Replay card | "Watch replay" opens the recording link in a new tab **(my call)**. No duration or view count. |

Staff keep Start, End, Cancel class, Attendance and the Upcoming / Past / All filter on their cards.

Empty, loading and error states stay as they are now, including "Try again". If replays or resources fail to load, only that part is hidden.

## Backend

1. Add the course `category` as `courseCategory` to the upcoming and managed lists. The upcoming list also gains `courseTitle`.
2. New `GET /live-classes/replays`. Returns available, unexpired recordings with class title, course, category, host id and start time. Students get courses they have free or paid access to. Staff also get the classes they manage. Newest first, at most 50 **(my call)**.

No database migration.

## Frontend

- `pages/live-classes/` keeps the page component, with new presentational components for the class card, week calendar and prep panel.
- Replays follow component → facade → store → effect → `live-classes-api.service`.
- `--ds-*` tokens only, so every theme works. Sentence case. WCAG 2.1 AA: calendar days are buttons with full-date labels, and "Live" is written as text as well as coloured.

## Security issues found, not part of this redesign

Both exist today and should be fixed separately, before release:

- `GET /live-classes/:id` and `GET /live-classes/course/:courseId` check no course access, and return join and host links to any signed-in user.
- The upcoming list sends `hostUrl` to students.

The new replays endpoint checks access and returns neither link.

## Done when

- A student sees only classes and replays for courses they can access.
- No number or label on the page is invented.
- Staff can still start, end, cancel and view attendance.
- The page works on a phone and in light, dark and Sand themes.
- Backend tests cover replay access, and frontend specs cover the live, next and empty states.
