# Turning on email accounts

Without the two settings below, the site has no login, locks nothing and calls no outside server. With them, people sign up before the onboarding, and guests see a glimpse with the main features locked.

You need a [Supabase](https://supabase.com) project (the free plan is enough to start) and a company that sends the emails. Supabase's own email service only writes to your project's team, about 2 emails an hour, so it is for testing only.

## 1. Create the project

1. In Supabase, create a project. Choose **South Asia (Mumbai)** as the region. It cannot be changed later.
2. Open **SQL Editor**, paste all of [`supabase/schema.sql`](../supabase/schema.sql) and run it once.

## 2. Connect an email sender

Do this before step 3: on a new free project, Supabase does not let you change the email text until you have your own sender.

Any service with SMTP details works. With [Resend](https://resend.com/pricing) (free for 100 emails a day, 3,000 a month):

1. Add your domain in Resend, and add the DNS records it shows wherever your domain's DNS is managed. Wait until it says verified.
2. Create an API key that can only send emails.
3. In Supabase, open **Authentication → Notifications → Email → SMTP Settings** and enter host `smtp.resend.com`, port `465`, username `resend`, and the API key as the password. Use a sender address on your domain, and the sender name Usefolio.

Type the API key only there, never in this repository. The limit then starts at 30 emails an hour, and you can raise it in **Rate Limits**.

## 3. Send a code, not a link

In **Authentication → Email Templates**, change both **Confirm sign up** (new people get this one) and **Magic link or OTP** (returning people). Remove the link and use:

```html
<p>Your Usefolio code is <strong>{{ .Token }}</strong></p>
<p>It works for one hour. If you did not ask for it, ignore this email.</p>
```

Then set **Site URL** to the address of the site.

## 4. Tell the site

In GitHub, open **Settings → Secrets and variables → Actions → Variables** and add:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | The project address, like `https://abcd.supabase.co` |
| `SUPABASE_PUBLISHABLE_KEY` | The key that starts with `sb_publishable_` |

These two are public by design. The database rules protect the data. **Never add the secret key** (`sb_secret_` or `service_role`): it ignores those rules. The build stops if it finds one.

Run the **Deploy to GitHub Pages** workflow. The sign-up form and the matching privacy text appear together.

## 5. Before you tell people

- Add a private contact address to `privacy.html`. GitHub issues are public, and people need a private way to ask about their data.
- On the live site: sign up, sign in on a second device, change picks, turn emails off, then delete the account. Check in Supabase that the person is gone.
- Have the privacy page reviewed under India's data protection law (DPDP).

## Good to know

- The free plan pauses a project after a week without activity. Guests can still look around, but nobody new can sign up or sign in until you restart it in Supabase.
- To see who asked for product emails, run this in the SQL Editor. Email nobody else.

```sql
select u.email, s.name from auth.users u join public.saved_picks s on s.user_id = u.id where s.product_emails;
```

- To see which products people pick most:

```sql
select pick, count(*) from public.saved_picks, unnest(selections) as pick where not assumed_defaults group by pick order by count(*) desc;
```

- To save anything new about people, change the privacy page first, then the database.
- To try it locally, put `VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` in `.env.local`. Git ignores that file.
