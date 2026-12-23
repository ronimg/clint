# The Good, the Bad and the Ballot

A two-vote send-off for Clint Eastwood: best acting and best directing.

## Set up (once)

1. Create a free project at supabase.com.
2. In its **SQL Editor**, paste all of `setup.sql` and run it. Copy the **host key** it prints and keep it private.
3. Put the project URL and the **publishable** key into `config.js`. Never use a secret or service_role key.
4. Put these files in a GitHub repository, then turn on **Settings > Pages > Deploy from a branch > main**.
5. Open `https://YOUR-PAGE-ADDRESS/#host=YOUR-HOST-KEY`.

## Run the vote

From the host page: add friends, send each one their own invite, download the wanted poster to chase
stragglers, then call the premiere when everyone is together. You can see who has voted, not what they picked.

Do not commit the host key or anyone's link. Friends' names and votes live in Supabase, not in this repository.
Free Supabase projects can pause after about a week without activity; if that happens, resume it from the dashboard.

## Try it locally

`python3 -m http.server 8765`, then open http://127.0.0.1:8765/?demo for a demo with made-up votes.
