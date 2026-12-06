# Ankur: backend-ready build

The same app as the demo, connected to **Supabase** (Postgres, row-level security,
realtime, edge functions). With `config.js` left empty it runs as the practice sandbox.

## What this gives you
| Area | How it works |
|---|---|
| Sign-in | Email magic link, invite-only (`shouldCreateUser: false`). Each person's role comes from the `memberships` table, not from the browser. |
| Roles | `super`, `admin`, `principal`, `class_teacher`, `subject_teacher`, `parent` (one child), `device` (school tablet for Play Lab), `demo` (can view every role, for pilots and sales demos). |
| Access rules | Enforced in the database by row-level security: parents read only their own child; parents write only home examples; tablets write only play data; the audit log is insert-only; school settings change only through `merge_school_state()`, which also checks role. |
| Live updates | Supabase Realtime on all four data tables, filtered by school and still subject to the access rules. |
| AI | Edge function `ankur-ai` calls the Claude API with the key held on the server. The app removes children's names before sending. If the function is unavailable, the app uses its rule-based checks. |
| Data location | Create the project in **South Asia (Mumbai)** to keep data in India. |

## Set-up (about 30 minutes)
1. **Create the project.** supabase.com → New project → Region: *South Asia (Mumbai)*. Note the Project URL and the `anon` public key (Project Settings → API).
2. **Create the database.** SQL editor → paste and run `supabase/schema.sql`, then `supabase/seed.sql` (made-up class 6B).
3. **Lock down sign-in.** Authentication → Providers → Email: turn **off** "Allow new users to sign up". Authentication → URL configuration: set *Site URL* to your hosted address and add it under *Redirect URLs*.
4. **Invite people.** Authentication → Users → *Invite user* for each person. Then give each a role with the SQL examples at the bottom of `seed.sql` (parents also need `child_id`).
5. **Deploy the AI function** (needs the Supabase CLI and an Anthropic API key):
   ```
   supabase link --project-ref <your-project-ref>
   supabase functions deploy ankur-ai
   supabase secrets set ANTHROPIC_API_KEY=<key> ANKUR_AI_MODEL=claude-haiku-5-5 ALLOWED_ORIGIN=https://<your-site>
   ```
6. **Configure the app.** Edit `config.js`: `supabaseUrl`, `supabaseAnonKey`, `schoolId` (`pilot-school-1`), `schoolName`.
7. **Host it.** Upload this folder (without the `supabase/` folder) to Netlify or Cloudflare Pages. `_headers` sets a strict content-security policy that allows only this site, the pinned Supabase library, Google Fonts and your Supabase project.

## School settings
Principals and admins open **School settings** from the avatar menu: school-year start (June for Karnataka), exam months, admissions season, regional language (Kannada ready), teachers' daily reminder time, and **"Use AI on this school's data"**. Keep AI off until your data-location review is done; Ankur then runs entirely on its rule-based versions and sends nothing to an AI service.

## Check it works
- Open the site: you should see "Sign in to Ankur" with your school name.
- An uninvited email is refused; an invited one receives a link.
- A `demo` account sees all roles; a `class_teacher` sees only teacher screens; a `parent` sees only their child.
- Open the teacher view on a laptop and a `device` account on a tablet: the tablet's join appears on the laptop within seconds.

## AI features in this build
The edge function `ankur-ai` currently handles strength tagging and parent-example checks. Ankur Story, Ask Ankur, multi-child voice recall, the Discovery Day story and the parent question helper run on Ankur's rule-based versions in this build (they work, cite evidence and pass the guardrails); adding them as server-side tasks in `ankur-ai` is the next backend step.

## Still needed before real children's data
- Parent sign-in by SMS one-time code (Supabase phone auth with an Indian SMS provider such as MSG91), and school Google/Microsoft sign-in for staff.
- Privacy counsel review (DPDP), a data processing agreement with each school, and retention/deletion jobs.
- Point-in-time recovery backups (paid plan), monitoring and alerts, a load test for Discovery Day.
- Security testing by a CERT-In empanelled auditor; accessibility audit.
- Rate limiting on the AI function; a review of what text leaves India (the Claude API call does).
