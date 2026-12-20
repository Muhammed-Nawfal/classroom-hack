# Classroom Live Editor

A browser-based HTML/CSS classroom tool: a live code editor with a side-by-side preview, shared
team workspaces, and a teacher dashboard that pushes demos and starter files to every student in
real time. I built it for a Year 8 HTML & CSS workshop.

**Built with:** React 19 · Vite · React Router · Monaco editor · Supabase (Postgres, Realtime, Storage)

| Home | Team workspace |
| --- | --- |
| ![Home page with the ten team cards](DOCS/home.png) | ![Team editor with live preview](DOCS/student-editor.png) |

| Learn page | Teacher dashboard |
| --- | --- |
| ![Learn page with the template list](DOCS/learn.png) | ![Teacher control panel with accounts and templates](DOCS/teacher-panel.png) |

![Live monitors and team downloads](DOCS/teacher-monitor-downloads.png)

## What the app does

- **Team workspaces:** students log in and land in a team workspace (ten colour-coded teams)
  with an HTML/CSS editor (the same Monaco editor VS Code uses) and a live preview that updates
  as they type. Work autosaves.
- **Learn page:** the teacher writes code in a demo editor and pushes it, and it appears on every
  student's screen with copy buttons. Students also get a private practice playground and a library
  of starter templates the teacher can switch on or off.
- **Teacher dashboard:** create student and teacher accounts, assign students to teams, upload
  templates, and pop out a live read-only monitor of any team's code and preview, for example to
  project it on the board.
- **Hand-in:** teams can download their project as a ZIP (`index.html` + `style.css`) and submit
  it, and the teacher can download each team's latest submission, or everything at once.

## Why I built it

The school's IT team manages how files and software reach students' laptops, which is the right
way to do it for a school. But it means that getting a new example or tool in front of a whole
class takes a request and some lead time, and that is hard to fit around a live lesson.

Every student already had a laptop, a browser and a school email login, so I built the tool as a
web page that works within that setup. There is nothing to install and no files to distribute to
each laptop. The teacher shares an example by pushing it live, and students open it in the browser
they already use.

It also replaced my own slow loop of writing code in VS Code, saving it and reopening it in
Chrome. Students type HTML and CSS and see the result next to it, and I teach from the same
live view they use.

## Extra features that make it work in a real classroom

- **Edit lock so teammates can't overwrite each other.** Ten teams share workspaces, so two
  students typing into the same file would silently destroy each other's work. Starting to edit
  takes a short lease on the team's row in Postgres, handled by one atomic SQL function so two
  simultaneous clicks can't both win. The editor renews the lease every 15 seconds while it's
  open. If a student closes the tab or loses Wi-Fi, the lease expires after 45 seconds and
  someone else can take over. Everyone else sees "currently being edited by …" with a read-only
  editor. The SQL is in [`supabase/team_code_lock.sql`](supabase/team_code_lock.sql).
- **Real-time sync.** Supabase Realtime pushes changes to every open page, so teammates watch
  edits arrive live, teacher demos appear instantly, and monitors update without refreshing.
- **Roles and team access.** Teachers can open every page. A student can only open their own
  team's workspace and gets an "access denied" page for the others.
- **Image upload.** Students upload an image and copy its public URL to use in `<img src="...">`.
- **Safe previews.** Code runs inside a sandboxed `iframe`, so a broken page can't break the
  editor around it.

## Student privacy

All student data (accounts, code, uploads and submissions) has been removed from this project.
The only account left is the teacher's, and the repository contains no personal information
about students.

## Contact

This repository is a portfolio showcase and the app isn't currently deployed. If you'd like to
see it running, message me on LinkedIn: [linkedin.com/in/muhammed-nawfal](https://www.linkedin.com/in/muhammed-nawfal/).
